// sonda: o jogador que monta vila, sem tela. uso: node vilas.mjs <fase-id> <teto> [cada]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = process.env.RAIZ ?? 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { criarFase, dadosDaFase } = await server.ssrLoadModule('/src/sim/fase.ts');
  const { step } = await server.ssrLoadModule('/src/sim/tick.ts');
  const { ordensDaVila, lembrancaNova } = await server.ssrLoadModule('/tests/helpers/jogador-da-vila.ts');
  const { militares } = await server.ssrLoadModule('/tests/helpers/jogador-da-campanha.ts');
  const { motivoDaDerrota } = await server.ssrLoadModule('/src/sim/systems/fase.ts');
  const [id, teto, cada = '1000'] = process.argv.slice(2);
  const planos = JSON.parse(readFileSync(`${raiz}/tests/helpers/planos-da-campanha.json`, 'utf8'));
  const { rawGameData } = await server.ssrLoadModule('/src/sim/data/index.ts');
  // FASE: remendo por lado, so nesta sonda. ex.: {"1":{"ia":{"reforco":{"segundos":180}}},"0":{"estoque":{"gold":26}}}
  const remendo = JSON.parse(process.env.FASE ?? '{}'); const junta = (a, b) => { if (b === null || typeof b !== 'object' || Array.isArray(b)) return b; const o = { ...a }; for (const k of Object.keys(b)) o[k] = junta(a?.[k], b[k]); return o; };
  const raw = JSON.parse(JSON.stringify(rawGameData)); const fr = raw.fases.find((f) => f.id === id); fr.lados = fr.lados.map((x) => junta(x, remendo[x.lado] ?? {}));
  const corte = JSON.parse(process.env.CORTE ?? '{}'); for (const l of fr.lados) for (const u of l.unidades) if (corte[l.lado]?.[u.tipo] !== undefined) u.quantidade = corte[l.lado][u.tipo];
  const dados = dadosDaFase(id, raw); let s = criarFase(id, dados); { const a = s.predios.ordem.map((i) => s.predios.porId[i]).find((q) => q.lado === 0 && q.tipo === 'storehouse'); const mais = JSON.parse(process.env.MAIS ?? '{}'); if (a) { const g = a.estoque.entrada.gold !== undefined ? 'entrada' : 'saida'; const e = { ...a.estoque[g] }; for (const [m, q] of Object.entries(mais)) e[m] = (e[m] ?? 0) + q; s = { ...s, predios: { ...s.predios, porId: { ...s.predios.porId, [a.id]: { ...a, estoque: { ...a.estoque, [g]: e } } } } }; } } const l = lembrancaNova(); const recusas = {}; const t0 = Date.now(); let saiuEm = null; const plano = { ...(planos[id].vencer ?? planos[id]), ...JSON.parse(process.env.PLANO ?? '{}') };
  for (let i = 0; i < Number(teto) && s.partida === undefined; i++) {
    const cmds = ordensDaVila(s, dados, plano, l);
    if (process.env.VERBO) for (const c of cmds) if (!/Attack|Move/.test(c.type)) console.log(s.tick, JSON.stringify(c).slice(0, 170));
    s = step(s, cmds, dados);
    if (l.saiu && saiuEm === null) { saiuEm = s.tick; writeFileSync(`${raiz}/../saida-${id}.json`, JSON.stringify(s)); if (process.env.SO_ATE_SAIR) break; }
    for (const e of s.events) if (e.type === 'command-rejected') { const k = `${e.command}:${e.motivo}`; recusas[k] = (recusas[k] ?? 0) + 1; }
    if (process.env.GUARDA && s.tick === Number(process.env.GUARDA)) { writeFileSync(`${raiz}/../t${s.tick}-${id}.json`, JSON.stringify(s)); break; }
    if (s.tick % Number(cada) === 0) {
      const meus = s.predios.ordem.map((p) => s.predios.porId[p]).filter((p) => p.lado === 0);
      const est = {}; for (const p of meus) if (p.estado === 'completo') for (const g of ['entrada', 'saida']) for (const [m, q] of Object.entries(p.estoque[g])) est[m] = (est[m] ?? 0) + q;
      const gente = {}; for (const u of s.unidades.ordem) { const x = s.unidades.porId[u]; if (x.lado === 0) gente[x.tipo] = (gente[x.tipo] ?? 0) + 1; }
      console.log(`t${s.tick} meus ${militares(s, dados, 0).length} deles ${militares(s, dados).length} |`, meus.map((p) => p.tipo + (p.estado === 'completo' ? '' : '*')).join(' '), '|', JSON.stringify(gente), JSON.stringify(est));
    }
  }
  console.log(id, s.partida?.fim ?? 'em-curso', s.tick, `saiu ${saiuEm}`, `meus ${militares(s, dados, 0).length} deles ${militares(s, dados).length}`, motivoDaDerrota(s, dados)?.tipo ?? '', JSON.stringify(recusas), `${Date.now() - t0} ms`);
} finally { await server.close(); }
