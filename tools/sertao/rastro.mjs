// K-TELA-PONTE-SEM-RASTRO — no build: jogar, salvar, abrir outra partida, carregar a primeira, rever a gravacao e entrar numa sala do
// outro lado, tudo na mesma aba. Depois de cada troca, o que vai para a placa tem de ser igual ao de uma aba recem-aberta no mesmo estado.
//   node tools/sertao/rastro.mjs [--saida docs/propostas/evidencias/mundo/rastro.json] [--placa rtx]
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';
import { abrirServidor } from './sala.mjs';

const { apertar } = createRequire(import.meta.url)('../shots/_sala.js');
const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const saida = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mundo/rastro.json'));
const CENTRO = { gx: 36, gy: 36 };

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const servidor = await abrirServidor();
const falhas = []; const trocas = []; const maquina = { placa: null };
const afirmar = (certo, texto) => { if (!certo) falhas.push(texto); console.log(`${certo ? 'ok  ' : 'NAO '} ${texto}`); };
/** O que a aba mostra e guarda, com a camera e o quadro no mesmo lugar em todas. */
const ler = (aba, centro = CENTRO) => aba.evaluate(async (c) => {
  const j = window.__sertao; const { palco } = j;
  palco.definirZoom(44); palco.centrarEm(c);
  // o ponteiro sai do mapa: marca de cursor nao e rastro de partida
  palco.desenhista.domElement.dispatchEvent(new window.PointerEvent('pointerleave'));
  for (let i = 0; i < 8; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
  await new Promise((r) => { setTimeout(r, 700); });
  const { memory, programs } = palco.desenhista.info;
  const som = window.__cangacoSom.contadores();
  return {
    resumo: palco.resumo(), tick: j.estado().tick, hash: j.hash(), lado: j.lado, geometrias: memory.geometries, texturas: memory.textures, programas: programs.length,
    vozes: som.trabalho.vozes, recibo: palco.recibo, destino: palco.destino, aviso: palco.avisoNoChao, previa: palco.mundo.sinais.previa, tropa: window.__cangaco.selecaoMilitar.length,
  };
}, centro);
const comparar = (nome, usada, limpa) => {
  const partes = [...new Set([...Object.keys(usada.resumo), ...Object.keys(limpa.resumo)])];
  const diferentes = partes.filter((p) => usada.resumo[p] !== limpa.resumo[p]);
  const nada = usada.recibo === null && usada.destino === null && usada.aviso === null && usada.previa === null && usada.tropa === 0;
  const memoria = usada.geometrias === limpa.geometrias && usada.texturas === limpa.texturas && usada.programas === limpa.programas;
  const vozes = JSON.stringify(usada.vozes) === JSON.stringify(limpa.vozes);
  afirmar(usada.hash === limpa.hash && usada.tick === limpa.tick, `${nome}: as duas abas estao no mesmo estado (${usada.tick} ${usada.hash}, ${limpa.tick} ${limpa.hash})`);
  afirmar(partes.length > 10 && diferentes.length === 0, `${nome}: a placa recebe o mesmo (${partes.length} partes, ${diferentes.length} diferentes${diferentes.length > 0 ? `: ${diferentes.slice(0, 3).join()}` : ''})`);
  afirmar(memoria, `${nome}: nada sobra na placa (${usada.geometrias}/${limpa.geometrias} geometrias, ${usada.texturas}/${limpa.texturas} texturas, ${usada.programas}/${limpa.programas} programas)`);
  afirmar(vozes, `${nome}: os mesmos canais de som (${JSON.stringify(usada.vozes)} e ${JSON.stringify(limpa.vozes)})`);
  afirmar(nada, `${nome}: nenhuma marca, recibo, aviso, previa ou tropa na mao`);
  const { resumo: _a, ...u } = usada; const { resumo: _b, ...l } = limpa;
  trocas.push({ troca: nome, partes: partes.length, diferentes, usada: u, limpa: l });
};
const sossegar = async (aba) => { await aba.keyboard.press('Escape'); await aba.evaluate(() => { for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; } }); };
try {
  const perfil = await jogo.navegador.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const usada = await jogo.abrir('?pausado', { contexto: perfil });
  maquina.placa = await lerPlaca(usada);
  const limpa = async (busca, preparar) => { const a = await jogo.abrir(busca, { contexto: perfil }); await a.setViewportSize({ width: 1920, height: 1080 }); await sossegar(a); if (preparar !== undefined) await preparar(a); const l = await ler(a); await a.close(); return l; };
  await sossegar(usada);

  // ---------------------------------------------------------------- jogar: rua, obra, tropa e marcha, com a partida andando
  await usada.evaluate((c) => { window.__sertao.palco.definirZoom(44); window.__sertao.palco.centrarEm(c); }, CENTRO);
  await usada.waitForTimeout(200);
  const tela = (gx, gy) => usada.evaluate((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
  await usada.keyboard.press('r');
  const [a, b] = [await tela(28, 37), await tela(38, 37)];
  await usada.mouse.move(a.x, a.y); await usada.mouse.down(); await usada.mouse.move(b.x, b.y, { steps: 8 }); await usada.waitForTimeout(150); await usada.mouse.up();
  await usada.keyboard.press('Escape');
  await apertar(usada, '[data-predio="schoolhouse"]');
  const lote = await tela(36, 40);
  await usada.mouse.move(lote.x, lote.y); await usada.mouse.down(); await usada.waitForTimeout(150); await usada.mouse.up();
  await usada.evaluate(() => { window.__sertao.laco.retomar(); });
  await usada.waitForTimeout(8000);
  await usada.evaluate(() => { window.__sertao.laco.pausar(); });
  const jogado = await usada.evaluate(() => ({ tick: window.__sertao.estado().tick, comandos: JSON.parse(window.__cangaco.gravacao()).entradas.flatMap((e) => e.comandos).map((c) => c.type), estradas: Object.keys(window.__sertao.estado().estradasPlanejadas ?? {}).length }));
  afirmar(jogado.tick > 40 && jogado.comandos.includes('PlaceRoad') && jogado.comandos.includes('PlaceBlueprint'), `a partida andou com ordens (${JSON.stringify(jogado)})`);
  const gravacao = await usada.evaluate(() => window.__cangaco.gravacao());

  // ---------------------------------------------------------------- salvar
  await apertar(usada, '#abas [data-aba="opcoes"]');
  await apertar(usada, '#opcoes .arquivo .botoes [data-acao="abrir-salvar"]');
  await apertar(usada, '#gavetas [data-acao="salvar"][data-gaveta="1"]');
  await usada.waitForFunction(() => window.localStorage.length > 0);
  await usada.keyboard.press('Escape');
  const salvo = await usada.evaluate(() => window.__sertao.hash());

  // ---------------------------------------------------------------- outra partida, na mesma aba
  await apertar(usada, '#opcoes .arquivo .botoes [data-acao="escaramuca"]');
  await usada.waitForFunction((h) => window.__sertao.hash() !== h, salvo);
  comparar('outra partida', await ler(usada), await limpa('?escaramuca&pausado'));
  await usada.evaluate(() => { window.__sertao.laco.retomar(); });
  await usada.waitForTimeout(5000);
  await usada.evaluate(() => { window.__sertao.laco.pausar(); });

  // ---------------------------------------------------------------- carregar a primeira
  await apertar(usada, '#opcoes .arquivo .botoes [data-acao="abrir-carregar"]');
  await apertar(usada, '#gavetas [data-acao="carregar"][data-gaveta="1"]');
  await usada.waitForFunction((h) => window.__sertao.hash() === h, salvo);
  comparar('carregar a primeira', await ler(usada), await limpa('?gaveta=1&pausado'));

  // ---------------------------------------------------------------- rever a gravacao: o estado inicial dela e as mesmas ordens, passo a passo
  const rever = (aba) => aba.evaluate(({ texto, ate }) => {
    const g = JSON.parse(texto); const j = window.__sertao; const inicial = JSON.parse(g.inicial);
    j.substituir(inicial.estado ?? inicial);
    for (const e of g.entradas) {
      // a entrada guarda o passo ja dado: a ordem entra no passo que chega a ele
      if (e.tick - 1 > j.estado().tick) j.laco.avancar(e.tick - 1 - j.estado().tick);
      for (const c of e.comandos ?? [e.comando]) { const { lado: _lado, ...ordem } = c; j.enviar(ordem); }
      j.laco.avancar(1);
    }
    if (ate > j.estado().tick) j.laco.avancar(ate - j.estado().tick);
    // os sinais da ultima ordem somem com o tempo; a comparacao e do mundo, entao a partida volta a ser publicada
    j.substituir(j.estado());
    return j.hash();
  }, { texto: gravacao, ate: jogado.tick });
  const revisto = await rever(usada);
  afirmar(revisto === salvo, `rever a gravacao chega ao mesmo hash (${revisto} e ${salvo})`);
  comparar('rever a gravacao', await ler(usada), await limpa('?pausado', rever));

  // ---------------------------------------------------------------- trocar de lado: a mesma aba entra numa sala como o segundo jogador
  const ana = await jogo.abrir(`?sala=nova&servidor=${servidor.endereco}`, { ate: '#saguao-nome' });
  await ana.fill('#saguao-nome', 'Ana');
  await apertar(ana, '[data-acao="criar-sala"]');
  await ana.waitForSelector('#saguao-link');
  const link = (await ana.locator('#saguao-link').textContent()) ?? '';
  await usada.goto(link);
  await usada.waitForSelector('#saguao-nome');
  await usada.fill('#saguao-nome', 'Bia');
  await apertar(usada, '[data-acao="entrar-na-sala"]');
  await usada.waitForSelector('#saguao-link');
  await apertar(usada, '[data-acao="pronto"]');
  await ana.waitForFunction(() => document.querySelector('.saguao-vaga[data-vaga="1"]')?.dataset.pronto === 'true');
  await apertar(ana, '[data-acao="pronto"]');
  await ana.waitForFunction(() => document.querySelector('[data-acao="comecar"]')?.getAttribute('aria-disabled') === 'false');
  await apertar(ana, '[data-acao="comecar"]');
  for (const p of [ana, usada]) await p.waitForFunction(() => window.__cangaco?.pronto === true && window.__sertao !== undefined, null, { timeout: 90_000 });
  await usada.waitForTimeout(4000);
  await ana.keyboard.press('p');
  await usada.waitForFunction(() => /pausou/.test(document.querySelector('#aviso-de-espera')?.textContent ?? ''), null, { timeout: 15_000 });
  await usada.waitForTimeout(1500);
  const casaDela = await usada.evaluate(() => { const e = window.__sertao.estado(); const p = e.predios.ordem.map((id) => e.predios.porId[id]).find((q) => q.lado === window.__sertao.lado); return { gx: p.gx + 2, gy: p.gy + 3 }; });
  await sossegar(usada);
  // a tela do segundo lado foi montada passo a passo; republicar o estado tira o meio do caminho de cada corpo, que a recem-aberta nao tem
  const republicar = (aba) => aba.evaluate(() => { const { palco } = window.__sertao; palco.reiniciar(); palco.atualizar(window.__sertao.estado()); });
  await republicar(usada);
  const deBia = await ler(usada, casaDela);
  afirmar(deBia.lado === 1, `a aba agora e do lado 1 (${deBia.lado})`);
  await usada.reload();
  await usada.waitForFunction(() => window.__cangaco?.pronto === true && window.__sertao !== undefined, null, { timeout: 90_000 });
  await usada.waitForTimeout(1500);
  await sossegar(usada);
  await republicar(usada);
  comparar('trocar de lado', deBia, await ler(usada, casaDela));
} finally { servidor.fechar(); await jogo.fechar(); }
falhas.push(...jogo.erros.slice(0, 5));
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' }).trim();
mkdirSync(path.dirname(saida), { recursive: true });
writeFileSync(saida, `${JSON.stringify({ commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short', '--', 'src', 'data', 'public') === '', ...maquina, trocasConferidas: trocas.length, passou: falhas.length === 0, falhas, trocas }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
