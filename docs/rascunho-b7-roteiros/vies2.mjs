import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const [, , raiz, n, tipos, modos] = process.argv;
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { campoVazio, campoAberto, com, soldado } = await m('/tests/helpers/campo-de-batalha.ts');
const { step } = await m('/src/sim/tick.ts'); const { gameData } = await m('/src/sim/data/index.ts');
const base = campoVazio(); const canto = campoAberto(base, 34, 34); const N = Number(n);
const montar = (tipo, modo) => { const g = []; for (const lado of [0, 1]) for (let i = 0; i < 20; i++) { const f = Math.floor(i / 10); const a = 12 + (i % 10); const b = lado === 0 ? 11 - f : 23 + f;
  const [x, y, d] = modo.includes('leste') ? [b, a, lado === 0 ? 2 : 6] : [a, b, lado === 0 ? 4 : 0]; g.push(soldado(`${lado ? 'b' : 'a'}${String(i).padStart(3, '0')}`, tipo, lado, canto.gx + x, canto.gy + y, d)); }
  if (modo.includes('invertida')) g.reverse(); return com(base, ...(modo.includes('trocada') ? [...g.slice(20), ...g.slice(0, 20)] : g)); };
for (const tipo of tipos.split(',')) for (const modo of modos.split(',')) {
  let v0 = 0, v1 = 0, saldo = 0;
  for (let k = 0; k < N; k++) {
    let s = { ...montar(tipo, modo), rng: { seed: k, cursor: (k * 2654435761 + 12345) | 0 } }; s = step(s, [], gameData);
    const vivos = (l) => s.unidades.ordem.map((i) => s.unidades.porId[i]).filter((u) => u.lado === l);
    let a = vivos(0), b = vivos(1);
    for (let t = 0; t < 4000 && a.length && b.length; t++) {
      const cmds = []; if (t % 50 === 0) for (const [eu, eles, lado] of modo.includes('bPrimeiro') ? [[b, a, 1], [a, b, 0]] : [[a, b, 0], [b, a, 1]]) { const livres = t === 0 ? eu : eu.filter((u) => u.fsm === 'ocioso'); if (!livres.length) continue; const p = livres[0]; const alvo = [...eles].sort((q, r) => Math.hypot(q.gx - p.gx, q.gy - p.gy) - Math.hypot(r.gx - p.gx, r.gy - p.gy))[0]; cmds.push({ type: 'AttackUnit', unidades: livres.map((u) => u.id), alvo: alvo.id, lado }); }
      s = step(s, cmds, gameData); a = vivos(0); b = vivos(1);
    }
    if (a.length > b.length) v0++; else if (b.length > a.length) v1++; saldo += a.length - b.length;
  }
  console.log(raiz.slice(-5), tipo.padEnd(13), modo.padEnd(22), 'a:', v0, 'b:', v1, 'saldo', (saldo / N).toFixed(1));
}
await server.close();
