const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const OUT = path.resolve('../40-verificacao/migracao/perf');
const scenario = JSON.parse(fs.readFileSync('../40-verificacao/migracao/build/pedra-oraculo.json'));
const source = scenario.dumps.at(-1).estado;
const groups = new Map();
for (const u of Object.values(source.unidades.porId)) {
  const key = `${u.lado}:${u.tipo}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(u);
}
// Mistura proporcional do cenário MIG-B real, maior resto, 100 TOTAL (não 100 por time).
const allocation = [...groups].map(([key, units]) => ({ key, units, exact: 100 * units.length / source.unidades.ordem.length, count: Math.floor(100 * units.length / source.unidades.ordem.length) }));
let remaining = 100 - allocation.reduce((n, g) => n + g.count, 0);
for (const g of [...allocation].sort((a, b) => (b.exact - b.count) - (a.exact - a.count))) { if (remaining-- > 0) g.count++; }
const fixture = globalThis.structuredClone(source);fixture.unidades = { ordem: [], porId: {} };
let id = 10000;
for (const group of allocation) for (let i = 0; i < group.count; i++) {
  const u = globalThis.structuredClone(group.units[i % group.units.length]);u.id = 'u' + id++;
  u.fsm = 'ocioso';u.fsmData = {}; // fixture de carga, sem duplicar claims/tarefas alheias.
  fixture.unidades.ordem.push(u.id);fixture.unidades.porId[u.id] = u;
}
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '-c', 'vite.three.config.mts', '--host', '127.0.0.1', '--port', '5201', '--strictPort'], { stdio: 'pipe' });
  let browser;
  try {
    for (let i = 0; i < 100; i++) {
      try { if ((await globalThis.fetch('http://127.0.0.1:5201/three.html')).ok) break; } catch { /* aguarda */ }
      await delay(200);
    }
    browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:5201/three.html?escaramuca&pausado&perf=100');
    await page.waitForFunction(() => globalThis.window.__cangaco?.pronto);
    await page.evaluate(s => globalThis.window.__mig.substituir(s), fixture);
    const measurement = await page.evaluate(async () => {
      const m = globalThis.window.__mig, r = globalThis.window.__migRender;
      const frame = () => new Promise(resolve => globalThis.requestAnimationFrame(resolve));
      m.laco.alternarPausa();
      for (let i = 0; i < 20; i++) await frame();
      r.frameMs.length = 0;
      const frames = [], calls = [], triangles = [];
      let previous = await frame();
      for (let i = 0; i < 120; i++) { const now = await frame();frames.push(now - previous);previous = now;calls.push(r.calls);triangles.push(r.triangles); }
      m.laco.alternarPausa();
      const gl = globalThis.document.querySelector('#jogo canvas').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { frames, calls, triangles, cpuMs: [...r.frameMs], unidadesFinal: m.estado().unidades.ordem.length, tickFinal: m.estado().tick, renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), errors: r.erros };
    });
    assert.equal(measurement.unidadesFinal, 100);
    assert.deepEqual(errors, []);assert.deepEqual(measurement.errors, []);
    const perf = { tipo: 'diagnostico-headless-software-NAO-FPS-GPU', seed: scenario.seed, unidades: 100, ...measurement, viewport: { width: 1440, height: 900 }, mistura: Object.fromEntries(allocation.map(g => [g.key, g.count])), fixture: 'população sintética proporcional ao MIG-B tick2400; FSM ociosa sem claims duplicados; relógio real ativo durante amostra', metodo: '120 intervalos requestAnimationFrame após20aquecimento; nearest-rank; chamadas/triângulos incluem sombra; nevoa/culling originais preservados', p50: percentile(measurement.frames, 0.5), p95: percentile(measurement.frames, 0.95), calls: percentile(measurement.calls, 0.95), tris: percentile(measurement.triangles, 0.95), cpuSubmit: { p50: percentile(measurement.cpuMs, 0.5), p95: percentile(measurement.cpuMs, 0.95) } };
    fs.writeFileSync(path.join(OUT, 'perf-m1.json'), JSON.stringify(perf, null, 2));
    console.log(JSON.stringify({ unidades: perf.unidades, p50: perf.p50, p95: perf.p95, calls: perf.calls, tris: perf.tris, renderer: perf.renderer }));
  } finally {
    server.kill('SIGTERM');await browser?.close();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
})().catch(e => { console.error(e);process.exitCode = 1; });
