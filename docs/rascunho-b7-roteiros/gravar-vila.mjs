import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = 'D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja';
const g = JSON.parse(readFileSync(`${raiz}/tests/fixtures/gravacao-solo-referencia.json`, 'utf8'));
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { carregar } = await m('/src/sim/save.ts'); const { step } = await m('/src/sim/tick.ts'); const { gameData } = await m('/src/sim/data/index.ts');
const { classeDaUnidade } = await m('/src/sim/condicao.ts'); const { hashDoEstado } = await m('/src/sim/hash-do-estado.ts');
const soAVila = (s) => { const ordem = s.unidades.ordem.filter((id) => classeDaUnidade(s.unidades.porId[id].tipo, gameData) !== 'militar');
  return { ...s, unidades: { ordem, porId: Object.fromEntries(ordem.map((id) => [id, s.unidades.porId[id]])) }, descoberto: undefined, ladosHumanos: undefined, donoDoTile: undefined, grupos: undefined }; };
let s = carregar(g.inicial); const por = new Map(g.entradas.map((e) => [e.tick, e.comandos])); const linhas = [];
while (s.tick < 3000) { s = step(s, por.get(s.tick + 1) ?? [], gameData); if (s.tick % 100 === 0) linhas.push(`${s.tick} ${hashDoEstado(soAVila(s))}`); }
await server.close(); writeFileSync('b1/tests/fixtures/gravacao-solo-referencia.hashes-da-vila.json', `${JSON.stringify(linhas, null, 2)}\n`); console.log(linhas.length, linhas[29]);
