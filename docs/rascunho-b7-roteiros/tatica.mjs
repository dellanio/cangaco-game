// sonda: so a tatica da saida. uso: node tatica.mjs <fase-id> <teto> <extra> ; extra = militia a mais ao lado da tropa
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const raiz = 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const F = await server.ssrLoadModule('/src/sim/fase.ts');
  const { step } = await server.ssrLoadModule('/src/sim/tick.ts');
  const V = await server.ssrLoadModule('/tests/helpers/jogador-da-vila.ts');
  const { militares } = await server.ssrLoadModule('/tests/helpers/jogador-da-campanha.ts');
  const { condicaoCheiaDoTipo } = await server.ssrLoadModule('/src/sim/condicao.ts');
  const [id, teto, extra = '0'] = process.argv.slice(2);
  const { rawGameData } = await server.ssrLoadModule('/src/sim/data/index.ts'); const remendo = JSON.parse(process.env.FASE || '{}'); const junta = (a, b) => { if (b === null || typeof b !== 'object' || Array.isArray(b)) return b; const o = { ...a }; for (const k of Object.keys(b)) o[k] = junta(a?.[k], b[k]); return o; };
  const raw = JSON.parse(JSON.stringify(rawGameData)); const fr = raw.fases.find((f) => f.id === id); fr.lados = fr.lados.map((x) => junta(x, remendo[x.lado] ?? {})); const corte = JSON.parse(process.env.CORTE ?? '{}'); for (const l of fr.lados) for (const u of l.unidades) if (corte[l.lado]?.[u.tipo] !== undefined) u.quantidade = corte[l.lado][u.tipo];
  const dados = F.dadosDaFase(id, raw); let s = process.env.DE ? JSON.parse(readFileSync(process.env.DE, 'utf8')) : F.criarFase(id, dados); const fimT = s.tick;
  const m0 = militares(s, dados, 0)[0]; const ocup = new Set(s.unidades.ordem.map((i) => `${s.unidades.porId[i].gx},${s.unidades.porId[i].gy}`));
  const porId = { ...s.unidades.porId }; const ordem = [...s.unidades.ordem]; let n = s.proximoId;
  for (const t of F.tilesParaNascer(s, m0.gx, m0.gy, Number(extra), ocup, dados)) { const k = `u${n++}`; porId[k] = { id: k, lado: 0, tipo: 'militia', gx: t.gx, gy: t.gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo('militia', dados) }; ordem.push(k); }
  s = { ...s, proximoId: n, unidades: { porId, ordem } };
  const plano = JSON.parse(process.env.PLANO ?? '{}'); const l = V.lembrancaNova(); const t0 = Date.now(); const rec = {}; let ini = militares(s, dados).length; const meu0 = militares(s, dados, 0).length;
  for (let i = 0; i < Number(teto) && s.partida === undefined; i++) {
    const cmds = V.ordensDaSaida(s, dados, l, plano);
    if (process.env.VERBO) for (const c of cmds) console.log(s.tick, c.type, c.unidades.length, c.alvo ?? c.predio ?? JSON.stringify(c.destino), `| meus ${militares(s, dados, 0).length} deles ${militares(s, dados).length}`);
    s = step(s, cmds, dados);
    for (const e of s.events) if (e.type === 'command-rejected') rec[`${e.command}:${e.motivo}`] = (rec[`${e.command}:${e.motivo}`] ?? 0) + 1;
    if (militares(s, dados, 0).length === 0) break;
  }
  if (process.env.SOBRA) for (const i of s.predios.ordem) { const q = s.predios.porId[i]; if (q.lado === 1) console.log(JSON.stringify({ ...q, estoque: undefined })); }
  if (process.env.SOBRA) for (const u of militares(s, dados, 0).slice(0, 12)) console.log(JSON.stringify(u));
  console.log(id, `+${extra}`, s.partida?.fim ?? 'em-curso', s.tick, `meus ${meu0}->${militares(s, dados, 0).length} deles ${ini}->${militares(s, dados).length}`, JSON.stringify(rec), `${Date.now() - t0} ms`);
} finally { await server.close(); }
