import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
for (const raiz of ['D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja', 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1']) {
  const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
  const { gravarCombate } = await server.ssrLoadModule('/tests/helpers/roteiro-de-combate.ts'); const { carregar } = await server.ssrLoadModule('/src/sim/save.ts'); const { step } = await server.ssrLoadModule('/src/sim/tick.ts'); const { gameData } = await server.ssrLoadModule('/src/sim/data/index.ts');
  const r = gravarCombate(); const por = new Map(r.gravacao.entradas.map((e) => [e.tick, e.comandos])); let s = carregar(r.gravacao.inicial); const c = {};
  while (s.tick < 12000) { s = step(s, por.get(s.tick + 1) ?? [], gameData); for (const e of s.events) if (e.type === 'command-rejected') { const k = `${e.command.type ?? e.command}:${e.motivo}`; c[k] = (c[k] ?? 0) + 1; } }
  console.log(raiz.slice(-14), JSON.stringify(c), JSON.stringify(r.eventos), JSON.stringify(r.sobreviventes)); await server.close();
}
