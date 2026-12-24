import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';
const s = await createServer({ root: process.cwd(), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { lerGlb } = await s.ssrLoadModule('/src/three/sertao/materia/glb.ts');
for (const g of ['predios', 'plantas', 'mercadorias', 'gente']) {
  const tipos = {}; let v = [0, 0, 0], n = 0; let part = 0;
  for (const f of readdirSync(`public/sertao-novo/${g}`).filter((x) => x.endsWith('.glb'))) {
    const b = readFileSync(`public/sertao-novo/${g}/${f}`); const m = lerGlb(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), f); n += 1;
    part = Math.max(part, ...Object.keys(m.partes).map(Number), 0);
    m.niveis.forEach((geo, i) => { v[i] += geo.attributes.position.count; const k = Object.entries(geo.attributes).map(([a, x]) => `${a}:${x.array.constructor.name}x${x.itemSize}${x.normalized ? 'n' : ''}`).join(' ') + ' idx:' + geo.index.array.constructor.name; tipos[k] = (tipos[k] ?? 0) + 1; });
  }
  console.log(g, n, 'vertices por nivel', v, 'parte max', part); console.log(tipos);
}
await s.close();
