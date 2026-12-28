// K-ARTE-REGUA-FINAL — as cenas em que as dez categorias sao julgadas, declaradas antes, no perfil pedido, com a mao do jogador nelas: casa aberta,
// planta na mao, tropa mandada. O clima e o do passo da partida, o mesmo do relogio do sol. Aqui saem as fotos, os filmes e o diagnostico do desenho; a
// nota e escrita depois de abrir cada foto (critica.json), e o teste confere que ela fala destas fotos.
//   node tools/trava-de-testes.js node tools/sertao/regua.mjs --perfil alto|leve [--saida docs/propostas/evidencias/regua]
//   --cenas feira,cidade: rascunho, so estas cenas e sem filme, em test-output/regua-rascunho; nunca vale como prova
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { FASE } from './cenarios-sim.mjs';
import { abrirSim, caderno, doCommit, fotografar, olhar, opcoes } from './foto.mjs';
import { criarMao } from './mao.mjs';
import { instrumentar, memoriaDeTextura, quantis } from './medida.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { apertar } = createRequire(import.meta.url)('../shots/_sala.js');
const { opcao } = opcoes();
const perfil = opcao('--perfil', 'alto');
const PLACA = { alto: 'rtx', leve: 'radeon' };
if (PLACA[perfil] === undefined) throw new Error(`regua: perfil desconhecido: ${perfil}`);
const soEstas = opcao('--cenas', null)?.split(',') ?? null;
const onde = path.join(path.resolve(RAIZ, soEstas === null ? opcao('--saida', 'docs/propostas/evidencias/regua') : 'test-output/regua-rascunho'), perfil);
const { falhas, afirmar } = caderno();
const VILA = 'docs/propostas/evidencias/cadeias/vila.json';
const TETOS = { chamadas: 150, triangulos: 1_200_000, texturaMiB: 256 };
/** Quanto tempo o quadro e medido, e quanto a partida anda de verdade antes disso: com fumaca, poeira e golpe no ar. */
const MEDIDA_MS = 4000; const AQUECE_MS = 2500;
/** A forca da chuva, de 0 a 1, que a cena da chuva precisa ter no quadro da foto. */
const CHUVA_MINIMA = 0.9;

/**
 * nome -> pagina, camera e o que a mao faz. `passos`: quanto a partida anda antes de a camera chegar. `aberta`: sem nevoa, como nas partidas que a
 * desligam. `calma`: a mesma foto de novo, no mesmo passo, sem os enfeites (K-ARTE-EFEITOS-NO-LIMITE, aceite 3).
 */
const CENAS = [
  { nome: 'vila', busca: '?pausado', monta: 'vila', gx: 33, gy: 34, px: 44, clima: 'seca', mao: 'casa', calma: true, filme: true },
  { nome: 'cadeia-do-pao', busca: '?recorte&pausado', gx: 35, gy: 32, px: 80, clima: 'chuva', passos: 120, mao: 'dica' },
  { nome: 'obra', busca: '?recorte&pausado', gx: 42, gy: 34, px: 60, clima: 'chuva', passos: 200, mao: 'planta' },
  { nome: 'batalha', busca: '?pausado', monta: 'batalha', px: 44, clima: 'chuva', mao: 'ataque', calma: true, filme: true },
  { nome: 'batalha-perto', busca: '?pausado', monta: 'batalha', px: 80, clima: 'chuva', mao: 'ataque' },
  { nome: 'batalha-longe', busca: '?pausado', monta: 'batalha', px: 22, clima: 'chuva', mao: 'ataque' },
  { nome: 'forte', busca: '?campanha=fase-10-cabedelo&pausado', aberta: true, gx: 104, gy: 52, px: 44, clima: 'chuva', mao: 'entendi' },
  { nome: 'feira', busca: '?campanha=fase-05-campina-grande&pausado', aberta: true, gx: 64, gy: 63, px: 60, clima: 'chuva', mao: 'entendi' },
  { nome: 'cidade', busca: '?campanha=fase-09-joao-pessoa&pausado', aberta: true, gx: 78, gy: 70, px: 22, clima: 'chuva', mao: 'entendi' },
  // a partida abre com sol, e a primeira pancada so chega perto do passo 700 (efeitos/chuva.ts): aqui a camera chega no meio dela
  { nome: 'chuva', busca: '?recorte&pausado', gx: 33, gy: 33, px: 44, clima: 'chuva', passos: 1000, chove: true, mao: 'entendi' },
  // o inverno e a transicao somam 3.600 passos: aqui a mesma vila esta no meio da seca, e o relogio do sol diz isso
  { nome: 'seca', busca: '?recorte&pausado', gx: 33, gy: 33, px: 44, clima: 'seca', passos: 5000, mao: 'entendi' },
  { nome: 'fim', busca: `?campanha=${FASE}&pausado`, gx: 24, gy: 24, px: 44, clima: 'chuva', mao: 'fim' },
];

