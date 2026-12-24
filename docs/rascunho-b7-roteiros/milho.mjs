import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { criarRecorte } = await m('/src/three/sertao/recorte.ts'); const { gameData: d } = await m('/src/sim/data/index.ts'); const r = await m('/src/sim/recursos.ts');const cl = await m('/src/sim/clima.ts');
let s = criarRecorte(1);
for (const [k, v] of Object.entries(s.recursos)) if (v.tipo === 'corn') console.log(k, JSON.stringify(v), 'maduro', r.tileMaduro?.(s, k, d), cl.ticksParaAmadurecer('corn', 1650, v.semeadoEm, d));
await server.close();
