// sonda: por que o quartel nao forma? uso: node quartel.mjs <estado.json> <fase>
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const raiz = process.env.RAIZ ?? 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { rawGameData } = await server.ssrLoadModule('/src/sim/data/index.ts');
  const { dadosDaFase } = await server.ssrLoadModule('/src/sim/fase.ts');
  const { motivoDaRecusaDeSoldado } = await server.ssrLoadModule('/src/sim/quartel.ts');
  const { tilesDaPorta } = await server.ssrLoadModule('/src/sim/estradas.ts');
  const { buscarCaminho } = await server.ssrLoadModule('/src/sim/pathfinding.ts');
  const s = JSON.parse(readFileSync(process.argv[2], 'utf8')); const dados = dadosDaFase(process.argv[3], rawGameData);
  const meus = s.predios.ordem.map((i) => s.predios.porId[i]).filter((p) => p.lado === 0);
  const arm = meus.find((p) => p.tipo === 'storehouse');
  for (const p of meus) {
    const c = p.tipo === 'storehouse' ? null : buscarCaminho(s, tilesDaPorta(arm, dados)[0], tilesDaPorta(p, dados), 'estrada', dados);
    console.log(p.tipo, `${p.gx},${p.gy}`, p.estado, JSON.stringify(p.estoque ?? {}), 'recrutas', p.recrutas ?? 0, 'por estrada', c?.tiles.length ?? 'NAO', p.producao?.escolha ? JSON.stringify(p.producao.escolha) : '');
    if (p.tipo === 'barracks') console.log('   motivo militia:', motivoDaRecusaDeSoldado(s, p.id, 'militia', dados));
  }
  const t = s.jobs.tarefas; const conta = {};
  for (const id of t.ordem ?? Object.keys(t.porId)) { const j = t.porId[id]; const k = `${j.tipo} ${j.estado} ${j.mercadoria ?? ''} ${s.predios.porId[j.origem]?.tipo ?? j.origem}>${s.predios.porId[j.destino]?.tipo ?? j.destino}`; conta[k] = (conta[k] ?? 0) + 1; }
  console.log(conta);
  for (const id of s.unidades.ordem) { const u = s.unidades.porId[id]; if (u.lado === 0) console.log(id, u.tipo, `${u.gx},${u.gy}`, u.fsm, 'hp', u.hp, 'fome', u.fome ?? u.energia ?? u.condicao ?? '', u.fsmData?.carga ?? ''); }
} finally { await server.close(); }
