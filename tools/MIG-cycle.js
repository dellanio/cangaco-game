const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const OUT = path.resolve('../40-verificacao/migracao/build');
const REF = path.resolve('../40-verificacao/migracao/phaser-ref');
const reference = JSON.parse(fs.readFileSync(path.join(REF, 'ciclo-referencia.json')));
const commands = JSON.parse(fs.readFileSync(path.join(REF, 'comandos-exatos.json')));
fs.mkdirSync(OUT, { recursive: true });
const save = (name, value) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 2));
(async () => {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '-c', 'vite.three.config.mts', '--host', '127.0.0.1', '--port', '5201', '--strictPort'], { stdio: 'pipe' });
  let browser;
  const errors = [];
  server.stdout.on('data', b => process.stdout.write(b));
  server.stderr.on('data', b => process.stderr.write(b));
  try {
    for (let i = 0; i < 100; i++) {
      try { if ((await globalThis.fetch('http://127.0.0.1:5201/three.html')).ok) break; } catch { /* aguarda */ }
      await delay(200);
    }
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:5201/three.html?menu&pausado');
    await page.screenshot({ path: path.join(OUT, '01-menu.png') });
    await page.locator('[data-acao="novo"]').click();
    await page.locator('[data-acao="escaramuca"]').click();
    await page.locator('[data-tela="configurar"] [data-acao="comecar"]').click();
    await page.waitForFunction(() => globalThis.window.__cangaco?.pronto);
    const dumps = [];
    for (const expected of reference.dumps) {
      await page.evaluate(({ target, commands }) => {
        const m = globalThis.window.__mig;
        while (m.estado().tick < target) {
          const turn = commands.find(c => c.tick === m.estado().tick + 1);
          for (const c of turn?.comandos ?? []) m.enviar(c);
          m.laco.avancar(1);
        }
      }, { target: expected.tick, commands });
      const actual = await page.evaluate(() => JSON.parse(globalThis.window.__cangacoPartida.estadoSerializado()));
      save('ultimo-estado.json', actual);
      assert.deepEqual(actual, expected.estado, 'paridade integral tick ' + expected.tick);
      dumps.push({ tick: actual.tick, igual: true });
      console.log('PARIDADE', actual.tick, 'OK');
      await page.screenshot({ path: path.join(OUT, `ciclo-${actual.tick}.png`) });
    }
    assert.deepEqual(errors, []);
    save('ciclo-resultado.json', { seed: reference.seed, dumps, errors });
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
    await new Promise(resolve => server.once('exit', resolve));
    save('processos.json', { pid: server.pid, porta: 5201, encerrado: true });
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
