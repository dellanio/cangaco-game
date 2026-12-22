// K-ARTE-VINTE-E-NOVE-UNIDADES — o filme sem pausa: a vila trabalhando, a tropa em marcha, virando, interrompida, atirando, batendo,
// apanhando e caindo, com a camera indo e voltando entre os niveis de detalhe. O jogo anda a 1x o tempo todo e so o mouse manda.
// Ao lado do filme, o que cada quadro mostrou: que clipes passaram, em que segundo, e quanto o pe do corpo desenhado saiu do lugar.
//   node tools/trava-de-testes.js node tools/sertao/movimento.mjs [--saida docs/propostas/evidencias/movimento] [--placa rtx]
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, caderno, doCommit, olhar, opcoes, sossegar } from './foto.mjs';
import { criarMao } from './mao.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/movimento'));
const provisorio = path.join(RAIZ, 'test-output', 'filme-movimento');
/** O que o filme tem de mostrar, pelo nome do clipe que a pessoa estava fazendo num quadro desenhado e a vista. */
const PRECISA = {
  repouso: /\.parado$/, marcha: /\.(marchar|andar|correr)$/, transporte: /\.(carregar|segurar)$/, trabalho: /^civil\.(bater|cavar|martelar|semear|colher|pescar|serrar)$/,
  ataque: /^(lamina|haste|monta)\.atacar$/, disparo: /^(cano|bodoque|funda)\.atacar$/, reacao: /\.reagir$/, queda: /\.cair$/,
};
const sim = await abrirSim();
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { caixaDeTipo } = await sim.carregar('/src/sim/footprint.ts');
const { posicaoDaUnidade } = await sim.carregar('/src/sim/selectors.ts');
const { classeDaUnidade } = await sim.carregar('/src/sim/condicao.ts');
const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
try {
  mkdirSync(pasta, { recursive: true });
  rmSync(provisorio, { recursive: true, force: true });
  const aba = await jogo.abrir('?recorte&pausado&semente=5', { filme: provisorio });
  const placa = await lerPlaca(aba);
  await sossegar(aba);
  const mao = criarMao(aba, { dados: gameData, caixaDeTipo, posicaoDaUnidade, ehMilitar: (t) => classeDaUnidade(t, gameData) === 'militar' });
  const ler = async () => JSON.parse(await aba.evaluate(() => JSON.stringify(window.__sertao.estado())));
  await olhar(aba, { gx: 35, gy: 33, px: 80 });

  /** Um olheiro por quadro: que clipes estao a vista, que nivel, quem virou, quem trocou de tarefa no meio. */
  await aba.evaluate(() => {
    const j = window.__sertao; const { palco } = j; const { gente } = palco.mundo;
    const reg = { inicio: performance.now(), quadros: 0, clipes: {}, niveis: [], viradas: 0, interrupcoes: {}, saltos: [], maiorQuadroMs: 0, passosPulados: 0 };
    window.__filme = reg;
    const antes = new Map(); let anterior = performance.now(); let tick = j.estado().tick;
    const aVista = (c) => { const v = palco.vista; return Math.abs(c.x1 - v.x) < v.largura / v.pxPorCelula / 2 - 1 && Math.abs(c.z1 - v.z) < v.altura / v.pxPorCelula / 2 / 0.79 - 1; };
    const um = (agora) => {
      if (window.__filme !== reg) return;
      reg.quadros += 1; reg.maiorQuadroMs = Math.max(reg.maiorQuadroMs, agora - anterior); anterior = agora;
      const t = Number(((agora - reg.inicio) / 1000).toFixed(2));
      if (reg.niveis.at(-1)?.nivel !== gente.nivel) reg.niveis.push({ t, nivel: gente.nivel, px: Number(palco.vista.pxPorCelula.toFixed(1)) });
      const novo = j.estado().tick;
      if (novo !== tick) {
        reg.passosPulados = Math.max(reg.passosPulados, novo - tick); 
        for (const [c, idade] of [...[...gente.vivos.values()].map((c) => [c, null]), ...gente.mortos.map((m) => [m.corpo, m.idade])]) {
          const a = antes.get(c);
          if (aVista(c)) {
            const r = (reg.clipes[c.nome] ??= { primeiro: t, quadros: 0, quem: c.tipo }); r.quadros += 1;
            // a reacao entra por baixo do clipe da vez
            if (c.reacao < 3) { const q = (reg.clipes[`${c.jeito}.reagir`] ??= { primeiro: t, quadros: 0, quem: c.tipo }); q.quadros += 1; }
            if (Math.abs(c.g1 - c.g0) > 0.6) reg.viradas += 1;
            if (a !== undefined && a.nome !== c.nome) { const k = `${a.nome} > ${c.nome}`; reg.interrupcoes[k] = (reg.interrupcoes[k] ?? 0) + 1; }
            // andou no desenho o que um passo da regra permite? mais que isso e corpo que pula
            const d = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
            if (idade === null && novo - tick === 1 && d > 0.52) reg.saltos.push({ t, quem: c.tipo, id: c.id, d: Number(d.toFixed(3)) });
          }
          antes.set(c, { nome: c.nome });
        }
        tick = novo;
      }
      window.requestAnimationFrame(um);
    };
    window.requestAnimationFrame(um);
  });
  const esperar = (ms) => aba.waitForTimeout(ms);
  const roda = async (n, cada = 130) => { for (let i = 0; i < Math.abs(n); i += 1) { await aba.mouse.wheel(0, n > 0 ? -120 : 120); await esperar(cada); } };
  const tropa = async (tipos) => { const s = await ler(); return { s, ids: s.unidades.ordem.filter((id) => s.unidades.porId[id].lado === 0 && tipos.includes(s.unidades.porId[id].tipo)) }; };
  const mandar = async (tipos, comando) => { const { s, ids } = await tropa(tipos); await mao.executar(s, { ...comando, unidades: ids }); };

  await mao.pausar(false);
  // ---- a vila: quem carrega, quem martela, quem colhe
  await esperar(9000);
  await aba.mouse.move(1000, 520); await roda(-10); await esperar(2500); await roda(6); await esperar(1500);
  // ---- a marcha, a volta no meio do caminho e a parada
  await mandar(['militia'], { type: 'MoveUnits', destino: { gx: 46, gy: 41 }, direcao: 2 });
  await esperar(2600);
  await mandar(['militia'], { type: 'MoveUnits', destino: { gx: 36, gy: 41 }, direcao: 6 });
  await esperar(2200);
  await aba.keyboard.press('q');
  await esperar(1500);
  // ---- a cavalaria corre, os atiradores chegam perto, e a luta
  await mandar(['knight'], { type: 'MoveUnits', destino: { gx: 53, gy: 40 }, direcao: 3 });
  await mandar(['bowman'], { type: 'MoveUnits', destino: { gx: 50, gy: 43 }, direcao: 2 });
  await mandar(['militia'], { type: 'MoveUnits', destino: { gx: 53, gy: 44 }, direcao: 2 });
  await esperar(9000);
  for (let volta = 0; volta < 6; volta += 1) {
    const s = await ler();
    const alvo = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((u) => u.lado === 1);
    if (alvo === undefined) break;
    for (const tipos of [['militia'], ['bowman'], ['knight']]) { try { await mandar(tipos, { type: 'AttackUnit', alvo: alvo.id }); } catch (e) { console.log(`     gesto perdido: ${e.message}`); } }
    await olhar(aba, { gx: alvo.gx - 2, gy: alvo.gy, px: volta % 2 === 0 ? 80 : 44 });
    await esperar(6500);
  }
  await roda(-8); await esperar(2500); await roda(8); await esperar(2500);
  const lido = await aba.evaluate(() => { const r = window.__filme; window.__filme = null; const s = window.__sertao.estado(); return { ...r, segundos: (performance.now() - r.inicio) / 1000, tick: s.tick, hash: window.__sertao.hash(), semente: s.rng.seed, pausado: window.__sertao.laco.pausado }; });

  const visto = Object.fromEntries(Object.entries(PRECISA).map(([papel, nome]) => [papel, Object.entries(lido.clipes).filter(([k]) => nome.test(k)).map(([k, v]) => ({ clipe: k, ...v })).sort((a, b) => a.primeiro - b.primeiro)]));
  for (const [papel, lista] of Object.entries(visto)) afirmar(lista.length > 0, `${papel}: ${lista.map((c) => `${c.clipe} aos ${c.primeiro}s`).slice(0, 4).join(', ') || 'nao apareceu'}`);
  afirmar(new Set(lido.niveis.map((n) => n.nivel)).size >= 2, `niveis de detalhe vistos: ${lido.niveis.map((n) => `${n.nivel} aos ${n.t}s`).join(', ')}`);
  afirmar(lido.viradas > 0, `viradas: ${lido.viradas}`);
  afirmar(Object.keys(lido.interrupcoes).some((k) => /marchar > .*(parado|atacar)|atacar > .*marchar/.test(k)), `trocas de clipe no meio: ${Object.keys(lido.interrupcoes).length} pares`);
  afirmar(lido.saltos.length === 0, `corpos que pularam mais que um passo: ${JSON.stringify(lido.saltos.slice(0, 3))}`);
  const gravacao = aba.video();
  await aba.close();
  renameSync(await gravacao.path(), path.join(pasta, 'movimento.webm'));
  rmSync(provisorio, { recursive: true, force: true });
  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'movimento.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, filme: { arquivo: 'movimento.webm', segundos: Number(lido.segundos.toFixed(1)), quadros: lido.quadros, velocidade: 1 }, visto, ...lido, falhas, erros: jogo.erros }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); await sim.fechar(); }
