// K-TELA-BATALHA-60X60, item 3 — dois clientes numa sala, no 3D novo: a sala abre pelo saguao, cada um manda a propria tropa com o mouse,
// os bandos se encontram, lutam quando a paz acaba, e um desiste. Os hashes tem de bater em todo passo que as duas paginas viram, e
// cada pagina mostra a propria vila, os proprios avisos e o proprio fim.
//   node tools/trava-de-testes.js node tools/sertao/dois-clientes.mjs [--saida docs/propostas/evidencias/dois-clientes] [--placa rtx]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, caderno, doCommit, fotografar, opcoes } from './foto.mjs';
import { criarMao } from './mao.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';
import { abrirServidor } from './sala.mjs';

const { apertar, compararHistorias } = createRequire(import.meta.url)('../shots/_sala.js');
const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/dois-clientes'));
/** Passos de luta antes de um desistir, e o quanto se espera por ela. */
const LUTA = 500;
const sim = await abrirSim();
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { caixaDeTipo } = await sim.carregar('/src/sim/footprint.ts');
const { posicaoDaUnidade } = await sim.carregar('/src/sim/selectors.ts');
const { classeDaUnidade } = await sim.carregar('/src/sim/condicao.ts');
const { buscarCaminho } = await sim.carregar('/src/sim/pathfinding.ts');
const ehMilitar = (t) => classeDaUnidade(t, gameData) === 'militar' && t !== 'priest';

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const servidor = await abrirServidor();
const { falhas, afirmar } = caderno();
const fotos = []; const ordens = []; const minimapa = [];
try {
  mkdirSync(pasta, { recursive: true });
  const paginas = [];
  for (const nome of ['Ana', 'Bia']) {
    const contexto = await jogo.navegador.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    const busca = nome === 'Ana' ? `?sala=nova&servidor=${servidor.endereco}` : `?entrar=${paginas[0].codigo}&servidor=${servidor.endereco}`;
    const aba = await jogo.abrir(busca, { contexto, ate: '#saguao-nome' });
    await aba.fill('#saguao-nome', nome);
    await apertar(aba, nome === 'Ana' ? '[data-acao="criar-sala"]' : '[data-acao="entrar-na-sala"]');
    await aba.waitForSelector('#saguao-link');
    paginas.push({ nome, aba, codigo: new URL((await aba.locator('#saguao-link').textContent()) ?? '').searchParams.get('entrar') });
  }
  const [A, B] = paginas;
  await A.aba.selectOption('[data-campo="velocidade"]', '3');
  await apertar(B.aba, '[data-acao="pronto"]');
  await A.aba.waitForFunction(() => document.querySelector('.saguao-vaga[data-vaga="1"]')?.dataset.pronto === 'true');
  await apertar(A.aba, '[data-acao="pronto"]');
  await A.aba.waitForFunction(() => document.querySelector('[data-acao="comecar"]')?.getAttribute('aria-disabled') === 'false');
  await apertar(A.aba, '[data-acao="comecar"]');
  for (const p of paginas) {
    await p.aba.waitForFunction(() => window.__cangaco?.pronto === true && window.__sertao !== undefined && window.__cangaco.registrarHashesPorTick !== undefined, null, { timeout: 90_000 });
    await p.aba.evaluate(() => { window.__cangaco.registrarHashesPorTick(); });
    p.lado = await p.aba.evaluate(() => window.__sertao.lado);
    p.mao = criarMao(p.aba, { dados: gameData, caixaDeTipo, posicaoDaUnidade, ehMilitar, lado: p.lado });
    p.ler = async () => JSON.parse(await p.aba.evaluate(() => JSON.stringify(window.__sertao.estado())));
    p.tick = () => p.aba.evaluate(() => window.__sertao.estado().tick);
  }
  const placa = await lerPlaca(A.aba);
  afirmar(A.lado === 0 && B.lado === 1, `Ana e o lado ${A.lado}, Bia e o lado ${B.lado}`);

  // ---------------------------------------------------------------- cada uma abre na propria vila
  const s0 = await A.ler();
  for (const p of paginas) {
    const casa = s0.predios.ordem.map((id) => s0.predios.porId[id]).find((q) => q.lado === p.lado && q.tipo === 'storehouse');
    const v = await p.aba.evaluate(() => ({ x: window.__sertao.palco.vista.x, z: window.__sertao.palco.vista.z, vejo: window.__sertao.autorizadas() }));
    const longe = Math.hypot(v.x - casa.gx, v.z - casa.gy);
    const alheias = v.vejo.unidades.filter((id) => s0.unidades.porId[id]?.lado === 1 - p.lado).length;
    afirmar(longe < 16, `${p.nome} abre a ${longe.toFixed(1)} celulas do proprio armazem`);
    afirmar(alheias === 0, `${p.nome} nao ve ninguem do outro lado no comeco (${alheias})`);
    fotos.push(await fotografar(p.aba, path.join(pasta, `1-vila-${p.nome}.jpg`), { quem: p.nome }));
  }

  // ---------------------------------------------------------------- K-TELA-MINIMAPA-SEM-ZONA-MORTA: o clique em cima das placas e do mapa
  for (const classe of ['aviso-tempo', 'contador-de-paz']) {
    const q = await A.aba.evaluate((c) => {
      const e = document.querySelector('#minimapa canvas'); const m = e.getBoundingClientRect(); const b = document.querySelector(`#minimapa .${c}`)?.getBoundingClientRect();
      if (b === undefined || b.width === 0) return null;
      const [x, y] = [b.x + b.width / 2, b.y + b.height / 2]; const px = Number(e.dataset.pxPorTile);
      return { x, y, gx: (x - m.x - e.clientLeft - Number(e.dataset.x0)) / px, gy: (y - m.y - e.clientTop - Number(e.dataset.y0)) / px };
    }, classe);
    if (q === null) { afirmar(false, `${classe} devia estar por cima do minimapa`); continue; }
    await A.aba.mouse.click(q.x, q.y);
    await A.mao.quadro();
    const v = await A.aba.evaluate(() => ({ gx: window.__sertao.palco.vista.x, gy: window.__sertao.palco.vista.z }));
    minimapa.push({ classe, clicado: { gx: q.gx, gy: q.gy }, camera: v });
    afirmar(Math.hypot(v.gx - q.gx, v.gy - q.gy) < 2, `clique no ${classe}: celula ${q.gx.toFixed(1)},${q.gy.toFixed(1)}, camera em ${v.gx.toFixed(1)},${v.gy.toFixed(1)}`);
  }

  // ---------------------------------------------------------------- as duas tropas marcham para o meio do caminho
  const tropa = (s, lado) => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === lado && ehMilitar(u.tipo));
  const caminho = buscarCaminho(s0, tropa(s0, 0)[0], [{ gx: tropa(s0, 1)[0].gx, gy: tropa(s0, 1)[0].gy }], 'livre', gameData).tiles;
  const meio = Math.floor(caminho.length / 2);
  // na paz, longe do tiro uma da outra: quem atira escolhe alvo sozinho, tambem na paz (PROGRESS, Perguntas em aberto)
  const paradas = [caminho[meio - 7], caminho[meio + 7]];
  const encontro = [caminho[meio - 2], caminho[meio + 2]];
  const quantos = [];
  for (const [i, p] of paginas.entries()) {
    const s = await p.ler();
    const ids = tropa(s, p.lado).map((u) => u.id);
    quantos.push(ids.length);
    await p.mao.executar(s, { type: 'MoveUnits', unidades: ids, destino: { gx: paradas[i].gx, gy: paradas[i].gy } });
    ordens.push({ quem: p.nome, tick: await p.tick(), pedido: 'MoveUnits', homens: ids.length, destino: paradas[i] });
  }
  await A.aba.waitForTimeout(3000);
  const andando = await A.ler();
  for (const p of paginas) afirmar(tropa(andando, p.lado).some((u) => u.fsm === 'marchando'), `a tropa de ${p.nome} marcha na pagina de Ana`);

  // ---------------------------------------------------------------- a paz acaba, e cada uma manda atacar
  const paz = s0.pazAteTick ?? 0;
  await A.aba.waitForFunction((t) => window.__sertao.estado().tick > t + 5, paz, { timeout: 420_000 });
  const noFimDaPaz = await A.ler();
  const vivos = [tropa(noFimDaPaz, 0).length, tropa(noFimDaPaz, 1).length];
  afirmar(vivos[0] === quantos[0] && vivos[1] === quantos[1], `ninguem caiu na paz: ${vivos.join(' e ')} homens`);
  for (const [i, p] of paginas.entries()) {
    const s = await p.ler();
    const ids = tropa(s, p.lado).map((u) => u.id);
    await p.mao.executar(s, { type: 'MoveUnits', unidades: ids, destino: { gx: encontro[i].gx, gy: encontro[i].gy } });
    ordens.push({ quem: p.nome, tick: await p.tick(), pedido: 'MoveUnits', homens: ids.length, destino: encontro[i] });
  }
  for (const p of paginas) await p.aba.waitForFunction((eu) => {
    const s = window.__sertao.estado();
    return window.__sertao.autorizadas().unidades.some((id) => s.unidades.porId[id]?.lado === 1 - eu);
  }, p.lado, { timeout: 60_000 }).catch(() => undefined);
  for (const p of paginas) {
    for (let tentativa = 0; tentativa < 4; tentativa += 1) {
      const s = await p.ler();
      const vistos = new Set(await p.aba.evaluate(() => window.__sertao.autorizadas().unidades));
      const nossos = tropa(s, p.lado); const centro = nossos[0];
      const alvo = tropa(s, 1 - p.lado).filter((u) => vistos.has(u.id)).sort((a, b) => Math.hypot(a.gx - centro.gx, a.gy - centro.gy) - Math.hypot(b.gx - centro.gx, b.gy - centro.gy))[0];
      if (alvo === undefined) { afirmar(false, `${p.nome} nao ve inimigo nenhum no encontro`); break; }
      try {
        await p.mao.executar(s, { type: 'AttackUnit', unidades: nossos.map((u) => u.id), alvo: alvo.id });
        ordens.push({ quem: p.nome, tick: await p.tick(), pedido: 'AttackUnit', homens: nossos.length, alvo: alvo.id });
        break;
      } catch (e) { console.log(`     gesto perdido de ${p.nome}: ${e.message}`); }
    }
  }
  const daLuta = await A.tick();
  // a foto e da luta em curso, nas duas paginas ao mesmo tempo
  await Promise.all(paginas.map(async (p) => {
    await p.aba.waitForFunction((n) => { const s = window.__sertao.estado(); return s.unidades.ordem.filter((id) => s.unidades.porId[id].fsm === 'lutando').length >= n; }, 6, { timeout: 60_000 }).catch(() => undefined);
    const s = await p.ler();
    const lutando = s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.fsm === 'lutando');
    afirmar(lutando.length > 0, `${p.nome} fotografa a luta em curso: ${lutando.length} homens`);
    if (lutando.length > 0) await p.mao.enquadrar([{ gx: Math.round(lutando.reduce((n, u) => n + u.gx, 0) / lutando.length), gy: Math.round(lutando.reduce((n, u) => n + u.gy, 0) / lutando.length) }]);
    await p.mao.quadro();
    const avisos = await p.aba.evaluate(() => ({ alertas: document.querySelector('#alertas')?.innerText ?? '', jornal: document.querySelector('#jornal')?.innerText ?? '', contas: { ...window.__sertao.palco.mundo.efeitos.contas } }));
    p.avisos = avisos; p.lutando = lutando.length;
    // K-TELA-RETRATO-DO-BANDO: cada pagina mostra a propria cor na barra da tropa e no menu
    const imagens = await p.aba.evaluate(() => [...document.querySelectorAll('#barra-da-tropa img, #menu-build img.retrato')].map((e) => e.getAttribute('src') ?? ''));
    afirmar(imagens.length > 0 && imagens.every((u) => u.includes(`-${p.lado}.`)), `${p.nome} ve ${imagens.length} retratos, todos do lado ${p.lado}`);
    fotos.push(await fotografar(p.aba, path.join(pasta, `2-luta-${p.nome}.jpg`), { quem: p.nome, lutando: lutando.length, ...avisos }));
    afirmar(avisos.contas.acerto + avisos.contas.erro > 0, `${p.nome} viu a luta: ${JSON.stringify(avisos.contas)}`);
  }));
  await A.aba.waitForFunction((t) => window.__sertao.estado().tick > t, daLuta + LUTA, { timeout: 120_000 });
  const fimDaLuta = await A.ler();
  const sobraram = [tropa(fimDaLuta, 0).length, tropa(fimDaLuta, 1).length];
  afirmar(sobraram[0] < quantos[0] || sobraram[1] < quantos[1], `houve baixa: ${quantos.join(' e ')} homens viraram ${sobraram.join(' e ')}`);

  // ---------------------------------------------------------------- Bia desiste: cada pagina mostra o proprio fim
  await apertar(B.aba, '#abas [data-aba="opcoes"]');
  await B.aba.waitForSelector('#opcoes [data-acao="desistir"]', { state: 'visible' });
  await apertar(B.aba, '#opcoes [data-acao="desistir"]');
  await B.aba.waitForSelector('#opcoes [data-acao="desistir-sim"]', { state: 'visible' });
  await apertar(B.aba, '#opcoes [data-acao="desistir-sim"]');
  for (const [p, fim] of [[A, 'vitoria'], [B, 'derrota']]) {
    await p.aba.waitForFunction((f) => document.querySelector('#fim-de-partida')?.dataset.fim === f, fim, { timeout: 30_000 });
    fotos.push(await fotografar(p.aba, path.join(pasta, `3-fim-${p.nome}.jpg`), { quem: p.nome, fim }));
    afirmar(true, `${p.nome} le ${fim}`);
  }
  const historias = await compararHistorias(A.aba, B.aba);
  afirmar(historias.comuns.length > paz && historias.diferentes.length === 0, `hash igual em ${historias.comuns.length} passos vistos pelas duas; diferentes: ${historias.diferentes.slice(0, 5).join(', ') || 'nenhum'}`);
  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'dois-clientes.json'), `${JSON.stringify({
    ...doCommit(), navegador: jogo.versao, placa, mapa: await A.aba.evaluate(() => window.__sertao.mapa()), semente: s0.rng.seed, velocidade: 3, paz, minimapa, ordens, homens: quantos, noFimDaPaz: vivos, lutandoNaFoto: paginas.map((p) => p.lutando), sobraram,
    passosComparados: historias.comuns.length, passosDiferentes: historias.diferentes.length, avisos: { Ana: A.avisos, Bia: B.avisos },
    fotos: fotos.map(({ arquivo, quem, lado, tick, sha256 }) => ({ arquivo, quem, lado, tick, sha256 })), falhas, erros: jogo.erros,
  }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); servidor.fechar(); await sim.fechar(); }
