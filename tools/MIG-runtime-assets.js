const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
(async () => {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5203', '--strictPort'], { stdio: 'pipe' });
  let browser;
  try {
    for (let i = 0; i < 100; i++) {
      try { if ((await globalThis.fetch('http://127.0.0.1:5203/tools/MIG-assets.html')).ok) break; } catch { /* aguarda */ }
      await delay(200);
    }
    const budget = JSON.parse(fs.readFileSync('public/meshy/BUDGET.json'));
    const assets = [];
    for (const structural of budget.assets) {
      // Um processo/contexto por GLB, para limitar VRAM/RAM do SwiftShader a um único modelo.
      browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
      const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
      await page.goto('http://127.0.0.1:5203/tools/MIG-assets.html?file=' + structural.source);
      await page.waitForFunction(() => globalThis.window.__migAsset || globalThis.window.__migAssetError);
      const measured = await page.evaluate(() => ({ result: globalThis.window.__migAsset, error: globalThis.window.__migAssetError }));
      assert.equal(measured.error, undefined);
      assert(measured.result.calls > 0);
      assets.push({ ...measured.result, sha256: structural.sha256 });
      console.log(structural.source, measured.result.calls, measured.result.triangles, 'OK');
      await browser.close();browser = null;
    }
    budget.runtime = { metodo: 'WebGLRenderer.info, um GLB por contexto256x256, passe de cor sem sombras; câmera ortográfica e materiais originais; diagnóstico headless via Vite; não equivale ao custo do quadro do jogo', assets };
    fs.writeFileSync('public/meshy/BUDGET.json', JSON.stringify(budget, null, 2) + '\n');
    fs.writeFileSync('../40-verificacao/migracao/perf/runtime-assets.json', JSON.stringify(budget.runtime, null, 2));
  } finally {
    server.kill('SIGTERM');await browser?.close();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
})().catch(e => { console.error(e);process.exitCode = 1; });