// ---------------------------------------------------------------- as situacoes, prontas antes de abrir a pagina
const sim = await abrirSim();
const { step } = await sim.carregar('/src/sim/tick.ts');
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { caixaDeTipo } = await sim.carregar('/src/sim/footprint.ts');
const { posicaoDaUnidade } = await sim.carregar('/src/sim/selectors.ts');
const { classeDaUnidade } = await sim.carregar('/src/sim/condicao.ts');
const { tropasFrenteAFrente, MISTURADA } = await sim.carregar('/tests/helpers/batalha-ate-o-fim.ts');
const doLado = (s, lado) => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === lado);
const lutando = (s) => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => ['lutando', 'atirando', 'atacando'].includes(u.fsm));
const LUTA_MINIMA = 24;
/** Sessenta contra sessenta, os dois lados ja mandados, no passo em que a luta pegou. */
function sessentaContraSessenta() {
  let s = step(tropasFrenteAFrente(60, MISTURADA), []);
  s = step(s, [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(s, lado).map((u) => u.id), alvo: doLado(s, 1 - lado)[0].id, lado })));
  for (let i = 0; i < 600 && lutando(s).length < LUTA_MINIMA; i += 1) s = step(s, []);
  if (lutando(s).length < LUTA_MINIMA) throw new Error('regua: a batalha nao pegou em 600 passos');
  return s;
}
if (!existsSync(path.join(RAIZ, VILA))) throw new Error(`regua: falta ${VILA}; rode o caso das cadeias antes`);
const MONTADAS = { vila: JSON.parse(readFileSync(path.join(RAIZ, VILA), 'utf8')).estado, batalha: sessentaContraSessenta() };
const prazo = JSON.parse(readFileSync(path.join(RAIZ, `data/campanha/${FASE}.json`), 'utf8')).objetivos.derrota.find((o) => o.tipo === 'prazo').segundos * 10;

const jogo = await abrirJogo({ placa: PLACA[perfil] });
const linhas = []; let placa = null;
const naTela = (aba, tile) => aba.evaluate((t) => { const { palco } = window.__sertao; const p = palco.telaDaCelula(t); return { x: p.x, y: p.y, livre: document.elementFromPoint(p.x, p.y) === palco.desenhista.domElement }; }, tile);
const segurar = async (aba, p) => { await aba.mouse.move(p.x, p.y); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); };
const entender = async (aba) => { const b = aba.locator('#dica button', { hasText: 'Entendi' }); if (await b.isVisible().catch(() => false)) { const c = await b.boundingBox(); await segurar(aba, { x: c.x + c.width / 2, y: c.y + c.height / 2 }); } };

