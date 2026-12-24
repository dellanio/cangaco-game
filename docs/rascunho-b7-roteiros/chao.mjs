import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { campoVazio, campoAberto } = await m('/tests/helpers/campo-de-batalha.ts');
const s = campoVazio(); for (const [w, h] of [[30, 12], [24, 16], [22, 22], [18, 28], [20, 30], [24, 30], [30, 30], [34, 34]]) { try { console.log(w, h, campoAberto(s, w, h)); } catch (e) { console.log(w, h, e.message); } }
await server.close();
