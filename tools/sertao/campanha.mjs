// K-ENTREGA-CAMPANHA-PELA-INTERFACE — as dez fases no build de `sertao.html`, num perfil novo, do menu ao desfecho, com mouse e teclado.
// Em cada fase: uma derrota pelo jeito natural de perder, o motivo na tela, o tentar de novo, a tropa obedecendo outra vez, e a vitoria.
// As portas de ordem do diagnostico sao trocadas por uma que conta e recusa; no fim a gravacao de cada vitoria e refeita so pela simulacao.
//   node tools/trava-de-testes.js node tools/sertao/campanha.mjs [--saida docs/propostas/evidencias/campanha] [--placa rtx]
//   sem placa de video, o robo joga com menos pontos por ponto da pagina e fotografa inteiro: --pontos 0.25 ou CANGACO_PONTOS=0.25 (fica no registro)
//   maquina que cai no meio: a mesma linha de comando continua do inicio da fase em que parou (aceite 9); --do-zero esquece a corrida parada
//   ensaio de uma fase, fora da ordem e sem valer como prova: --so fase-03-soledade [--quer vencer|perder] (grava em test-output/)
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { CASOS, hashDasEntradas, lerJson, sha256 } from './arquivos.mjs';
import { criarMao, ZOOM } from './mao.mjs';
import { horaDoMeio, soDefende } from './meio.mjs';
import { confere } from './placar-regra.mjs';
import { abrirJogo, fotoInteira, lerPlaca, RAIZ } from './navegador.mjs';
import { deOndeRetoma, porqueNaoRetoma } from './retomada.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const so = opcao('--so', null);
const quer = opcao('--quer', null);
const pasta = path.resolve(RAIZ, opcao('--saida', so === null ? 'docs/propostas/evidencias/campanha' : `test-output/campanha-${so}`));
/** De quantos em quantos passos ele olha o jogo: o multiplo comum das duas olhadas da estrategia. A 3x sao dois segundos de relogio. */
const OLHADA = 60;
/** Sem prazo na fase, o robo desiste aqui. Desistir e falha, nunca desfecho. */
const TETO = 40_000;
/** Quem perde pode tentar de novo, como qualquer pessoa. Toda tentativa fica no registro. */
const TENTATIVAS = 3;
const RECARREGAR_DEPOIS_DE = 3;
const SALVAR_NO_MEIO_DE = 5;