/** A mao do jogador, com o jogo andando e o botao apertado por 150 ms. Devolve o que o jogo confirmou; gesto que nao pega reprova a cena. */
const GESTOS = {
  async entendi(aba) { await entender(aba); return { dica: await aba.locator('#dica').isVisible() }; },
  async dica(aba) { return { dica: await aba.locator('#dica').isVisible() }; },
  async casa(aba, nome) {
    await entender(aba);
    const m = await aba.evaluate(() => { const s = window.__sertao.estado(); const p = s.predios.ordem.map((id) => s.predios.porId[id]).find((q) => q.tipo === 'mill' && q.estado === 'completo'); return p === undefined ? null : { id: p.id, gx: p.gx, gy: p.gy }; });
    if (!afirmar(m !== null, `${nome}: ha moinho pronto na vila`)) return {};
    const p = await naTela(aba, { gx: m.gx + 1, gy: m.gy });
    await segurar(aba, p); await aba.waitForTimeout(200);
    const aberto = await aba.evaluate(() => document.querySelector('#painel-predio')?.dataset.predioAberto ?? null);
    afirmar(p.livre && aberto === m.id, `${nome}: o clique abriu o painel do moinho (${String(aberto)})`);
    return { painel: aberto };
  },
  async planta(aba, nome) {
    await entender(aba);
    await apertar(aba, '#menu-build .subaba[data-grupo="comida"]'); await apertar(aba, '#menu-build [data-predio="bakery"]');
    const p = await naTela(aba, { gx: 44, gy: 37 }); await aba.mouse.move(p.x, p.y); await aba.waitForTimeout(200);
    const visto = await aba.evaluate(() => ({ ferramenta: window.__cangaco.ferramentaAtiva, celula: window.__cangaco.tileSobMouse }));
    afirmar(p.livre && visto.ferramenta === 'bakery' && visto.celula?.gx === 44 && visto.celula?.gy === 37, `${nome}: a planta da padaria esta na mao, na celula ${JSON.stringify(visto.celula)}`);
    return visto;
  },
  async ataque(aba, nome, c) {
    await entender(aba);
    const mao = criarMao(aba, { dados: gameData, caixaDeTipo, posicaoDaUnidade, ehMilitar: (t) => classeDaUnidade(t, gameData) === 'militar' });
    await mao.pausar(true);
    const s = JSON.parse(await aba.evaluate(() => JSON.stringify(window.__sertao.estado())));
    const nossos = doLado(s, 0); const meio = { gx: nossos.reduce((n, u) => n + u.gx, 0) / nossos.length, gy: nossos.reduce((n, u) => n + u.gy, 0) / nossos.length };
    const alvo = doLado(s, 1).sort((a, b) => Math.hypot(a.gx - meio.gx, a.gy - meio.gy) - Math.hypot(b.gx - meio.gx, b.gy - meio.gy))[0];
    await mao.executar(s, { type: 'AttackUnit', unidades: nossos.map((u) => u.id), alvo: alvo.id });
    await aba.evaluate(() => { window.__sertao.laco.avancar(1); });
    const saiu = await aba.evaluate(() => (JSON.parse(window.__cangaco.gravacao()).entradas.at(-1)?.comandos ?? []).map((k) => k.type));
    await mao.pausar(false);
    // a mao afasta para alcancar a tropa inteira; a foto volta a aproximacao declarada, no meio da luta
    await olhar(aba, { ...c.centro, px: c.px });
    const naMao = await aba.evaluate(() => window.__cangaco.selecaoMilitar.length);
    afirmar(saiu.includes('AttackUnit') && naMao > 0, `${nome}: ${naMao} na mao, e o mouse mandou ${saiu.join(', ') || 'nada'}`);
    return { naMao, comandos: saiu };
  },
  async fim(aba, nome) {
    // o relogio da fase salta para perto do prazo; quem declara a derrota e a regra, com o jogo andando
    await aba.evaluate((ticks) => { const j = window.__sertao; const s = j.estado(); j.laco.pausar(); j.substituir({ ...s, fase: { ...s.fase, inicio: s.tick - ticks + 20 } }); j.laco.retomar(); }, prazo);
    await aba.waitForFunction(() => window.__sertao.estado().partida?.fim === 'derrota', null, { timeout: 20_000 });
    await aba.waitForTimeout(1500);
    // o fecho fala antes do quadro do resultado: quem joga passa as falas
    for (let i = 0; i < 12 && !await aba.locator('#fim-de-partida').isVisible(); i += 1) { await aba.keyboard.press('Enter'); await aba.waitForTimeout(400); }
    const visivel = await aba.locator('#fim-de-partida').isVisible();
    afirmar(visivel, `${nome}: a regra declarou a derrota pelo prazo, e o quadro do fim aparece`);
    return { fim: 'derrota', quadro: visivel };
  },
};

