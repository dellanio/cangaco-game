'use strict';
/* global process, console, __dirname, URL, window, document, performance, requestAnimationFrame */
// MIG-007-I: perfil de carga do renderer Three (diagnóstico, nunca altera produto/sim).
// Instrumenta o contexto WebGL (por framebuffer: tela vs. mapa de sombra) e mede, sobre as MESMAS
// cenas reais de 100 unidades do MIG-007-B: draw calls, triângulos por passe e por asset, tempo JS do
// frame (__migRender.frameMs) e ciclos de reset. Contagens de calls/tris são determinísticas e independem
// da GPU; tempos no SwiftShader NÃO são FPS de GPU (a medição final é do MIG-007-G no host).
//
// Uso: node tools/MIG-profile-load.cjs --dist <dist-three> --scenes <scenes-real-100.json> --out <result.json>
//      [--label before|after] [--port 5281] [--frames 40] [--run-ms 8000] [--cycles 5] [--channel msedge]
//      [--query "&perf=1"]   (parâmetros extras de URL; ex.: alternar política no build "after")
//      node tools/MIG-profile-load.cjs --self-test
const fs = process.getBuiltinModule('node:fs');
const path = process.getBuiltinModule('node:path');
const http = process.getBuiltinModule('node:http');
const crypto = process.getBuiltinModule('node:crypto');
const assert = process.getBuiltinModule('node:assert').strict;

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function rank(a, p) { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.max(0, Math.ceil(s.length * p) - 1)]; }
function software(s) { return /swiftshader|llvmpipe|softpipe|software|basic render|warp\b/i.test(s || ''); }
function arg(name, fallback) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : fallback; }

/** GLB → número de índices por primitiva (tris*3), para atribuir cada draw a um asset conhecido. */
function glbIndexTable(meshyDir) {
  const table = {};
  if (!fs.existsSync(meshyDir)) return table;
  for (const f of fs.readdirSync(meshyDir).filter(n => n.endsWith('.glb'))) {
    const b = fs.readFileSync(path.join(meshyDir, f)); const len = b.readUInt32LE(12); const j = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
    for (const m of j.meshes || []) for (const p of m.primitives || []) {
      const count = p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count;
      const name = f.replace(/\.glb$/, '').replace(/--(walk|run|rigged)$/, '').replace(/--serf-(walk|run|rigged)$/, '');
      (table[count] ||= new Set()).add(name);
    }
  }
  return Object.fromEntries(Object.entries(table).map(([k, v]) => [k, [...v].sort().join('|')]));
}

/** Init script (roda antes do bundle): conta draws por framebuffer. Não muda nenhum estado GL. */
const INSTRUMENT = `(() => {
  const S = window.__glProf = { byFb: {}, byKey: {}, live: {}, reset() { this.byFb = {}; this.byKey = {}; } };
  const fbIds = new WeakMap(); let nextFb = 1;
  function patch(proto) {
    if (!proto || proto.__migProf) return; proto.__migProf = true;
    const bind = proto.bindFramebuffer;
    proto.bindFramebuffer = function (target, fb) { if (target !== this.READ_FRAMEBUFFER) { if (fb && !fbIds.has(fb)) fbIds.set(fb, nextFb++); this.__migFb = fb ? 'fb' + fbIds.get(fb) : 'screen'; } return bind.call(this, target, fb); };
    function rec(gl, mode, count, inst) {
      const fb = gl.__migFb || 'screen'; const tris = mode === gl.TRIANGLES ? (count / 3) * inst : mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN ? Math.max(0, count - 2) * inst : 0;
      const f = S.byFb[fb] ||= { calls: 0, tris: 0 }; f.calls++; f.tris += tris;
      const k = fb + '|' + count; const e = S.byKey[k] ||= { fb, count, calls: 0, instances: 0, tris: 0 }; e.calls++; e.instances += inst; e.tris += tris;
    }
    // Live GL objects (create − delete): reset cycles must not grow them (orphan skeleton/bone textures, geometries).
    for (const kind of ['Texture', 'Buffer', 'Program', 'VertexArray', 'Framebuffer']) {
      const c = proto['create' + kind], d = proto['delete' + kind]; if (!c || !d) continue;
      proto['create' + kind] = function () { S.live[kind] = (S.live[kind] || 0) + 1; return c.apply(this, arguments); };
      proto['delete' + kind] = function (o) { if (o) S.live[kind] = (S.live[kind] || 0) - 1; return d.apply(this, arguments); };
    }
    const de = proto.drawElements; proto.drawElements = function (m, c, t, o) { rec(this, m, c, 1); return de.call(this, m, c, t, o); };
    const da = proto.drawArrays; proto.drawArrays = function (m, f, c) { rec(this, m, c, 1); return da.call(this, m, f, c); };
    const dei = proto.drawElementsInstanced; if (dei) proto.drawElementsInstanced = function (m, c, t, o, n) { rec(this, m, c, n); return dei.call(this, m, c, t, o, n); };
    const dai = proto.drawArraysInstanced; if (dai) proto.drawArraysInstanced = function (m, f, c, n) { rec(this, m, c, n); return dai.call(this, m, f, c, n); };
  }
  patch(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  patch(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
})();`;

