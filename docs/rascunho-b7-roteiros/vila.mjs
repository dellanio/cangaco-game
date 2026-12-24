import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const raiz = process.argv[2];
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { createInitialState } = await m('/src/sim/state.ts'); const { step } = await m('/src/sim/tick.ts'); const { gameData } = await m('/src/sim/data/index.ts');
const { comandosDaVilaNoTick, vilaDaCalibracao } = await m('/tests/helpers/cal-vila.ts');
for (let r = 0; r < 3; r++) { let s = createInitialState(gameData.economia.estadoInicial.semente); const v = vilaDaCalibracao(s); const t0 = performance.now(); for (let i = 0; i < 6000; i++) s = step(s, comandosDaVilaNoTick(s, v, i)); console.log(raiz.slice(-14), r, ((performance.now() - t0) / 6000).toFixed(4), 'ms/passo', Object.keys(s.unidades.porId).length); }
await server.close();
