const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const OUT = path.resolve('../40-verificacao/migracao/build');
const ref = JSON.parse(fs.readFileSync('../40-verificacao/migracao/phaser-ref/ciclo-referencia.json'));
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
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:5201/three.html?menu&pausado');
    await page.click('[data-acao="novo"]');await page.click('[data-acao="escaramuca"]');await page.click('[data-tela="configurar"] [data-acao="comecar"]');
    await page.waitForFunction(() => globalThis.window.__cangaco?.pronto);
    const state = () => page.evaluate(() => JSON.parse(globalThis.window.__cangacoPartida.estadoSerializado()));
    const advance = n => page.evaluate(n => globalThis.window.__cangaco.avancar(n), n);
    const point = (gx, gy) => page.evaluate(t => globalThis.window.__migRender.projetar(t), { gx, gy });
    const click = async (gx, gy) => { const p = await point(gx, gy);await page.mouse.click(p.x, p.y); };
    await page.click('#menu-build [data-grupo="materia"]');await page.click('[data-predio="woodcutters"]');
    await click(37, 27);
    assert.deepEqual(await state(), ref.dumps[0].estado, 'clique só enfileira; nenhum débito antes de step');
    await advance(1);
    assert.deepEqual(await state(), ref.dumps.find(d => d.tick === 1).estado, 'input real posiciona a planta exata');
    await page.keyboard.press('Escape');
    await page.click('#menu-build [data-grupo="vila"]');await page.click('[data-ferramenta="estrada"]');
    async function drag(ax, ay, bx, by) {
      const a = await point(ax, ay), b = await point(bx, by);
      await page.mouse.move(a.x, a.y);await page.mouse.down();await page.mouse.move(b.x, b.y, { steps: 16 });await page.mouse.up();
    }
    await drag(30, 33, 38, 33);await drag(38, 33, 38, 29);
    assert.deepEqual(await state(), ref.dumps.find(d => d.tick === 1).estado, 'rua também só enfileira');
    await advance(1);
    assert.deepEqual(await state(), ref.dumps.find(d => d.tick === 2).estado, 'rua exata por arrasto');
    await page.keyboard.press('Escape');await click(35, 31);
    await page.click('#painel-predio [data-treinar="woodcutter"]');
    await page.screenshot({ path: path.join(OUT, 'input-escola.png') });
    await advance(98);
    assert.deepEqual(await state(), ref.dumps.find(d => d.tick === 100).estado, 'treino real mantém paridade integral');
    await page.keyboard.press('Escape');
    await page.evaluate(() => globalThis.window.__migRender.centrar({ gx: 30, gy: 38 }));
    await click(28, 38);
    await page.waitForFunction(() => globalThis.window.__cangaco.selecaoMilitar.length > 0);
    const destination = await point(27, 39);await page.mouse.click(destination.x, destination.y, { button: 'right' });
    await advance(1);
    const recording = await page.evaluate(() => JSON.parse(globalThis.window.__cangaco.gravacao()));
    assert(JSON.stringify(recording).includes('MoveUnits'), 'ordem militar registrada pelo input real');
    await page.keyboard.press('p');const before = (await state()).tick;
    await page.waitForFunction(tick => JSON.parse(globalThis.window.__cangacoPartida.estadoSerializado()).tick > tick, before);
    await page.keyboard.press('p');
    assert((await state()).tick > before, 'laço real avança despausado');
    await page.screenshot({ path: path.join(OUT, 'input-marcha.png') });
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(OUT, 'input-resultado.json'), JSON.stringify({ planta: true, rua: true, treino: true, selecao: true, ordem: true, relogioReal: true, errors, recording }, null, 2));
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto('http://127.0.0.1:5201/three.html?menu&pausado');await mobile.waitForSelector('#menu-inicial');
    await mobile.screenshot({ path: path.join(OUT, 'mobile-390x844-diagnostico.png') });
    console.log('INPUT REAL: planta/rua/treino com paridade; seleção/marcha/relógio OK. Mobile só diagnóstico.');
  } finally {
    server.kill('SIGTERM');await browser?.close();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
})().catch(e => { console.error(e);process.exitCode = 1; });
