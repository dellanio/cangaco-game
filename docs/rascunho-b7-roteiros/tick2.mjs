import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { criarRecorte } = await m('/src/three/sertao/recorte.ts'); const { gameData: d } = await m('/src/sim/data/index.ts'); const { step } = await m('/src/sim/tick.ts');
let s = criarRecorte(1); const n = {}; const parado = {}; const maior = {};
for (let i = 1; i <= 4000; i++) {
  s = step(s, [], d);
  for (const e of s.events) if (/produ|cycle|deliver|harvest|colh/i.test(e.type)) { const k = `${e.type}:${e.predio ? s.predios.porId[e.predio]?.tipo : ''}:${i > 1500 ? 'depois' : 'antes'}`; n[k] = (n[k] ?? 0) + 1; }
  for (const id of s.unidades.ordem) { const u = s.unidades.porId[id]; if (u.lado !== 0) continue; if (u.fsm === 'esperando_insumo') parado[id] = (parado[id] ?? 0) + 1; else parado[id] = 0; const k = `${u.tipo}${id}`; if (parado[id] > (maior[k]?.[0] ?? 0)) maior[k] = [parado[id], i]; }
  if (i % 250 === 0) console.log(s.tick, s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === 0 && !['militia', 'bowman', 'knight'].includes(u.tipo)).map((u) => `${u.tipo.slice(0, 5)}:${u.fsm}${u.fsmData.carga ? '+' + u.fsmData.carga : ''}`).join(' '), JSON.stringify(s.predios.ordem.map((id) => s.predios.porId[id]).map((p) => [p.tipo.slice(0, 4), p.estoque?.entrada, p.tipo === 'storehouse' ? 0 : p.estoque?.saida])));
}
console.log(JSON.stringify(n), JSON.stringify(maior));
await server.close();
