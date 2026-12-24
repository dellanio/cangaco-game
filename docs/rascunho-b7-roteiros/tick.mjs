import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { criarRecorte } = await m('/src/three/sertao/recorte.ts'); const { gameData: d } = await m('/src/sim/data/index.ts'); const { step } = await m('/src/sim/tick.ts');
let s = criarRecorte(1);
for (let i = 1; i <= 1600; i++) {
  s = step(s, [], d);
  if (i % 100 !== 0) continue;
  const p = s.predios.ordem.map((id) => s.predios.porId[id]);
  console.log(s.tick, p.map((q) => q.estado === 'completo' ? `${q.tipo.slice(0,6)}:${q.producao?.restante ?? q.producao?.fase ?? JSON.stringify(q.producao ?? null)?.slice(0,60)}` : `${q.tipo}:obra${q.obra?.nivelamento}/${JSON.stringify(q.obra?.faltam)}/${q.hp}`).join(' | '));
  console.log('   ', s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === 0 && !['militia', 'bowman', 'knight'].includes(u.tipo)).map((u) => `${u.tipo.slice(0, 5)}:${u.fsm}${u.fsmData.carga ? '+' + u.fsmData.carga : ''}@${u.gx},${u.gy}`).join(' '));
}
await server.close();
