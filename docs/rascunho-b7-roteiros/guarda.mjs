// sonda: variantes da defesa a partir de um estado. uso: DE=estado node guarda.mjs <fase> <passos>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const raiz = 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const F = await server.ssrLoadModule('/src/sim/fase.ts'); const { step } = await server.ssrLoadModule('/src/sim/tick.ts');
  const V = await server.ssrLoadModule('/tests/helpers/jogador-da-vila.ts'); const { militares } = await server.ssrLoadModule('/tests/helpers/jogador-da-campanha.ts');
  const [id, passos] = process.argv.slice(2); const dados = F.dadosDaFase(id); const s0 = JSON.parse(readFileSync(process.env.DE, 'utf8')); const cheb = (a, b) => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy));
  const variantes = {
    atual: (s, l) => V.ordensDaGuarda(s, dados, { gx: 17, gy: 66 }, l),
    nada: () => [],
    todosNoMesmo: (s, l) => { if (s.tick % 20) return []; const t = militares(s, dados, 0); const p = s.predios.ordem.map((i) => s.predios.porId[i]).filter((x) => x.lado === 0); const e = militares(s, dados).filter((x) => p.some((q) => cheb(q, x) <= 13) || t.some((u) => cheb(u, x) <= 4)); if (e.length === 0) return V.ordensDaGuarda(s, dados, { gx: 17, gy: 66 }, l); const m = { gx: t.reduce((a, u) => a + u.gx, 0) / t.length, gy: t.reduce((a, u) => a + u.gy, 0) / t.length }; const alvo = e.reduce((a, x) => (cheb(x, m) < cheb(a, m) ? x : a)); const o = t.filter((u) => u.fsm === 'ocioso'); return o.length ? [{ type: 'AttackUnit', unidades: o.map((u) => u.id), alvo: alvo.id }] : []; },
    esperaEncostar: (s, l) => { if (s.tick % 20) return []; const t = militares(s, dados, 0); const e = militares(s, dados).filter((x) => t.some((u) => cheb(u, x) <= 5)); const o = t.filter((u) => u.fsm === 'ocioso'); if (e.length === 0) return V.ordensDaGuarda(s, dados, { gx: 17, gy: 66 }, l); const c = new Map(); for (const u of o) { const x = e.reduce((a, y) => (cheb(y, u) < cheb(a, u) ? y : a)); c.set(x.id, [...(c.get(x.id) ?? []), u.id]); } return [...c].map(([alvo, unidades]) => ({ type: 'AttackUnit', unidades, alvo })); },
  };
  for (const [nome, f] of Object.entries(variantes)) {
    let s = s0; const l = V.lembrancaNova(); const n0 = militares(s, dados, 0).length; const e0 = militares(s, dados).length;
    for (let i = 0; i < Number(passos); i++) s = step(s, f(s, l), dados);
    const t = militares(s, dados, 0); console.log(nome, `meus ${n0}->${t.length}`, `deles ${e0}->${militares(s, dados).length}`, 'perto', militares(s, dados).filter((x) => x.gx < 40).length, 'vida', t.reduce((a, u) => a + (u.hp ?? 3), 0), t.slice(0, 5).map((u) => `${u.tipo}@${u.gx},${u.gy}`).join(' '));
  }
} finally { await server.close(); }
