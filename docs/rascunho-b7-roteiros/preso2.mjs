import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const raiz = 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { rawGameData } = await server.ssrLoadModule('/src/sim/data/index.ts');
  const { dadosDaFase } = await server.ssrLoadModule('/src/sim/fase.ts');
  const { step } = await server.ssrLoadModule('/src/sim/tick.ts');
  const { tileAndavel, buscarCaminho } = await server.ssrLoadModule('/src/sim/pathfinding.ts');
  const pf = await server.ssrLoadModule('/src/sim/pathfinding.ts'); const passo = pf.passoAndavel;
  const dados = dadosDaFase('fase-01-pianco', rawGameData); let s = JSON.parse(readFileSync(`${raiz}/../t3000-fase-01-pianco.json`, 'utf8'));
  for (const [x, y] of [[24, 18], [25, 18], [24, 19], [25, 19], [23, 19], [23, 18]]) console.log(x, y, 'andavel', tileAndavel(s, { gx: x, gy: y }, 'livre', dados), 'passo de 24,18', passo?.(s, { gx: 24, gy: 18 }, { gx: x, gy: y }, 'livre', dados));
  console.log('A*', JSON.stringify(buscarCaminho(s, { gx: 24, gy: 18 }, [{ gx: 24, gy: 19 }], 'livre', dados)));
  for (let i = 0; i < 6; i++) { s = step(s, [], dados); console.log(s.tick, ...['u36', 'u37', 'u38'].map((k) => { const u = s.unidades.porId[k]; return `${k} ${u.gx},${u.gy} ${u.fsm} ${JSON.stringify(u.fsmData)}`; })); }
  for (const i of s.unidades.ordem) { const v = s.unidades.porId[i]; if (Math.abs(v.gx - 24) < 4 && Math.abs(v.gy - 18) < 4) console.log(i, v.tipo, v.lado, v.gx, v.gy, v.fsm, JSON.stringify(v.fsmData).slice(0, 160)); }
} finally { await server.close(); }
