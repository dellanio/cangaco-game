import { pathToFileURL } from 'node:url'; import path from 'node:path';
const raiz = process.cwd(); const m = await import(pathToFileURL(path.join(raiz, 'tools/sertao/cenas-da-medida.mjs')).href);
const [casos, seg, vel] = [process.argv[2].split(','), Number(process.argv[3] ?? 60), Number(process.argv[4] ?? 1)];
const passos = m.passosDaCorrida(seg, 9, vel); console.log('passos', passos);
for (const c of casos) { const t = Date.now(); try { const r = (await m.montarCenas(raiz, [c], passos))[c];
  const f = r.contas.map((x) => x.briga / Math.max(1, x.tropa)); console.log(c, 'comeco', r.comeco, 'gente', r.contas[0].gente, '->', r.contas.at(-1).gente, 'briga min', Math.min(...f).toFixed(2), 'max', Math.max(...f).toFixed(2), `${Date.now() - t} ms`);
} catch (e) { console.log(c, e.message, `${Date.now() - t} ms`); } }
