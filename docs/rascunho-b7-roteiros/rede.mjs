import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { criarPartidaEmRede, MAPAS_DE_REDE } = await m('/src/sim/cenario.ts'); const { dadosDoMapa } = await m('/server/src/juiz-nucleo.ts'); const { step } = await m('/src/sim/tick.ts');
for (const [mapa, lados] of [['padrao', ['humano', 'humano']], ['triangulo', ['humano', 'humano', 'ia-facil']], ['quatro-cantos', ['humano', 'humano', 'ia-facil', 'ia-dificil']]]) {
  try { const d = dadosDoMapa(mapa); let s = criarPartidaEmRede(mapa, 1, lados.map((tipo, i) => ({ lado: i, tipo, nome: 'x' })), d);
  const r = {}; for (const id of s.unidades.ordem) { const u = s.unidades.porId[id]; if (/militia|bow|axe|scout|knight|lance|pike|sword/.test(u.tipo)) { const k = u.lado + ' ' + u.tipo; (r[k] ??= []).push(`${u.gx},${u.gy}`); } }
  console.log(mapa, 'paz', s.pazAteTick, Object.entries(r).map(([k, v]) => `${k} ${v.length}x ${v[0]}..${v.at(-1)}`).join(' | '), s.ladosHumanos, 'mapa', d.mapa.largura);
  let q = null; for (let t = 0; t < 3000 && q === null; t++) { s = step(s, [], d); if (s.grupos?.ataques?.length) q = s.tick; } console.log('ataque da IA no passo', q); } catch (e) { console.log(mapa, e.message.slice(0, 300)); }
}
await server.close();
