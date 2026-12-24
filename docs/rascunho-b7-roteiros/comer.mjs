import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const raizes = ['D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja', 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1'];
const mundos = [];
for (const raiz of raizes) {
  const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
  const m = (p) => server.ssrLoadModule(p);
  const { createInitialState } = await m('/src/sim/state.ts'); const { step } = await m('/src/sim/tick.ts'); const { gameData } = await m('/src/sim/data/index.ts'); const { comandosDaVilaNoTick, vilaDaCalibracao } = await m('/tests/helpers/cal-vila.ts'); const { classeDaUnidade } = await m('/src/sim/condicao.ts');
  const s = createInitialState(gameData.economia.estadoInicial.semente); mundos.push({ server, s, vila: vilaDaCalibracao(s), step, cmd: comandosDaVilaNoTick, ref: 0, mil: (t) => classeDaUnidade(t, gameData) === 'militar' });
}
let achou = false; const cont = {};
for (let i = 0; i < 20000; i++) {
  for (const w of mundos) { const a = w.s; w.s = w.step(a, w.cmd(a, w.vila, i)); for (const id of a.unidades.ordem) if (a.unidades.porId[id]?.fsm === 'indo_comer' && w.s.unidades.porId[id]?.fsm === 'comendo') w.ref++; for (const e of w.s.events) if (/killed|starved|demolished/.test(e.type)) console.log(mundos.indexOf(w), w.s.tick, JSON.stringify(e).slice(0, 150)); }
  if (!achou) { const [x, y] = mundos.map((w) => w.s); const dif = x.unidades.ordem.filter((id) => JSON.stringify(x.unidades.porId[id]) !== JSON.stringify(y.unidades.porId[id])); const civ = dif.filter((id) => !mundos[0].mil(x.unidades.porId[id].tipo)); if (dif.length && !cont.d) { cont.d = 1; console.log('1a diferenca', x.tick, dif.map((id) => x.unidades.porId[id].tipo + x.unidades.porId[id].lado).join()); }
    if (civ.length || x.rng.state !== y.rng.state) { achou = true; console.log('civil/rng', x.tick, JSON.stringify(x.rng), JSON.stringify(y.rng), civ.slice(0, 3).map((id) => JSON.stringify([x.unidades.porId[id], y.unidades.porId[id]])).join('\n')); } }
}
console.log(mundos.map((w) => [w.ref, w.s.unidades.ordem.length])); for (const w of mundos) await w.server.close();
