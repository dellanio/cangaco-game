
// Exercita o canvas na escala CSS real, inclusive sob o medalhão.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { NUVEM } from '../navegador.mjs';

const navegador = await chromium.launch(NUVEM ?? {});
try {
  for (const [width, height] of [[1366, 768], [1920, 1080]]) {
    const a = await navegador.newPage({ viewport: { width, height } });
    await a.goto('http://localhost:5499/sertao.html?recorte&pausado');
    await a.waitForFunction(() => window.__cangaco?.pronto === true);
    for (let i = 0; i < 4; i++) await a.keyboard.press('Escape');
    const mapa = a.locator('#minimapa canvas.mapa');
    const caixa = await mapa.boundingBox();
    const vistas = new Set();
    for (const x of [1, caixa.width - 1]) for (const y of [1, caixa.height - 1]) {
      await mapa.click({ position: { x, y } });
      await a.waitForTimeout(350);
      vistas.add(await mapa.getAttribute('data-vista'));
    }
    const dados = await mapa.evaluate((m) => ({ ...m.dataset }));
    console.log(width, dados, vistas);
    assert.ok(Number(dados.unidades) > 0);
    assert.equal(vistas.size, 4);
    assert.ok(!vistas.has(null));
    await a.close();
  }
} finally { await navegador.close(); }
