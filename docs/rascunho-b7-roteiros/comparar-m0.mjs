import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
import { readFileSync } from 'node:fs';
const [antes, depois] = ['D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja', 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1'];
const g = JSON.parse(readFileSync(`${antes}/tests/fixtures/gravacao-solo-referencia.json`, 'utf8'));
const rodar = async (raiz) => {
  const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
  const { carregar } = await server.ssrLoadModule('/src/sim/save.ts'); const { step } = await server.ssrLoadModule('/src/sim/tick.ts'); const { gameData } = await server.ssrLoadModule('/src/sim/data/index.ts');
  const { classeDaUnidade } = await server.ssrLoadModule('/src/sim/condicao.ts');
  let s = carregar(g.inicial); const por = new Map(g.entradas.map((e) => [e.tick, e.comandos])); const fotos = [];
  while (s.tick < 3000) { s = step(s, por.get(s.tick + 1) ?? [], gameData); if (s.tick % 100 === 0) fotos.push(s); }
  await server.close(); return { fotos, militar: (t) => classeDaUnidade(t, gameData) === 'militar' };
};
const militares = g.entradas.flatMap((e) => e.comandos.filter((c) => /Unit|Attack|Storm|Group/.test(c.type)).map((c) => `${e.tick}:${c.type}(${c.unidades?.length ?? ''})`));
console.log('ordens a tropa:', militares.join(' '));
const a = await rodar(antes); const b = await rodar(depois);
a.fotos.forEach((x, i) => { const y = b.fotos[i]; const { grupos, ...resto } = y; const campos = Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(resto[k]));
  const us = x.unidades.ordem.filter((id) => JSON.stringify(x.unidades.porId[id]) !== JSON.stringify(y.unidades.porId[id]));
  const tipos = [...new Set(us.map((id) => x.unidades.porId[id].tipo))]; if (campos.length) console.log(x.tick, 'campos', campos.join(), '| unidades', us.length, tipos.join(), '| civis diferentes', us.filter((id) => !a.militar(x.unidades.porId[id].tipo)).length); });
