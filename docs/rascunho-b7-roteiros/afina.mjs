// quanto dura a luta por tamanho e por tropa: gente viva e fracao na briga, passo a passo
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import { tmpdir } from 'node:os';
const raiz = process.cwd(); const { createServer } = await import(pathToFileURL(createRequire(path.join(raiz, 'package.json')).resolve('vite')).href); const { FASE } = await import(pathToFileURL(path.join(raiz, 'tools/sertao/cenarios-sim.mjs')).href);
const s = await createServer({ root: raiz, configFile: false, cacheDir: path.join(tmpdir(), 'pianco-afina'), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error' });
const { dadosDaFase, criarFase } = await s.ssrLoadModule('/src/sim/fase.ts'); const { tileAndavel } = await s.ssrLoadModule('/src/sim/pathfinding.ts'); const { step } = await s.ssrLoadModule('/src/sim/tick.ts');
const dados = dadosDaFase(FASE); const BRIGA = ['lutando', 'atirando', 'atacando', 'em_carga'];
const TROPAS = { mista: ['militia', 'axe_fighter', 'bowman', 'knight', 'pikeman', 'sword_fighter', 'crossbowman', 'scout', 'lance_carrier'], dura: ['sword_fighter', 'knight', 'sword_fighter', 'bowman', 'knight', 'sword_fighter'], ferro: ['sword_fighter', 'knight', 'pikeman', 'bowman'] };
for (const cfg of process.argv.slice(2)) {
  const [tropa, porLado, colunas, vaos, folego] = cfg.split(':'); const H = Number(folego ?? 0); const T = TROPAS[tropa]; const N = Number(porLado), C = Number(colunas), V = Number(vaos ?? 0);
  const b = criarFase(FASE, dados); const base = b.unidades.porId[b.unidades.ordem.find((id) => b.unidades.porId[id].tipo === 'militia')]; const porId = { ...b.unidades.porId }; const ordem = [...b.unidades.ordem]; let n = b.proximoId; const dos = [[], []];
  for (let i = 0; dos[0].length + dos[1].length < N * 2 && i < 20000; i += 1) {
    const lado = i % 2, k = Math.floor(i / 2), fila = Math.floor(k / C), afasta = Math.floor(fila / 3) * V;
    const t = { gx: 75 - Math.floor(C / 2) + (k % C), gy: lado === 0 ? 74 - fila - afasta : 80 + fila + afasta };
    if (!tileAndavel(b, t, 'livre', dados)) continue;
    const id = `u${n}`; n += 1; porId[id] = { ...base, id, tipo: T[(k + fila) % T.length], lado, ...t, direcao: lado === 0 ? 4 : 0, fsm: 'ocioso', fsmData: {}, ...(H > 0 ? { hp: H } : {}) }; ordem.push(id); dos[lado].push(id);
  }
  const { descoberto: _d, ...resto } = b; let e = { ...resto, proximoId: n, unidades: { porId, ordem } }; const linha = [];
  for (let i = 1; i <= 1500; i += 1) {
    e = step(e, i === 2 ? [{ type: 'AttackUnit', unidades: dos[0], alvo: dos[1][0], lado: 0 }, { type: 'AttackUnit', unidades: dos[1], alvo: dos[0][0], lado: 1 }] : [], dados);
    if (i % 100 === 0) { const v = e.unidades.ordem.map((id) => e.unidades.porId[id]); const br = v.filter((u) => BRIGA.includes(u.fsm)).length; linha.push(`${v.length}/${Math.round((100 * br) / Math.max(1, v.length - 12))}%`); }
  }
  console.log(cfg, linha.join(' '));
}
await s.close();
