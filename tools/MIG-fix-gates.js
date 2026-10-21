/* Focal regressions, not an independent Gate-F/Gate-V approval. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const OUT = path.resolve('../40-verificacao/migracao/fix-m1');
const PORT = 5226;
const production = process.argv.includes('--production');
(async () => {
 const { chromium } = await import('@playwright/test');
 fs.mkdirSync(OUT, { recursive: true });
 const server = production
  ? spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', '.'])
  : spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort']);
 let browser;
 const errors = [];
 const report = {};
 try {
  for (let i = 0; i < 100; i++) {
   try { if ((await globalThis.fetch(`http://127.0.0.1:${PORT}/${production ? 'dist-three/three.html' : 'three.html'}`)).ok) break; } catch { /* wait for own server */ }
   await delay(100);
  }
  browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
  if (!production && !process.argv.includes('--help-only')) {
   const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
   await page.goto(`http://127.0.0.1:${PORT}/three.html?menu&pausado`);
   report.scale = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js');
    const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
    const { clone } = await import('/node_modules/three/examples/jsm/utils/SkeletonUtils.js');
    const { normalizarModelo } = await import('/src/three/modelo.ts');
    const { cameraDoGrid } = await import('/src/three/projecao.ts');
    const renderer = new T.WebGLRenderer();renderer.setSize(256, 256);
    const scene = new T.Scene(), camera = cameraDoGrid(1180, 900, { gx: 0, gy: 0 }, 1);
    const rows = [];
    const files = [
     ['serf--10-meshy--serf-walk.glb', true], ['woodcutter--walk.glb', true],
     ['stonemason--walk.glb', true], ['woodcutters--model-original.glb', false],
     ['quarry--model-original.glb', false], ['arvore-otimizada--arvore-lod-16k.glb', true],
    ];
    for (const [file, unit] of files) {
     const asset = await new GLTFLoader().loadAsync('/meshy/' + file);
     const target = file.startsWith('arvore') ? 1.8 : unit ? 0.85 : 2.6;
     const obj = normalizarModelo(clone(asset.scene), target, unit);scene.add(obj);
     const measure = () => {
      obj.updateMatrixWorld(true);renderer.render(scene, camera);
      const box = new T.Box3().setFromObject(obj, true), size = box.getSize(new T.Vector3());
      const low = new T.Vector3(0, box.min.y, 0).project(camera), high = new T.Vector3(0, box.max.y, 0).project(camera);
      return { size: size.toArray(), min: box.min.toArray(), heightPixels: Math.abs(high.y - low.y) * 450 };
     };
     const rest = measure(), poses = [];
     if (asset.animations[0]) {
      const mixer = new T.AnimationMixer(obj);mixer.clipAction(asset.animations[0]).play();
      for (const time of [0, 0.2, 0.5, 1]) { mixer.setTime(time);poses.push(measure()); }
     }
     rows.push({ file, unit, target, rest, poses });scene.remove(obj);
    }
    renderer.dispose();return rows;
   });
   fs.writeFileSync(path.join(OUT, 'scale.json'), JSON.stringify(report.scale, null, 2));
   for (const row of report.scale) {
    const axis = row.unit ? row.rest.size[1] : Math.max(row.rest.size[0], row.rest.size[2]);
    assert.ok(Math.abs(axis - row.target) < 0.001, `${row.file}: rest ${axis} vs ${row.target} tiles`);
    assert.ok(Math.abs(row.rest.min[1]) < 0.001, `${row.file}: foot at ground`);
    for (const pose of row.poses) assert.ok(pose.size[1] > 0.65 && pose.size[1] < 1.05, `${row.file}: animated height ${pose.size[1]} tiles`);
   }
   console.log('SCALE: six real GLBs; rest, ground and four walk samples OK');
   await page.close();
  }
  if (!process.argv.includes('--scale-only')) {
   const rows = [];
   for (const engine of ['phaser', 'three']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    const entry = production ? (engine === 'three' ? 'dist-three/three.html' : 'dist/') : (engine === 'three' ? 'three.html' : '');
    await page.goto(`http://127.0.0.1:${PORT}/` + entry + '?menu&pausado');
    await page.locator('[data-acao="novo"]').click();
    await page.locator('[data-acao="escaramuca"]').click();
    await page.locator('[data-tela="configurar"] [data-acao="comecar"]').click();
    await page.waitForFunction(() => globalThis.window.__cangaco?.pronto, null, { timeout: 120000 });
    if (engine === 'three') await page.waitForFunction(() => globalThis.window.__migRender?.modelos === 6, null, { timeout: 120000 });
    // Exact same world scroll, zoom and viewport for before/after and both engines.
    await page.evaluate(() => globalThis.window.__cangaco.fixarCamera({ scrollX: 1522, scrollY: 1566 }));
    if (!process.argv.includes('--no-screenshots')) await page.screenshot({ path: path.join(OUT, `${engine}-village.png`) });
    await page.keyboard.press('h');
    const tab = page.locator('[data-aba-da-ajuda="cadeias"]');
    await tab.waitFor({ state: 'visible' });
    const info = await tab.evaluate(n => {
     const r = n.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
     return { rect: r.toJSON(), x, y, hit: globalThis.document.elementFromPoint(x, y)?.getAttribute('data-aba-da-ajuda') };
    });
    await page.mouse.click(info.x, info.y);
    info.selected = await tab.getAttribute('aria-selected');info.engine = engine;rows.push(info);
    if (!process.argv.includes('--no-screenshots')) await page.screenshot({ path: path.join(OUT, `${engine}-help.png`) });
    fs.writeFileSync(path.join(OUT, 'help.json'), JSON.stringify(rows, null, 2));
    assert.equal(info.hit, 'cadeias', `${engine}: hit routing`);
    assert.equal(info.selected, 'true', `${engine}: real mouse click must select Cadeias`);
    if (engine === 'three') {
     const paintedAbove = await page.evaluate(() => {
      const doc = globalThis.document, panel = doc.querySelector('#ajuda').getBoundingClientRect();
      const labels = [...doc.querySelectorAll('#jogo canvas + div > div')];
      const bad = [];
      for (const label of labels) {
       const r = label.getBoundingClientRect(), x = Math.max(r.left, panel.left) + 1, y = Math.max(r.top, panel.top) + 1;
       if (x >= Math.min(r.right, panel.right) || y >= Math.min(r.bottom, panel.bottom) || label.hidden) continue;
       // Temporarily include this noninteractive label in hit-testing to inspect
       // paint order, then restore. No click is forced or dispatched.
       label.style.pointerEvents = 'auto';
       if (doc.elementFromPoint(x, y) === label) bad.push(label.textContent);
       label.style.pointerEvents = '';
      }
      return bad;
     });
     assert.deepEqual(paintedAbove, [], 'map labels must not paint over help panel');
    }
    await page.keyboard.press('Escape');
    if (engine === 'three') {
     // The overlay must follow canvas resize without swallowing map clicks.
     await page.setViewportSize({ width: 1280, height: 800 });
     await page.waitForFunction(() => {
      const canvas = globalThis.document.querySelector('#jogo canvas'), layer = canvas?.nextElementSibling;
      if (!canvas || !layer) return false;
      const a = canvas.getBoundingClientRect(), b = layer.getBoundingClientRect();
      return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
     });
     const hitMap = await page.evaluate(() => {
      const canvas = globalThis.document.querySelector('#jogo canvas'), r = canvas.getBoundingClientRect();
      const hit = globalThis.document.elementFromPoint(r.left + 100, r.top + 300);
      return { ok: hit === canvas, hit: hit?.outerHTML.slice(0, 250), helpHidden: globalThis.document.querySelector('#ajuda').hidden };
     });
     assert.ok(hitMap.ok, 'map still receives pointer after closing help and resize: ' + JSON.stringify(hitMap));
    }
    await page.close();
   }
   assert.deepEqual(rows[0].rect, rows[1].rect, 'original layout preserved');
   report.help = rows;
   console.log('HELP: real mouse selects Cadeias in both engines, identical rectangle');
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify({ ...report, errors, renderer: 'SwiftShader; no GPU FPS claim' }, null, 2));
 } finally {
  await browser?.close();server.kill('SIGTERM');
  await new Promise(resolve => server.once('exit', resolve));
 }
})().catch(e => { console.error(e);process.exitCode = 1; });