if (process.argv.includes('--self-test')) {
  assert.equal(rank([100, 1, 5, 2], 0.5), 2); assert.equal(rank([100, 1, 5, 2], 0.95), 100); assert.equal(rank([], 0.5), null);
  assert(software('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))')); assert(!software('ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)'));
  // Instrumentation must parse as JS (constant string; compiled, never executed here).
  new (process.getBuiltinModule('node:vm').Script)(INSTRUMENT);
  console.log('PASS rank, software detection, instrumentation parses; exit=0'); process.exit(0);
}

const dist = path.resolve(arg('dist', 'dist-three'));
const scenesFile = path.resolve(arg('scenes', path.join(__dirname, '../../../40-verificacao/migracao/mig-007-b/cenas/scenes-real-100.json')));
const out = path.resolve(arg('out', 'mig-profile-load.json'));
const port = Number(arg('port', '5281'));
const frames = Number(arg('frames', '40'));
const runMs = Number(arg('run-ms', '8000'));
const cycles = Number(arg('cycles', '5'));
const extraQuery = arg('query', '');
const channel = arg('channel', process.env.MIG_CHROME_CHANNEL || '');
const label = arg('label', 'unlabeled');
const only = arg('only', ''); // ex.: "batalha:0.5" — um contexto por processo (cgroup de 4 GiB)

function manifest(dir) {
  const entries = {}; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else entries[path.relative(dir, p).split(path.sep).join('/')] = sha(fs.readFileSync(p)); } })(dir);
  return { files: Object.keys(entries).length, sha256: sha(JSON.stringify(Object.fromEntries(Object.keys(entries).sort().map(k => [k, entries[k]])))) };
}

