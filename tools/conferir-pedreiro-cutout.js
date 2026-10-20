'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const median = (xs) => { const a = [...xs].sort((a, b) => a - b); return (a[Math.floor((a.length - 1) / 2)] + a[Math.ceil((a.length - 1) / 2)]) / 2; };
function metric(image, r, limits) {
  const mask = new Uint8Array(r.w * r.h), points = [];
  let x0 = r.w, y0 = r.h, x1 = -1, y1 = -1, sx = 0, sy = 0;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    if (image.data[((r.y + y) * image.width + r.x + x) * 4 + 3] < limits.alpha) continue;
    mask[y * r.w + x] = 1; points.push([x, y]);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); sx += x; sy += y;
  }
  if (!points.length) throw new Error('Quadro vazio');
  const foot = points.filter((p) => p[1] >= y1 - 1);
  const visited = new Uint8Array(mask.length), components = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || visited[start]) continue;
    const queue = [start]; visited[start] = 1;
    for (let i = 0; i < queue.length; i++) {
      const a = queue[i], ax = a % r.w, ay = Math.floor(a / r.w);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = ax + dx, y = ay + dy, n = y * r.w + x;
        if (x < 0 || x >= r.w || y < 0 || y >= r.h || !mask[n] || visited[n]) continue;
        visited[n] = 1; queue.push(n);
      }
    }
    components.push(queue.length);
  }
  components.sort((a, b) => b - a);
  return { width: x1 - x0 + 1, height: y1 - y0 + 1, bounds: [x0, y0, x1, y1],
    center: [sx / points.length, sy / points.length], foot: [foot.reduce((s, p) => s + p[0], 0) / foot.length, y1],
    components, area: points.length, mask };
}
function check(image, atlas, limits) {
  const groups = {};
  for (const [key, entry] of Object.entries(atlas.frames)) {
    const match = /^stonemason\/andar\/(s|se|l)\/(\d{4})$/.exec(key);
    if (!match) throw new Error('Chave de quadro desconhecida: ' + key);
    const r = entry.frame;
    if (r.x < 0 || r.y < 0 || r.x + r.w > image.width || r.y + r.h > image.height) throw new Error('Quadro fora do atlas');
    (groups[match[1]] ??= []).push({ key, number: Number(match[2]), ...metric(image, r, limits), size: [r.w, r.h] });
  }
  const errors = [], views = {};
  for (const view of ['s', 'se', 'l']) {
    const frames = (groups[view] ?? []).sort((a, b) => a.number - b.number);
    if (frames.length !== 16 || frames.some((f, i) => f.number !== i)) { errors.push({ view, reason: 'completude16' }); continue; }
    const mw = median(frames.map((f) => f.width)), mh = median(frames.map((f) => f.height));
    const mf = median(frames.map((f) => f.foot[1])), mc = [0, 1].map((j) => median(frames.map((f) => f.center[j])));
    const samples = [];
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i], next = frames[(i + 1) % frames.length], reasons = [];
      const dw = Math.abs(f.width - mw) / mw, dh = Math.abs(f.height - mh) / mh;
      if (dw >= limits.dimensionRelativeExclusive) reasons.push('largura');
      if (dh >= limits.dimensionRelativeExclusive) reasons.push('altura');
      if (Math.abs(f.foot[1] - mf) > limits.footMedianPx) reasons.push('pe-mediana');
      if (Math.hypot(...f.center.map((x, j) => x - mc[j])) > limits.centerMedianPx) reasons.push('centro-mediana');
      if (f.components.slice(1).some((n) => n >= limits.isolatedComponentArea)) reasons.push('mancha-componente-isolado');
      if (f.bounds[0] === 0 || f.bounds[1] === 0 || f.bounds[2] === f.size[0] - 1 || f.bounds[3] === f.size[1] - 1) reasons.push('recorte-borda');
      if (f.mask.length !== next.mask.length) throw new Error('Tamanhos variáveis');
      let xor = 0, union = 0;
      for (let p = 0; p < f.mask.length; p++) { xor += f.mask[p] !== next.mask[p] ? 1 : 0; union += f.mask[p] || next.mask[p] ? 1 : 0; }
      const silhouette = xor / union, centerJump = Math.hypot(...f.center.map((x, j) => x - next.center[j]));
      const footJump = Math.hypot(...f.foot.map((x, j) => x - next.foot[j]));
      if (silhouette > limits.neighborSilhouetteXor) reasons.push(i === 15 ? 'fechamento-silhueta' : 'salto-silhueta');
      if (centerJump > limits.neighborCenterPx) reasons.push(i === 15 ? 'fechamento-centro' : 'salto-centro');
      if (footJump > limits.neighborFootPx) reasons.push(i === 15 ? 'fechamento-pe' : 'salto-pe');
      const { mask: _mask, ...publicFrame } = f;
      samples.push({ ...publicFrame, widthDeviation: dw, heightDeviation: dh, silhouette, centerJump, footJump, reasons });
      if (reasons.length) errors.push({ view, frame: i, reasons });
    }
    views[view] = { medianWidth: mw, medianHeight: mh, medianFootY: mf, samples };
  }
  return { ok: errors.length === 0, errors, limits, views, centerDefinition: 'alpha>=128 geometric centroid; not physical center of mass' };
}
async function codec() { return import(pathToFileURL(path.resolve('skills/pianco-sprite-tools/scripts/png-rgba.mjs')).href); }
module.exports = { check, metric, readJson, codec };
if (require.main === module) {
  const [png, json, output, limitFile = 'tools/pedreiro-cutout-limites.json'] = process.argv.slice(2);
  (async () => {
    const { decodePng } = await codec();
    const report = check(decodePng(fs.readFileSync(png)), readJson(json), readJson(limitFile));
    fs.writeFileSync(output, JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ ok: report.ok, failures: report.errors.length, reasons: [...new Set(report.errors.flatMap((e) => e.reasons ?? e.reason))] }));
    process.exitCode = report.ok ? 0 : 1;
  })().catch((e) => { console.error(e); process.exitCode = 2; });
}
