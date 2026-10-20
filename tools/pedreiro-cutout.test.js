'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { check, readJson, codec } = require('./conferir-pedreiro-cutout');
const limits = readJson('tools/pedreiro-cutout-limites.json');
function fixture() {
  const image = { width: 96 * 16, height: 112 * 3, data: new Uint8Array(96 * 16 * 112 * 3 * 4) }, frames = {};
  for (const [vi, view] of ['s', 'se', 'l'].entries()) for (let f = 0; f < 16; f++) {
    const r = { x: f * 96, y: vi * 112, w: 96, h: 112 };
    frames['stonemason/andar/' + view + '/' + String(f).padStart(4, '0')] = { frame: r };
    for (let y = 40; y < 100; y++) for (let x = 36; x < 60; x++) image.data[((r.y + y) * image.width + r.x + x) * 4 + 3] = 255;
  }
  return { image, atlas: { frames } };
}
function defect(fix, type) {
  const r = fix.atlas.frames['stonemason/andar/s/0002'].frame;
  if (type === 'height') {
    // Keep the same ground, extend 60 to66 visible pixels = +10%.
    for (let y = 34; y < 40; y++) for (let x = 36; x < 60; x++) fix.image.data[((r.y + y) * fix.image.width + r.x + x) * 4 + 3] = 255;
  } else {
    const q = fix.atlas.frames['stonemason/andar/s/0005'].frame;
    for (let y = 7; y < 10; y++) for (let x = 7; x < 10; x++) fix.image.data[((q.y + y) * fix.image.width + q.x + x) * 4 + 3] = 255;
  }
}
test('clean controlled cycle passes unchanged limits', () => {
  const f = fixture(); assert.equal(check(f.image, f.atlas, limits).ok, true);
  assert.equal(limits.dimensionRelativeExclusive, .03);
});
test('height+10% is explicitly rejected', () => {
  const f = fixture(); defect(f, 'height');
  assert.ok(check(f.image, f.atlas, limits).errors.some((e) => e.frame === 2 && e.reasons.includes('altura')));
});
test('isolated speck is explicitly rejected', () => {
  const f = fixture(); defect(f, 'speck');
  assert.ok(check(f.image, f.atlas, limits).errors.some((e) => e.frame === 5 && e.reasons.includes('mancha-componente-isolado')));
});
test('incomplete atlas fails; closure is measured between15and0', () => {
  const f = fixture(), r = check(f.image, f.atlas, limits);
  assert.equal(r.views.s.samples[15].silhouette, 0);
  delete f.atlas.frames['stonemason/andar/l/0015'];
  assert.equal(check(f.image, f.atlas, limits).ok, false);
});
test('CLI returns0 for clean and1 for manufactured bad cycle, preserving report', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pedreiro-check-'));
  if (!path.resolve(folder).startsWith(path.resolve(os.tmpdir()) + path.sep) || !path.basename(folder).startsWith('pedreiro-check-')) throw new Error('Unsafe temp path');
  const { encodePng } = await codec();
  const f = fixture(), png = path.join(folder, 'cycle.png'), json = path.join(folder, 'atlas.json'), report = path.join(folder, 'report.json');
  fs.writeFileSync(json, JSON.stringify(f.atlas));
  const run = () => spawnSync(process.execPath, ['tools/conferir-pedreiro-cutout.js', png, json, report], { encoding: 'utf8' });
  try {
    fs.writeFileSync(png, encodePng(f.image)); assert.equal(run().status, 0);
    defect(f, 'height'); defect(f, 'speck'); fs.writeFileSync(png, encodePng(f.image));
    assert.equal(run().status, 1);
    const r = readJson(report);
    assert.ok(r.errors.some((e) => e.frame === 2 && e.reasons.includes('altura')));
    assert.ok(r.errors.some((e) => e.frame === 5 && e.reasons.includes('mancha-componente-isolado')));
    const external = process.env.PEDREIRO_PROVA_DIR;
    if (external) {
      fs.mkdirSync(external, { recursive: true });
      for (const file of ['cycle.png', 'atlas.json', 'report.json']) fs.copyFileSync(path.join(folder, file), path.join(external, file));
      fs.writeFileSync(path.join(external, 'saida-cli.json'), JSON.stringify({ cleanExit: 0, defectiveExit: 1, defects: ['frame2 height60to66(+10%)', 'frame5 isolated3x3speck'] }, null, 2));
    }
  } finally {
    // Only the exact fresh directory created above is removed.
    fs.rmSync(folder, { recursive: true });
  }
});


test('last-to-first discontinuity fails as closure rather than ignoring last frame', () => {
  const f = fixture(), r = f.atlas.frames['stonemason/andar/s/0015'].frame;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    f.image.data[((r.y + y) * f.image.width + r.x + x) * 4 + 3] = y >= 40 && y < 100 && x >= 41 && x < 65 ? 255 : 0;
  }
  const report = check(f.image, f.atlas, limits);
  assert.equal(report.ok, false);
  assert.ok(report.views.s.samples[15].reasons.includes('fechamento-centro'));
  assert.ok(report.views.s.samples[15].reasons.includes('fechamento-pe'));
});
