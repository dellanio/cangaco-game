const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
(async () => {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '-c', 'vite.three.config.mts', '--host', '127.0.0.1', '--port', '5201', '--strictPort'], { stdio: 'pipe' });
  let browser;
  try {
    for (let i = 0; i < 100; i++) { try { if ((await globalThis.fetch('http://127.0.0.1:5201/three.html')).ok) break; } catch { /* aguarda */ }await delay(200); }
    browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://127.0.0.1:5201/three.html?escaramuca&pausado');
    await page.waitForFunction(() => globalThis.window.__cangaco?.pronto);
    const before = await page.evaluate(() => globalThis.window.__migRender.recursosVisiveis);
    assert(before > 0);
    const proxyCount=await page.evaluate(()=>globalThis.window.__migRender.proxiesRecursos);
    const resourceLabels=await page.locator('[data-mig-resource]').count();
    assert(proxyCount>0,'cenário precisa de recurso proxy visível');
    await page.evaluate(() => globalThis.window.__migRender.centrar({ gx: 100, gy: 100 }));
    await page.evaluate(() => new Promise(resolve => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve))));
    const after = await page.evaluate(() => globalThis.window.__migRender.recursosVisiveis);
    const tick = await page.evaluate(() => globalThis.window.__mig.estado().tick);
    await page.evaluate(() => globalThis.window.__migRender.centrar({ gx: 30, gy: 38 }));
    const head = await page.evaluate(() => globalThis.window.__migRender.cabeca('u16'));
    await page.mouse.click(head.x, head.y);
    await page.evaluate(() => new Promise(resolve => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve))));
    const selected = await page.evaluate(() => globalThis.window.__cangaco.selecaoMilitar);
    await page.close();
    const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await fallback.route('**/meshy/woodcutters--model-original.glb', route => route.abort('failed'));
    await fallback.goto('http://127.0.0.1:5201/three.html?escaramuca&pausado');
    await fallback.waitForFunction(() => globalThis.window.__migRender?.modelos === 5);
    await fallback.evaluate(() => new Promise(resolve => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve))));
    const asset = await fallback.evaluate(() => ({ ready: globalThis.window.__cangaco.pronto, errors: globalThis.window.__migRender.erros }));
    const result = { resourceLabels: resourceLabels===proxyCount, camera: after === 0 && tick === 0, head: selected.includes('u16'), fallback: asset.ready && asset.errors.length === 1 };
    console.log(JSON.stringify({ result, before, after, tick, selected, asset }));
    fs.writeFileSync('../40-verificacao/migracao/build/resilience-resultado.json', JSON.stringify({ result, before, after, tick, selected, asset }, null, 2));
    assert.deepEqual(result, { resourceLabels: true, camera: true, head: true, fallback: true });
  } finally { server.kill('SIGTERM');await browser?.close();if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve)); }
})().catch(e => { console.error(e);process.exitCode = 1; });
