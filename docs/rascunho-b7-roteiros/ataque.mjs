import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
for (const raiz of ['D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja', 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1']) {
  const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
  const m = (p) => server.ssrLoadModule(p); const { criarEscaramuca } = await m('/src/sim/cenario.ts'); const { step } = await m('/src/sim/tick.ts'); const { gameData } = await m('/src/sim/data/index.ts');
  let s = criarEscaramuca(gameData.economia.estadoInicial.semente); const paz = s.pazAteTick; console.log(raiz.slice(-6), 'paz', paz, 'eu', s.unidades.ordem.filter((i) => s.unidades.porId[i].lado === 0 && /militia|bow|axe/.test(s.unidades.porId[i].tipo)).map((i) => `${s.unidades.porId[i].gx},${s.unidades.porId[i].gy}`).join(' '));
  const membros = new Set(Object.values(s.ia).flatMap((ia) => ia.posicoes.flatMap((p) => p.membros))); const at = s.unidades.ordem.filter((i) => s.unidades.porId[i].lado === 1 && s.unidades.porId[i].tipo === 'militia' && !membros.has(i));
  while (s.tick < paz - 1) s = step(s, [], gameData); let golpes = 0; let batidas = 0;
  for (let t = 0; t < 3000; t++) { s = step(s, [], gameData); for (const e of s.events) { if (e.type === 'unit-killed') console.log(s.tick - paz, 'morreu', e.lado, e.tipo, 'por', e.por); if (e.type === 'building-attacked') { if (!batidas++) console.log(s.tick - paz, JSON.stringify(e)); } if (e.type === 'unit-struck') golpes++; }
    if (t % 200 === 0) console.log(t, at.map((i) => { const u = s.unidades.porId[i]; return u ? `${u.fsm}@${u.gx},${u.gy}` : 'x'; }).join(' '), JSON.stringify(s.grupos?.ataques?.map((a) => ({ ...a, paradas: a.paradas.length })))); }
  console.log('golpes', golpes, 'batidas', batidas); await server.close();
}
