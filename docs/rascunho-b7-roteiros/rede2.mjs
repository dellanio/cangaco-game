import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { criarPartidaEmRede } = await m('/src/sim/cenario.ts'); const { dadosDoMapa } = await m('/server/src/juiz-nucleo.ts'); const { step } = await m('/src/sim/tick.ts');
for (const tipo of ['ia-facil', 'ia-normal', 'ia-dificil']) { const d = dadosDoMapa('triangulo'); let s = criarPartidaEmRede('triangulo', 1, ['humano', 'humano', tipo].map((t, i) => ({ lado: i, tipo: t, nome: 'x' })), d); let q = null; const t0 = Date.now(); for (let t = 0; t < 10000 && q === null; t++) { s = step(s, [], d); if (s.grupos?.ataques?.length) q = s.tick; } console.log(tipo, 'ataque no passo', q, s.tick, 'ms', Date.now() - t0, s.unidades.ordem.filter((i) => s.unidades.porId[i].lado === 2 && /mil|bow/.test(s.unidades.porId[i].tipo)).length); }
await server.close();