const medir = (aba, ms) => aba.evaluate(async (dura) => {
  const m = window.__medida; const { palco } = window.__sertao; m.quadros.length = 0; m.gpuMs.length = 0; const quadros = []; let antes = null; const inicio = performance.now(); let chamadas = 0; let triangulos = 0;
  await new Promise((fim) => {
    const q = (t) => { if (antes !== null) quadros.push(t - antes); antes = t; chamadas = Math.max(chamadas, palco.medidas.chamadas); triangulos = Math.max(triangulos, palco.medidas.triangulos); if (performance.now() - inicio < dura) window.requestAnimationFrame(q); else fim(); };
    window.requestAnimationFrame(q);
  });
  return { quadros, cpu: [...m.quadros], gpu: [...m.gpuMs], chamadas, triangulos };
}, ms);
const resumir = (c, consulta) => ({
  fps: Number((1000 / (c.quadros.reduce((a, b) => a + b, 0) / c.quadros.length)).toFixed(1)), quadroMs: quantis(c.quadros), cpuMs: quantis(c.cpu), gpuMs: c.gpu.length > 0 ? quantis(c.gpu) : consulta,
  chamadas: c.chamadas, triangulos: c.triangulos,
});
/** O que informa: gente, casas e sinais na tela. Tem de ser igual com e sem enfeite. */
const oQueInforma = (aba) => aba.evaluate(() => {
  const { mundo } = window.__sertao.palco; const { luta } = mundo.sinais;
  return { gente: mundo.gente.vivos.size, predios: mundo.predios.naTela.length ?? mundo.predios.naTela.size, destinos: luta.destinos.length, ameacas: luta.ameacas.length, alvos: luta.alvos.length };
});

async function preparar(c, opcoesDaAba = {}) {
  const aba = await jogo.abrir(c.busca, opcoesDaAba);
  placa ??= await lerPlaca(aba);
  await aba.keyboard.press('Escape');
  const consulta = await instrumentar(aba);
  await aba.evaluate((p) => { window.__sertao.palco.usarPerfil(p); }, perfil);
  if (c.monta !== undefined) await aba.evaluate((s) => { window.__sertao.substituir(s); }, MONTADAS[c.monta]);
  if (c.aberta === true) await aba.evaluate(() => { const j = window.__sertao; const { descoberto: _nevoa, ...aberto } = j.estado(); j.substituir(aberto); });
  if (c.passos !== undefined) await aba.evaluate(async (n) => { const { laco } = window.__sertao; for (let i = 0; i < n; i += 100) { laco.avancar(Math.min(100, n - i)); await new Promise((r) => { window.requestAnimationFrame(r); }); } }, c.passos);
  if (c.monta === 'batalha') { const l = lutando(MONTADAS.batalha); c.centro = { gx: l.reduce((n, u) => n + u.gx, 0) / l.length, gy: l.reduce((n, u) => n + u.gy, 0) / l.length }; }
  await olhar(aba, { gx: c.gx, gy: c.gy, ...c.centro, px: c.px });
  await aba.evaluate(() => { window.__sertao.laco.retomar(); });
  return { aba, consulta };
}

