const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const OUT = path.resolve('../40-verificacao/migracao/build');
const scenario = JSON.parse(fs.readFileSync(path.join(OUT, 'pedra-oraculo.json')));
(async () => {
  const results = [];
  for (const engine of ['phaser', 'three']) {
    const port = engine === 'three' ? 5201 : 5202;
    const args = ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'];
    if (engine === 'three') args.push('-c', 'vite.three.config.mts');
    const server = spawn(process.execPath, args, { stdio: 'pipe' });
    server.stdout.on('data', b => process.stdout.write(b));
    let browser;
    const errors = [];
    let injected = 0;
    try {
      const base = `http://127.0.0.1:${port}`;
      for (let i = 0; i < 100; i++) {
        try { if ((await globalThis.fetch(base)).ok) break; } catch { /* aguarda */ }
        await delay(200);
      }
      browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      page.on('pageerror', e => errors.push(e.message));
      if (engine === 'phaser') {
        // Ponte SOMENTE no transporte do teste: expõe a Sessao real já capturada pelo getter.
        // Nenhum arquivo do build ou fonte Phaser é alterado; comandos ainda passam por Sessao/step.
        await page.route('**/assets/*.js', async route => {
          const response = await route.fetch();
          let body = await response.text();
          body = body.replace(/estadoSerializado:\(\)=>JSON.stringify\((\w+)\.estado\)/g, (_match, session) => {
            injected++;
            return `estadoSerializado:()=>(globalThis.__mig={enviar:c=>${session}.enviar(c),estado:()=>${session}.estado},JSON.stringify(${session}.estado))`;
          });
          await route.fulfill({ response, body });
        });
      }
      await page.goto(base + (engine === 'three' ? '/three.html' : '/') + '?menu&pausado');
      await page.locator('[data-acao="novo"]').click();
      await page.locator('[data-acao="escaramuca"]').click();
      await page.locator('[data-tela="configurar"] [data-acao="comecar"]').click();
      await page.waitForFunction(() => globalThis.window.__cangaco?.pronto);
      await page.evaluate(() => globalThis.window.__cangacoPartida.estadoSerializado());
      if (engine === 'phaser') assert.equal(injected, 1, 'ponte deve capturar uma Sessao original');
      const checkpoints = [];
      for (const expected of scenario.dumps) {
        await page.evaluate(({ target, turns }) => {
          const m = globalThis.window.__mig;
          while (m.estado().tick < target) {
            const turn = turns.find(t => t.tick === m.estado().tick + 1);
            for (const command of turn?.comandos ?? []) m.enviar(command);
            globalThis.window.__cangaco.avancar(1);
          }
        }, { target: expected.tick, turns: scenario.turns });
        const actual = await page.evaluate(() => JSON.parse(globalThis.window.__cangacoPartida.estadoSerializado()));
        assert.deepEqual(actual, expected.estado, engine + ' pedra tick ' + expected.tick);
        if (expected.tick === 1156) assert.equal(Object.values(actual.predios.porId).find(p => p.tipo === 'quarry' && p.lado === 0)?.estado, 'completo');
        checkpoints.push({ tick: actual.tick, igualAoOraculo: true });
        console.log(engine, 'PEDRA', actual.tick, 'OK');
        if ([1156, 1853].includes(actual.tick)) await page.screenshot({ path: path.join(OUT, `pedra-${engine}-${actual.tick}.png`) });
      }
      assert.deepEqual(errors, []);
      results.push({ engine, checkpoints, errors, injecaoSomenteNoTransporte: engine === 'phaser' });
    } finally {
      server.kill('SIGTERM');
      await browser?.close();
      if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
    }
  }
  fs.writeFileSync(path.join(OUT, 'pedra-resultado.json'), JSON.stringify({ seed: scenario.seed, results }, null, 2));
})().catch(e => { console.error(e); process.exitCode = 1; });