async function main() {
  const result = { tool: 'tools/MIG-profile-load.cjs', label, createdAt: new Date().toISOString(), argv: process.argv.slice(2), dist, distManifest: manifest(dist), scenes: { file: scenesFile, sha256: sha(fs.readFileSync(scenesFile)) }, query: extraQuery, viewport: { width: 1440, height: 900, dpr: 1 }, method: `paused: ${frames} frames, médias por frame de calls/tris por framebuffer (screen = tela, fbN = mapa de sombra) e por asset (contagem de índices do GLB); running: ${runMs} ms com a sim avançando; reset: ${cycles}× substituir(estado). Tempo = __migRender.frameMs (JS do frame, inclui submit), NÃO é GPU.`, runs: [], errors: [] };
  const indexTable = glbIndexTable(path.join(dist, 'meshy'));
  result.assetIndexTable = indexTable;
  const scenes = JSON.parse(fs.readFileSync(scenesFile, 'utf8'));
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
  const server = http.createServer((req, res) => { let p; try { p = path.resolve(dist, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); } catch { res.writeHead(400).end(); return; } if (!p.startsWith(dist + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404).end(); return; } res.setHeader('Content-Type', types[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res); });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const { chromium } = (await import(path.join(__dirname, '../node_modules/@playwright/test/index.js'))).default;
  const options = channel ? { channel, headless: false } : { executablePath: process.env.MIG_CHROME || '/ms-playwright/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-precise-memory-info'] };
  const browser = await chromium.launch(options);
  result.browser = { version: browser.version(), channel: channel || 'chromium-1243 swiftshader' };
  try {
    for (const scene of scenes) for (const zoom of [1, 0.5]) {
      if (only && only !== `${scene.kind}:${zoom}`) continue;
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      await context.addInitScript(INSTRUMENT);
      const page = await context.newPage(); page.setDefaultTimeout(180000);
      const row = { scene: scene.kind, zoom, pageErrors: [], loadErrors: [] };
      page.on('pageerror', e => row.pageErrors.push(String(e.message)));
      page.on('response', r => { if (r.status() >= 400) row.loadErrors.push({ url: r.url(), status: r.status() }); });
      await page.goto(`http://127.0.0.1:${port}/three.html?escaramuca&pausado${extraQuery}`);
      await page.waitForFunction(() => window.__cangaco?.pronto && window.__migRender);
      row.gpu = await page.evaluate(() => { const gl = document.querySelector('#jogo canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : null; });
      row.softwareRenderer = software(row.gpu);
      await page.evaluate(s => window.__mig.substituir(s), scene.estado);
      for (let i = 0; i < 20; i++) { const z = await page.evaluate(() => window.__cangaco.camera.zoom); if (z === zoom) break; await page.locator('#jogo canvas').hover(); await page.mouse.wheel(0, z > zoom ? 120 : -120); await page.waitForTimeout(150); }
      assert.equal(await page.evaluate(() => window.__cangaco.camera.zoom), zoom, 'zoom target not reached');
      await page.mouse.move(0, 0);
      await page.waitForTimeout(1500);
      row.population = await page.evaluate(() => window.__mig.estado().unidades.ordem.length);
      // Paused window: deterministic counts.
      row.paused = await page.evaluate(n => new Promise(resolve => { const r = window.__migRender; window.__glProf.reset(); const f0 = r.frames; r.frameMs.length = 0; const calls = [], tris = []; function tick() { calls.push(r.calls); tris.push(r.triangles); if (r.frames - f0 < n) requestAnimationFrame(tick); else { const nf = r.frames - f0; resolve({ frames: nf, byFb: window.__glProf.byFb, byKey: window.__glProf.byKey, infoCalls: calls, infoTris: tris, frameMs: [...r.frameMs], extra: window.__migPerf ? window.__migPerf() : null }); } } requestAnimationFrame(tick); }), frames);
      row.paused = summarize(row.paused, indexTable);
      // Running window: sim advances (same scene kind as MIG-007-B), JS frame time only.
      await page.evaluate(() => window.__cangaco.retomar());
      await page.waitForTimeout(1000);
      row.running = await page.evaluate(ms => new Promise(resolve => { const r = window.__migRender; window.__glProf.reset(); const f0 = r.frames, t0 = performance.now(); r.frameMs.length = 0; const intervals = []; let prev = null; function tick(now) { if (prev !== null) intervals.push(now - prev); prev = now; if (now - t0 < ms) requestAnimationFrame(tick); else resolve({ frames: r.frames - f0, byFb: window.__glProf.byFb, byKey: window.__glProf.byKey, frameMs: [...r.frameMs], rafIntervals: intervals, extra: window.__migPerf ? window.__migPerf() : null }); } requestAnimationFrame(tick); }), runMs);
      await page.evaluate(() => window.__cangaco.pausar());
      row.running = summarize(row.running, indexTable);
      row.heapAfterRun = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
      // Reset cycles: substituir() repeatedly; layers/mixers/listeners must not accumulate.
      row.cycles = await page.evaluate(async ({ s, n }) => { const out = []; for (let i = 0; i < n; i++) { window.__mig.substituir(s); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const r = window.__migRender; out.push({ layers: r.camadas ? r.camadas().length : null, objects: r.camadas ? r.camadas().reduce((a, l) => a + l.objects.length, 0) : null, labels: document.querySelectorAll('#jogo div div').length, gl: { ...window.__glProf.live }, extra: window.__migPerf ? window.__migPerf() : null, heap: performance.memory ? performance.memory.usedJSHeapSize : null }); } return out; }, { s: scene.estado, n: cycles });
      await page.screenshot({ path: out.replace(/\.json$/, `-${scene.kind}-zoom${zoom}.png`) });
      result.runs.push(row);
      await context.close();
      console.log(JSON.stringify({ label, scene: scene.kind, zoom, calls: row.paused.callsPerFrame, tris: row.paused.trisPerFrame, shadowTris: row.paused.shadowTrisPerFrame, jsP50: row.paused.frameMsP50, runJsP50: row.running.frameMsP50, runShadowTris: row.running.shadowTrisPerFrame }));
    }
    result.status = result.runs.every(r => !r.pageErrors.length && !r.loadErrors.length && r.population === 100) ? 'ok' : 'invalid';
    result.exitCode = result.status === 'ok' ? 0 : 1;
  } catch (e) { result.status = 'error'; result.exitCode = 1; result.errors.push(e.stack || String(e)); console.error(e); }
  finally { await browser.close(); await new Promise(r => server.close(r)); fs.writeFileSync(out, JSON.stringify(result, null, 2)); }
  console.log(JSON.stringify({ status: result.status, out }));
  process.exitCode = result.exitCode;
}

function summarize(w, indexTable) {
  const n = Math.max(1, w.frames);
  const fbs = Object.entries(w.byFb);
  const screen = w.byFb.screen || { calls: 0, tris: 0 };
  const shadow = fbs.filter(([k]) => k !== 'screen').reduce((a, [, v]) => ({ calls: a.calls + v.calls, tris: a.tris + v.tris }), { calls: 0, tris: 0 });
  const byAsset = {};
  for (const e of Object.values(w.byKey)) { const name = indexTable[e.count] || 'outros (proxies/terreno/overlays)'; const pass = e.fb === 'screen' ? 'screen' : 'shadow'; const a = byAsset[name] ||= { screen: { calls: 0, instances: 0, tris: 0 }, shadow: { calls: 0, instances: 0, tris: 0 } }; a[pass].calls += e.calls / n; a[pass].instances += e.instances / n; a[pass].tris += e.tris / n; }
  for (const a of Object.values(byAsset)) for (const p of ['screen', 'shadow']) for (const k of ['calls', 'instances', 'tris']) a[p][k] = Math.round(a[p][k] * 10) / 10;
  return { frames: w.frames, callsPerFrame: Math.round((screen.calls + shadow.calls) / n), trisPerFrame: Math.round((screen.tris + shadow.tris) / n), screenTrisPerFrame: Math.round(screen.tris / n), shadowTrisPerFrame: Math.round(shadow.tris / n), shadowCallsPerFrame: Math.round(shadow.calls / n), shadowFramebuffers: fbs.filter(([k]) => k !== 'screen').map(([k]) => k), byAsset, infoCallsP95: w.infoCalls ? rank(w.infoCalls, 0.95) : undefined, infoTrisP95: w.infoTris ? rank(w.infoTris, 0.95) : undefined, frameMsP50: rank(w.frameMs, 0.5), frameMsP95: rank(w.frameMs, 0.95), rafP50: w.rafIntervals ? rank(w.rafIntervals, 0.5) : undefined, rafP95: w.rafIntervals ? rank(w.rafIntervals, 0.95) : undefined, frameMsSamples: w.frameMs.length, extra: w.extra };
}

main();