try {
  mkdirSync(onde, { recursive: true });
  for (const c of CENAS.filter((x) => soEstas === null || soEstas.includes(x.nome))) {
    const nome = `${perfil}/${c.nome}`;
    const { aba, consulta } = await preparar(c);
    const gesto = await GESTOS[c.mao](aba, nome, c);
    await aba.waitForTimeout(AQUECE_MS);
    const custo = resumir(await medir(aba, MEDIDA_MS), consulta);
    await aba.evaluate(() => { window.__sertao.laco.pausar(); });
    const textura = await memoriaDeTextura(aba);
    // o carimbo de "PAUSADO" nao entra na foto: ela mostra o quadro da partida andando
    await aba.addStyleTag({ content: '#minimapa .aviso-tempo { visibility: hidden; }' });
    const chuva = await aba.evaluate(() => window.__sertao.palco.mundo.ambiente.uChuva.value);
    const foto = await fotografar(aba, path.join(onde, `${c.nome}.jpg`), { cena: c.nome, gesto, chuva });
    const linha = { cena: c.nome, foto, gesto, chuva, custo: { ...custo, texturaMiB: textura.MiB } };
    afirmar(foto.perfil === perfil && foto.camera.pxPorCelula === c.px && foto.clima === c.clima, `${nome}: perfil ${foto.perfil}, ${foto.camera.pxPorCelula} px por celula, ${foto.clima}`);
    if (c.chove === true) afirmar(chuva >= CHUVA_MINIMA, `${nome}: chove no quadro da foto, com forca ${chuva.toFixed(2)}`);
    afirmar(foto.semModelo.length === 0, `${nome}: ${foto.semModelo.length} pecas sem modelo`);
    afirmar(custo.chamadas <= TETOS.chamadas && custo.triangulos <= TETOS.triangulos && textura.MiB <= TETOS.texturaMiB, `${nome}: ${custo.fps} FPS, ${custo.chamadas} chamadas, ${custo.triangulos} triangulos, ${textura.MiB} MiB`);
    if (c.calma === true) {
      const com = await oQueInforma(aba);
      await aba.evaluate(() => { window.__sertao.palco.mundo.enfeitar({ passaros: false, bichos: false, poeiraDePasso: false, capim: 0, sombra: 1024, densidade: 1, vento: 0 }); });
      const sem = await oQueInforma(aba);
      const fotoSem = await fotografar(aba, path.join(onde, `${c.nome}-sem-enfeites.jpg`), { cena: `${c.nome}-sem-enfeites` });
      afirmar(JSON.stringify(com) === JSON.stringify(sem) && fotoSem.hash === foto.hash, `${nome}: sem enfeites, no mesmo passo, o que informa e o mesmo: ${JSON.stringify(sem)}`);
      await aba.evaluate(() => { window.__sertao.laco.retomar(); }); await aba.waitForTimeout(500);
      linha.semEnfeites = { foto: fotoSem, informa: { com, sem }, custo: resumir(await medir(aba, MEDIDA_MS), consulta) };
    }
    await aba.close();
    linhas.push(linha);
  }
  // os filmes ficam por ultimo, em abas so deles: gravar a tela pesa no quadro, e a medida e sem isso
  for (const c of CENAS.filter((x) => x.filme === true && soEstas === null)) {
    const rolo = path.join(RAIZ, 'test-output', `regua-${perfil}-${c.nome}`); rmSync(rolo, { recursive: true, force: true });
    const { aba } = await preparar(c, { filme: rolo });
    await GESTOS[c.mao](aba, `${perfil}/${c.nome}, filme`, c);
    await aba.waitForTimeout(8000);
    await aba.close();
    const [f] = readdirSync(rolo); const filme = `${c.nome}.webm`; rmSync(path.join(onde, filme), { force: true }); renameSync(path.join(rolo, f), path.join(onde, filme));
    linhas.find((l) => l.cena === c.nome).filme = filme;
  }
  afirmar(jogo.erros.length === 0, `${perfil}: ${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
} finally { await jogo.fechar(); await sim.fechar(); }
writeFileSync(path.join(onde, 'regua.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, perfil, cenas: linhas, falhas }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