const node = await createServer({ root: RAIZ, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const carregarTs = (m) => node.ssrLoadModule(m);
const { criarEstrategia, PLANOS } = await carregarTs('/tests/helpers/estrategias-da-campanha.ts');
const { dadosDaFase, faseDaCampanha } = await carregarTs('/src/sim/fase.ts');
const { rawGameData } = await carregarTs('/src/sim/data/raw.ts');
const { caixaDeTipo } = await carregarTs('/src/sim/footprint.ts');
const { posicaoDaUnidade } = await carregarTs('/src/sim/selectors.ts');
const { classeDaUnidade } = await carregarTs('/src/sim/condicao.ts');
const { faseNoTick } = await carregarTs('/src/sim/clima.ts');
const { carregar } = await carregarTs('/src/sim/save.ts');
const { step } = await carregarTs('/src/sim/tick.ts');
const { hashDoEstado } = await carregarTs('/src/sim/hash-do-estado.ts');
const FASES = rawGameData.fases.map((f) => ({ id: f.id, numero: f.fase })).sort((a, b) => a.numero - b.numero);

const pontos = Number(opcao('--pontos', process.env.CANGACO_PONTOS ?? '1'));
const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx'), pontos });
const falhas = []; const registro = []; let portas = {}; let interrupcoes = [];

// ------------------------------------------------------------------ a corrida parada
/** Fora do git: o que a corrida ja provou, as fotos e o perfil que o jogo gravou no navegador. So existe enquanto a campanha nao acaba. */
const PARADA = path.join(RAIZ, 'test-output/campanha-parada');
const CASO = lerJson(CASOS).casos.find((c) => c.id === 'b7-campanha-no-build');
const MARCA = so !== null ? null : {
  entradas: hashDasEntradas(CASO.entradas),
  build: sha256(readFileSync(path.join(RAIZ, 'dist-sertao/sertao.html'))), navegador: jogo.versao, pontos,
};
/** Guarda depois de cada tentativa e de cada fase. A troca do arquivo e de uma vez: cair no meio deixa o anterior inteiro. */
async function guardarParada(aba) {
  if (MARCA === null) return;
  mkdirSync(PARADA, { recursive: true });
  cpSync(pasta, path.join(PARADA, 'fotos'), { recursive: true });
  const perfil = await aba.context().storageState();
  writeFileSync(path.join(PARADA, 'parada.novo'), JSON.stringify({ ...MARCA, quando: new Date().toISOString(), perfil, registro, portas, falhas, erros: jogo.erros, interrupcoes }));
  renameSync(path.join(PARADA, 'parada.novo'), path.join(PARADA, 'parada.json'));
}
function lerParada() {
  const arquivo = path.join(PARADA, 'parada.json');
  if (MARCA === null || args.includes('--do-zero') || !existsSync(arquivo)) return null;
  const parada = JSON.parse(readFileSync(arquivo, 'utf8'));
  const porque = porqueNaoRetoma(parada, MARCA);
  if (porque !== null) { console.log(`     a corrida parada nao serve: ${porque}`); return null; }
  return parada;
}
const afirmar = (certo, texto) => { if (!certo) falhas.push(texto); console.log(`${certo ? 'ok  ' : 'NAO '} ${texto}`); return certo; };
const contar = (lista) => lista.reduce((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {});

/** As portas de ordem do diagnostico somem da pagina: quem as chamar conta e leva erro. O jogo de dentro nao passa por elas. */
const fecharPortas = (aba) => aba.evaluate(() => {
  const antes = window.__sertao;
  if (antes.fechada === true) return;
  const usos = {};
  const recusar = (nome) => () => { usos[nome] = (usos[nome] ?? 0) + 1; throw new Error(`campanha: ${nome} nao e gesto de jogador`); };
  const soLer = (alvo, nome, proibidas) => new Proxy(alvo, {
    get(t, k) { if (proibidas.includes(k)) return recusar(`${nome}.${k}`); const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; },
    set() { return recusar(`${nome}=`)(); },
  });
  window.__sertao = {
    fechada: true, usos: () => usos, lado: antes.lado, estado: antes.estado, hash: antes.hash, autorizadas: antes.autorizadas, mapa: antes.mapa,
    enviar: recusar('enviar'), substituir: recusar('substituir'),
    palco: soLer(antes.palco, 'palco', ['definirZoom', 'centrarEm', 'reiniciar', 'atualizar', 'tempoDeFoto']),
    laco: soLer(antes.laco, 'laco', ['avancar', 'pausar', 'retomar', 'alternarPausa', 'acelerar', 'desacelerar', 'encerrar', 'reabrir']),
  };
  for (const k of ['avancar', 'pausar', 'retomar', 'fixarCamera']) if (typeof window.__cangaco[k] === 'function') window.__cangaco[k] = recusar(`cangaco.${k}`);
});
/** A pagina vai embora com a conta dela: soma antes de cada troca. */
async function somarPortas(aba) {
  const usos = await aba.evaluate(() => window.__sertao?.usos?.() ?? {});
  for (const [k, n] of Object.entries(usos)) portas = { ...portas, [k]: (portas[k] ?? 0) + n };
}
const ler = async (aba) => JSON.parse(await aba.evaluate(() => JSON.stringify(window.__sertao.estado())));
const relogio = (aba) => aba.evaluate(() => { const s = window.__sertao.estado(); return { tick: s.tick, fim: s.partida?.fim ?? null, pausado: window.__sertao.laco.pausado }; });
const texto = (aba, seletor) => aba.locator(seletor).first().innerText();
const aVista = (aba, seletor) => aba.locator(seletor).first().isVisible();
const clicar = (aba, seletor) => aba.locator(seletor).first().click({ delay: 150, timeout: 15_000 });

async function capturar(aba, fase, nome) {
  mkdirSync(path.join(pasta, fase), { recursive: true });
  const arquivo = `${fase}/${nome}.jpg`;
  await aba.waitForTimeout(350);
  const e = await aba.evaluate(() => {
    const { palco, lado, estado } = window.__sertao; const s = estado();
    return { camera: { pxPorCelula: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z] }, lado, semente: s.rng.seed, tick: s.tick, hash: window.__sertao.hash(), resolucao: [window.innerWidth, window.innerHeight] };
  });
  await fotoInteira(aba, { path: path.join(pasta, arquivo), type: 'jpeg', quality: 84 });
  const observado = { ...e, clima: faseNoTick(e.tick)?.id ?? 'sem', fase, momento: nome };
  writeFileSync(path.join(pasta, `${arquivo}.json`), `${JSON.stringify(observado, null, 2)}\n`);
  // a mesma conferencia do placar, na hora: foto que nao serve nao espera o fim da campanha para reprovar
  const declarada = CASO.provas.find((p) => p.tipo === 'imagem' && p.arquivo.endsWith(`/campanha/${arquivo}`));
  if (declarada !== undefined && !confere(declarada.estado, observado)) afirmar(false, `${arquivo}: a foto nao e a declarada no placar (${JSON.stringify(e.camera)}, passo ${e.tick})`);
  return arquivo;
}

// ------------------------------------------------------------------ o menu
/** Quais fases o menu mostra abertas e trancadas. Fica na lista da campanha. */
async function listaDoMenu(aba) {
  await aba.waitForSelector('#menu-inicial [data-acao="novo"]', { timeout: 60_000 });
  await clicar(aba, '#menu-inicial [data-acao="novo"]');
  await clicar(aba, '#menu-inicial [data-tela="novo"] [data-acao="campanha"]');
  return aba.evaluate(() => [...document.querySelectorAll('#menu-inicial [data-tela="campanha"] button[data-acao^="fase-"]')]
    .filter((b) => b.getAttribute('aria-disabled') !== 'true' && !b.disabled).map((b) => Number(b.dataset.acao.slice(5))));
}
const ate = (n) => Array.from({ length: n }, (_, i) => i + 1);
async function comecarPeloMenu(aba, numero) {
  await clicar(aba, `#menu-inicial [data-tela="campanha"] [data-acao="fase-${numero}"]`);
  await clicar(aba, '#menu-inicial [data-tela="fase"] [data-acao="comecar"]');
  await partidaPronta(aba);
}
async function partidaPronta(aba) {
  await aba.waitForFunction(() => window.__cangaco?.pronto === true && window.__sertao !== undefined, null, { timeout: 90_000 });
  await fecharPortas(aba);
}
/** Um botao que troca de pagina. */
async function irPor(aba, seletor) {
  await somarPortas(aba);
  await Promise.all([aba.waitForNavigation({ timeout: 60_000 }), clicar(aba, seletor)]);
}

// ------------------------------------------------------------------ uma tentativa
/** Da abertura ao fim. Devolve o que aconteceu; nao decide se era o que se queria. */
async function jogar(aba, fase, intencao, { salvarNoMeio = false } = {}) {
  const dados = dadosDaFase(fase.id);
  const def = faseDaCampanha(fase.id, dados);
  const teto = (def.objetivos.derrota.find((o) => o.tipo === 'prazo')?.ticks ?? TETO) + 600;
  const ehMilitar = (tipo) => tipo !== undefined && classeDaUnidade(tipo, dados) === 'militar';
  const mao = criarMao(aba, { dados, caixaDeTipo, posicaoDaUnidade, ehMilitar });
  const estrategia = criarEstrategia(fase.id, intencao, dados);
  const r = { fase: fase.id, numero: fase.numero, intencao, capturas: {}, pedidas: [], gestosQueNaoPegaram: [], decisivas: [], salvou: null };
  const inicio = Date.now();

  if (await aVista(aba, '#falas')) {
    r.abertura = (await texto(aba, '#falas .conteudo')).trim();
    if (intencao === 'vencer') r.capturas.abertura = await capturar(aba, fase.id, 'abertura');
    // uma fala com o botao, o resto com a tecla: os dois jeitos de quem joga
    await clicar(aba, '#falas [data-acao="continuar"]');
    if (await aVista(aba, '#falas')) await aba.keyboard.press('Escape');
  }
  r.objetivos = await aba.locator('#objetivos-da-fase li').allInnerTexts();
  const correr = async () => { await mao.pausar(true); for (let i = 0; i < 4 && await aba.evaluate(() => window.__sertao.laco.velocidade) < 3; i += 1) await aba.keyboard.press('+'); };
  await correr();
  r.obedece = await obedece(aba, mao);
  // o jogo so corre no afastamento maximo: a foto do fim sai com a aproximacao exata que o placar declara, acabe a partida quando acabar
  await mao.zoom(ZOOM.min);
  let avisar = 1500;
  const defende = intencao === 'vencer' && soDefende(PLANOS[fase.id].vencer);
  let proxima = OLHADA; let meio = false; let salvo = !salvarNoMeio;
  for (;;) {
    let agora = await relogio(aba);
    if (agora.fim !== null) break;
    if (agora.tick >= avisar) { avisar = agora.tick + 1500; console.log(`     ${fase.id} (${intencao}): passo ${agora.tick}, ${Math.round((Date.now() - inicio) / 1000)} s, ${r.pedidas.length} ordens, ${r.gestosQueNaoPegaram.length} gestos nao pegaram`); }
    if (agora.tick > teto) { r.desistiu = agora.tick; break; }
    if (agora.tick < proxima) {
      await mao.zoom(ZOOM.min);
      // a partida pode acabar entre a olhada e a tecla: ai o P ja nao anda, e nao e gesto perdido
      try { await mao.pausar(false); } catch (e) { if ((await relogio(aba)).fim !== null) break; throw e; }
      await aba.waitForFunction((t) => { const s = window.__sertao.estado(); return s.tick >= t || s.partida !== undefined; }, proxima, { timeout: 120_000, polling: 50 });
      agora = await relogio(aba);
      if (agora.fim !== null) break;
    }
    proxima = agora.tick - (agora.tick % OLHADA) + OLHADA;
    // olhar nao para o jogo; so quem tem o que mandar aperta P
    const visto = (s) => ({ ...s, tick: s.tick - (s.tick % OLHADA) });
    const quer = estrategia.ensaiar(visto(await ler(aba)));
    if (!salvo && agora.tick > 2400) { await mao.pausar(true); r.salvou = await salvarERecarregar(aba, fase); await correr(); salvo = true; proxima = r.salvou.tick + OLHADA; continue; }
    if (quer.length === 0) continue;
    if ((await relogio(aba)).fim !== null) break;
    await mao.pausar(true);
    const s = await ler(aba);
    if (s.partida !== undefined) break;
    for (const c of estrategia.ordens(visto(s))) {
      if (!r.pedidas.includes(c.type)) r.decisivas.push({ tick: s.tick, ordem: c.type });
      r.pedidas.push(c.type);
      try { await mao.executar(s, c); } catch (e) {
        const perdido = { tick: s.tick, ordem: c.type, porque: String(e.message ?? e).split('\n')[0].slice(0, 160) };
        r.gestosQueNaoPegaram.push(perdido);
        console.log(`     ${fase.id}: nao pegou, passo ${perdido.tick}, ${perdido.ordem}: ${perdido.porque}`);
        await aba.keyboard.press('Escape');
        if ((await relogio(aba)).fim !== null) break;
        await mao.pausar(true);
      }
      if ((await relogio(aba)).fim !== null) break;
    }
    if (!meio && horaDoMeio({ passo: s.tick, saiu: estrategia.saiu, defende, mandouAtacar: r.pedidas.includes('AttackUnit') })) { meio = true; await mao.zoom(ZOOM.min); r.decisivas.push({ tick: s.tick, ordem: defende ? 'a tropa enfrenta o ataque' : 'a tropa saiu de casa' }); r.capturas.meio = await capturar(aba, fase.id, 'meio'); }
  }
  const fim = await ler(aba);
  Object.assign(r, { resultado: fim.partida?.fim ?? 'em-curso', tick: fim.tick - (fim.fase?.inicio ?? 0), hash: await aba.evaluate(() => window.__sertao.hash()), marcos: fim.fase?.marcos ?? {}, segundosDeRelogio: Math.round((Date.now() - inicio) / 1000) });
  if (r.resultado !== 'em-curso') {
    if (await aVista(aba, '#falas')) {
      r.fecho = (await texto(aba, '#falas .conteudo')).trim();
      r.capturas.fecho = await capturar(aba, fase.id, 'fecho');
      await aba.keyboard.press('Escape');
    }
    r.naTela = (await texto(aba, '#fim-de-partida')).replace(/\s*\n\s*/g, ' | ');
    if (r.resultado === 'derrota') r.capturas.derrota = await capturar(aba, fase.id, intencao === 'perder' ? 'derrota' : 'derrota-sem-querer');
    const gravada = await aba.evaluate(() => window.__cangaco.gravacao());
    // fora do git: para entender depois uma tentativa perdida
    mkdirSync(path.join(RAIZ, 'test-output/campanha-gravacoes'), { recursive: true });
    writeFileSync(path.join(RAIZ, `test-output/campanha-gravacoes/${fase.id}-${intencao}-${Date.now()}.json`), gravada ?? 'null');
    Object.assign(r, refazer(JSON.parse(gravada), dados, r));
  }
  r.pedidas = contar(r.pedidas);
  console.log(`     ${fase.id} (${intencao}): ${r.resultado} no passo ${r.tick}; ${r.segundosDeRelogio} s; ${r.gestosQueNaoPegaram.length} gestos nao pegaram; recusas ${JSON.stringify(r.recusas ?? {})}`);
  return r;
}

/** Os controles respondem: uma pessoa da tropa e escolhida com o mouse e sai do lugar com o botao direito. */
async function obedece(aba, mao) {
  const s = await ler(aba);
  const [u] = mao.soldados(s);
  if (u === undefined) return false;
  const livre = new Set(s.unidades.ordem.map((id) => `${s.unidades.porId[id].gx},${s.unidades.porId[id].gy}`));
  for (const [dx, dy] of [[0, 2], [2, 0], [-2, 0], [0, -2], [2, 2], [-2, 2]]) {
    const destino = { gx: u.gx + dx, gy: u.gy + dy };
    if (livre.has(`${destino.gx},${destino.gy}`)) continue;
    try { await mao.executar(s, { type: 'MoveUnits', unidades: [u.id], destino }); } catch { continue; }
    await mao.pausar(false);
    await aba.waitForFunction((t) => window.__sertao.estado().tick >= t, s.tick + 6, { timeout: 20_000 });
    await mao.pausar(true);
    const depois = (await ler(aba)).unidades.porId[u.id];
    if (depois !== undefined && (depois.gx !== u.gx || depois.gy !== u.gy || depois.fsm !== u.fsm)) return true;
  }
  return false;
}

/** Guarda na gaveta 1, recarrega a pagina e retoma pelo menu. */
async function salvarERecarregar(aba, fase) {
  const antes = await aba.evaluate(() => ({ tick: window.__sertao.estado().tick, hash: window.__sertao.hash() }));
  await aba.keyboard.press('Escape');
  await clicar(aba, '#abas [data-aba="opcoes"]');
  await clicar(aba, '#opcoes [data-acao="abrir-salvar"]');
  await clicar(aba, '#gavetas [data-acao="salvar"][data-gaveta="1"]');
  await aba.keyboard.press('Escape');
  await somarPortas(aba);
  await aba.goto(`${new URL(aba.url()).origin}/sertao.html`, { timeout: 60_000 });
  await aba.waitForSelector('#menu-inicial [data-acao="carregar"]', { timeout: 60_000 });
  await clicar(aba, '#menu-inicial [data-acao="carregar"]');
  await clicar(aba, '#menu-inicial [data-acao="gaveta-1"]');
  await partidaPronta(aba);
  const depois = await aba.evaluate(() => ({ tick: window.__sertao.estado().tick, hash: window.__sertao.hash(), fase: window.__sertao.estado().fase?.id ?? null, falas: document.querySelector('#falas')?.hidden === false }));
  afirmar(depois.fase === fase.id && !depois.falas, `${fase.id}: a partida salva volta sem repetir a abertura`);
  afirmar(depois.tick - antes.tick < 60, `${fase.id}: salvou no passo ${antes.tick} e voltou no ${depois.tick}`);
  return { ...antes, voltouEm: depois.tick };
}

/** A gravacao da pagina, refeita so pela simulacao: mesmo passo, mesmo fim, mesmo hash. Aqui tambem se contam ordens e recusas de verdade. */
function refazer(gravacao, dados, r) {
  if (gravacao === null) return { refeita: null };
  const porTick = new Map(gravacao.entradas.map((e) => [e.tick, e.comandos]));
  let s = carregar(gravacao.inicial, dados);
  const recusas = [];
  for (let i = 0; i <= TETO * 2 && s.partida === undefined; i += 1) {
    s = step(s, porTick.get(s.tick + 1) ?? [], dados);
    for (const e of s.events) if (e.type === 'command-rejected') recusas.push(`${e.command}:${String(e.motivo)}`);
  }
  const refeita = { tick: s.tick - (s.fase?.inicio ?? 0), fim: s.partida?.fim ?? null, hash: hashDoEstado(s) };
  return { ordens: contar(gravacao.entradas.flatMap((e) => e.comandos.map((c) => c.type))), recusas: contar(recusas), refeita, repete: refeita.tick === r.tick && refeita.fim === r.resultado && refeita.hash === r.hash };
}

function gravar(extra = {}) {
  mkdirSync(pasta, { recursive: true });
  const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' }).trim();
  writeFileSync(path.join(pasta, 'campanha.json'), `${JSON.stringify({
    commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short', '--', 'src', 'data', 'public', 'tests', 'tools') === '', navegador: jogo.versao, pontosPorPonto: pontos, ensaio: so !== null,
    ...extra, interrupcoes, portasUsadas: portas, vitorias: registro.filter((t) => t.intencao === 'vencer' && t.resultado === 'vitoria').map((t) => t.fase),
    derrotas: registro.filter((t) => t.intencao === 'perder' && t.resultado === 'derrota').map((t) => t.fase), falhas, erros: jogo.erros, tentativas: registro,
  }, null, 2)}\n`);
}

// ------------------------------------------------------------------ a campanha
/** A fase inteira: perder, tentar de novo, vencer. Entra com a partida na abertura e sai com o aviso da vitoria na tela. */
async function faseInteira(aba, fase, querem = ['perder', 'vencer'], gastas = 0) {
  for (const intencao of querem) {
    let venceu = false;
    for (let n = intencao === 'vencer' ? gastas + 1 : 1; n <= (intencao === 'vencer' ? TENTATIVAS : 1) && !venceu; n += 1) {
      const t = await jogar(aba, fase, intencao, { salvarNoMeio: so === null && intencao === 'vencer' && fase.numero === SALVAR_NO_MEIO_DE });
      registro.push(t);
      gravar();
      await guardarParada(aba);
      afirmar(t.obedece, `${fase.id}: a tropa obedece ao mouse no comeco (${intencao}, ${n})`);
      if (t.desistiu !== undefined) { afirmar(false, `${fase.id}: o prazo do robo acabou no passo ${t.desistiu} sem desfecho (${intencao})`); return false; }
      afirmar(t.repete === true, `${fase.id}: a gravacao refeita sem tela da o mesmo fim (${JSON.stringify(t.refeita)})`);
      venceu = t.resultado === 'vitoria';
      if (falhas.length > 0) return false;
      // sem a foto a prova nao vale: melhor parar aqui do que descobrir no registro, seis horas depois
      if (venceu && !afirmar(t.capturas.meio !== undefined, `${fase.id}: ha foto do meio da partida`)) return false;
      if (intencao === 'perder' && !afirmar(t.resultado === 'derrota' && t.naTela.length > 20, `${fase.id}: a derrota aparece com o motivo: ${t.naTela}`)) return venceu;
      if (t.resultado === 'derrota' && (intencao === 'perder' ? querem.length > 1 : n < TENTATIVAS)) {
        await irPor(aba, '#fim-de-partida [data-acao="tentar-de-novo"]');
        await partidaPronta(aba);
        const z = await relogio(aba);
        afirmar(z.tick < 5 && z.fim === null, `${fase.id}: tentar de novo volta ao comeco (passo ${z.tick})`);
      }
    }
    if (intencao === 'vencer' && !afirmar(venceu, `${fase.id}: vitoria pela interface`)) return false;
  }
  return true;
}

let placa = null;
try {
  if (so !== null) {
    const fase = FASES.find((f) => f.id === so);
    if (fase === undefined) throw new Error(`campanha: fase desconhecida ${so}`);
    const aba = await jogo.abrir(`?campanha=${so}`);
    placa = await lerPlaca(aba);
    await fecharPortas(aba);
    await faseInteira(aba, fase, quer === null ? undefined : [quer]);
    await somarPortas(aba);
  } else {
    const parada = lerParada();
    const contexto = await jogo.navegador.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, ...(parada === null ? {} : { storageState: parada.perfil }) });
    const aba = await jogo.abrir('', { ate: '#menu-inicial', contexto });
    placa = await lerPlaca(aba);
    let onde = { indice: 0, perdeu: false, gastas: 0 };
    let abertas;
    if (parada === null) {
      rmSync(PARADA, { recursive: true, force: true });
      const perfil = await aba.evaluate(() => window.localStorage.getItem('cangaco.campanha'));
      afirmar(perfil === null, 'o perfil comeca vazio');
      abertas = await listaDoMenu(aba);
      afirmar(JSON.stringify(abertas) === JSON.stringify([1]), `no menu novo so a fase 1 esta aberta (${abertas.join(', ')})`);
    } else {
      registro.push(...parada.registro); portas = parada.portas;
      onde = deOndeRetoma(registro, FASES.map((f) => f.id));
      // vencida a ultima, so faltava o desfecho: joga-se a ultima de novo, porque o botao que leva a ele esta no aviso da vitoria
      if (onde.indice === FASES.length) onde = { ...onde, indice: FASES.length - 1 };
      const fase = FASES[onde.indice];
      interrupcoes = [...parada.interrupcoes, { ultimoRegistro: parada.quando, voltouEm: new Date().toISOString(), fase: fase.id, tentativasJaPerdidas: onde.gastas }];
      cpSync(path.join(PARADA, 'fotos'), pasta, { recursive: true });
      abertas = await listaDoMenu(aba);
      afirmar(JSON.stringify(abertas) === JSON.stringify(ate(fase.numero)), `retomada na fase ${fase.numero}: o perfil gravado abre ate ela (${abertas.join(', ')})`);
      if (onde.gastas >= TENTATIVAS) afirmar(false, `${fase.id}: vitoria pela interface`);
    }
    if (falhas.length === 0) await comecarPeloMenu(aba, FASES[onde.indice].numero);
    for (const fase of falhas.length === 0 ? FASES.slice(onde.indice) : []) {
      const parou = fase === FASES[onde.indice] && parada !== null;
      if (!await faseInteira(aba, fase, parou && onde.perdeu ? ['vencer'] : undefined, parou ? onde.gastas : 0)) break;
      if (fase.numero === FASES.length) {
        await irPor(aba, '#fim-de-partida [data-acao="proxima"]');
        await aba.waitForFunction(() => window.__cangaco?.pronto === true, null, { timeout: 90_000 });
        await aba.waitForTimeout(2500);
        const cena = await aba.evaluate(() => ({ url: window.location.search, falas: document.querySelector('#falas .conteudo')?.textContent ?? '', chuva: window.__sertao.palco.mundo.ambiente.uChuva.value }));
        afirmar(cena.url.includes('desfecho') && cena.falas.length > 0 && cena.chuva > 0.9, `depois da fase 10, a volta a Pianco sob chuva (${JSON.stringify(cena)})`);
        await capturar(aba, 'desfecho', 'cena');
        break;
      }
      // a primeira passagem vai pelo botao de proxima fase; as outras voltam ao menu, que mostra o que abriu
      if (fase.numero === 1) { await irPor(aba, '#fim-de-partida [data-acao="proxima"]'); await partidaPronta(aba); await guardarParada(aba); continue; }
      await irPor(aba, '#fim-de-partida [data-acao="menu"]');
      if (fase.numero === RECARREGAR_DEPOIS_DE) await aba.reload({ timeout: 60_000 });
      abertas = await listaDoMenu(aba);
      afirmar(JSON.stringify(abertas) === JSON.stringify(ate(fase.numero + 1)), `vencida a fase ${fase.numero}${fase.numero === RECARREGAR_DEPOIS_DE ? ' e recarregada a pagina' : ''}, o menu abre ate a ${fase.numero + 1} (${abertas.join(', ')})`);
      await guardarParada(aba);
      await comecarPeloMenu(aba, fase.numero + 1);
    }
    await somarPortas(aba);
    afirmar(new Set(registro.filter((t) => t.intencao === 'vencer' && t.resultado === 'vitoria').map((t) => t.fase)).size === FASES.length, 'as dez fases vencidas');
  }
  afirmar(Object.keys(portas).length === 0, `nenhuma ordem entrou por dentro (${JSON.stringify(portas)})`);
  afirmar(jogo.erros.length === 0, `a pagina nao deu erro (${jogo.erros.slice(0, 3).join(' / ')})`);
} catch (e) {
  afirmar(false, `parou: ${String(e.stack ?? e).slice(0, 600)}`);
} finally {
  gravar({ placa });
  // chegou ao fim, aprovada ou reprovada: nao ha o que retomar. Se foi o navegador que caiu, a parada fica
  if (MARCA !== null && jogo.navegador.isConnected()) rmSync(PARADA, { recursive: true, force: true });
  await jogo.fechar();
  await node.close();
}
process.exitCode = falhas.length === 0 ? 0 : 1;
