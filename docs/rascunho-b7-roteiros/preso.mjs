import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const raiz = 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { rawGameData } = await server.ssrLoadModule('/src/sim/data/index.ts');
  const { criarFase, dadosDaFase } = await server.ssrLoadModule('/src/sim/fase.ts');
  const { step } = await server.ssrLoadModule('/src/sim/tick.ts');
  const { ordensDaVila, lembrancaNova } = await server.ssrLoadModule('/tests/helpers/jogador-da-vila.ts');
  const id = 'fase-01-pianco'; const dados = dadosDaFase(id, rawGameData); let s = criarFase(id, dados); const l = lembrancaNova();
  const plano = JSON.parse(readFileSync(`${raiz}/tests/helpers/planos-da-campanha.json`, 'utf8'))[id].vencer; let antes = '';
  while (s.tick < 3000) {
    const cmds = ordensDaVila(s, dados, plano, l);
    for (const c of cmds) if (/Place/.test(c.type)) console.log(s.tick, JSON.stringify(c).slice(0, 220));
    s = step(s, cmds, dados);
    const u = s.unidades.porId.u38; const agora = `${u.gx},${u.gy} ${u.fsm} ${u.fsmData.tarefa ?? ''} falta ${u.fsmData.caminho?.length ?? 0}`;
    if (agora !== antes && (u.gx < 34 || u.fsm !== antes.split(' ')[1])) console.log(s.tick, agora);
    antes = agora;
  }
  const u = s.unidades.porId.u38; console.log(JSON.stringify(u));
  for (const i of s.unidades.ordem) { const v = s.unidades.porId[i]; if (Math.abs(v.gx - 24) < 3 && Math.abs(v.gy - 18) < 3) console.log(i, v.tipo, v.lado, v.gx, v.gy, v.fsm, JSON.stringify(v.fsmData).slice(0, 200)); }
} finally { await server.close(); }
