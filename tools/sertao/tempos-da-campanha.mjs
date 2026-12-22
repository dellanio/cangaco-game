// B7 — quanto tempo a fase da ao jogador, em passos: a marcha da tropa dele ate cada alvo, a de cada leva ate o predio mais perto, e
// quanto passa entre o aviso e a chegada. O caminho e o da propria simulacao, a pe e montado.
//   node tools/trava-de-testes.js node tools/sertao/tempos-da-campanha.mjs [--saida docs/propostas/evidencias/campanha/tempos.json]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const i = process.argv.indexOf('--saida');
const saida = path.resolve(RAIZ, i < 0 ? 'docs/propostas/evidencias/campanha/tempos.json' : process.argv[i + 1]);
const node = await createServer({ root: RAIZ, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { dadosDaFase, criarFase, faseDaCampanha } = await node.ssrLoadModule('/src/sim/fase.ts');
  const { rawGameData } = await node.ssrLoadModule('/src/sim/data/raw.ts');
  const { buscarCaminho, tileAndavel } = await node.ssrLoadModule('/src/sim/pathfinding.ts');
  const { tilesDaPorta } = await node.ssrLoadModule('/src/sim/estradas.ts');
  const { classeDaUnidade } = await node.ssrLoadModule('/src/sim/condicao.ts');
  const { defDaTropa } = await node.ssrLoadModule('/src/sim/combate.ts');
  /** Passos por celula: o que `data/units.json` da a quem anda e a quem monta (5 e 3 na escala do jogo). */
  const PASSOS = { ape: 5, montado: 3 };
  const fases = [];
  for (const { id } of rawGameData.fases) {
    const dados = dadosDaFase(id); const s = criarFase(id, dados); const def = faseDaCampanha(id, dados);
    const cheb = (a, b) => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy));
    const unidades = s.unidades.ordem.map((u) => s.unidades.porId[u]);
    const predios = s.predios.ordem.map((p) => s.predios.porId[p]);
    const portas = (p) => tilesDaPorta(p, dados).filter((t) => tileAndavel(s, t, 'livre', dados));
    const marcha = (de, alvos, montado) => {
      const c = alvos.length === 0 ? null : buscarCaminho(s, de, alvos, 'livre', dados);
      return c === null ? null : { celulas: c.tiles.length, passos: c.tiles.length * (montado ? PASSOS.montado : PASSOS.ape) };
    };
    const tropa = unidades.filter((u) => u.lado === 0 && classeDaUnidade(u.tipo, dados) === 'militar');
    const primeira = tropa.find((u) => defDaTropa(u.tipo, dados)?.montado !== true) ?? tropa[0];
    const alvos = predios.filter((p) => p.lado !== 0).map((p) => ({ predio: p.tipo, em: [p.gx, p.gy], marcha: primeira === undefined ? null : marcha(primeira, portas(p), false) }));
    const meus = predios.filter((p) => p.lado === 0);
    const avisos = def.marcos.filter((m) => m.quando.tipo === 'tempo').map((m) => ({ id: m.id, tick: m.quando.tick ?? m.quando.ticks })).sort((a, b) => a.tick - b.tick);
    const levas = def.ondas.map((o) => {
      const perto = [...meus].sort((a, b) => cheb(a, o.de) - cheb(b, o.de))[0];
      const montada = o.tropas.every((t) => defDaTropa(t.tipo, dados)?.montado === true);
      const m = perto === undefined ? null : marcha(o.de, portas(perto), montada);
      const aviso = [...avisos].reverse().find((a) => a.tick <= o.tick) ?? null;
      return { nasce: o.tick, alvo: perto?.tipo ?? null, marcha: m, aviso, doAvisoAteChegar: m === null || aviso === null ? null : o.tick + m.passos - aviso.tick };
    });
    const prazo = def.objetivos.derrota.find((o) => o.tipo === 'prazo')?.ticks ?? null;
    fases.push({ id, prazo, avisos, alvos, levas, fuga: def.fuga ?? null, portao: def.portao === undefined ? null : { ...def.portao, tiles: undefined } });
    console.log(`${id}: alvos ${alvos.map((a) => `${a.predio} ${a.marcha?.passos ?? 'sem caminho'}`).join(', ')}; levas ${levas.map((l) => `${l.nasce}+${l.marcha?.passos ?? '?'}`).join(', ')}`);
  }
  mkdirSync(path.dirname(saida), { recursive: true });
  writeFileSync(saida, `${JSON.stringify({ passosPorCelula: PASSOS, fases }, null, 2)}\n`);
} finally { await node.close(); }
