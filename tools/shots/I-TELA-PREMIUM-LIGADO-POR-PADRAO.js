'use strict';
// I-TELA-PREMIUM-LIGADO-POR-PADRAO (aceite 3) — a fase 1 da campanha aberta sem parametro de premium: o premium esta
// ligado, e as 12 cabras selecionadas pela caixa (despausado, §8) mostram a barra de baixo com um retrato por soldado.
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

const TILE_PX = terreno.tile_px;
const LADO_DO_JOGADOR = 0;

async function roteiro({ page, capturar, estado, afirmar }) {
  const url = new URL(page.url());
  url.search = '?pausado&semNevoa&campanha=fase-01-pianco';
  await page.goto(url.href);
  await page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto));
  await page.waitForTimeout(400);
  let s = await estado();
  const classe = await page.evaluate(() => window.document.body.classList.contains('premium'));
  afirmar(s.premium.ligado && s.premium.gradacao && classe, `na campanha, sem parametro, o premium liga: ${JSON.stringify(s.premium)}, classe ${classe}`);
  const cabras = (st) => st.unidadesRenderizadas.filter((u) => u.lado === LADO_DO_JOGADOR && u.tipo === 'militia');
  const canvas = await retanguloDoCanvas(page);
  const tropa = cabras(s);
  afirmar(tropa.length === 12, `12 cabras na fase 1: ${tropa.length}`);
  const meio = { x: (tropa.reduce((n, u) => n + u.gx, 0) / tropa.length + 0.5) * TILE_PX, y: (tropa.reduce((n, u) => n + u.gy, 0) / tropa.length + 0.5) * TILE_PX };
  await page.evaluate(([x, y]) => window.__cangaco.fixarCamera({ scrollX: x, scrollY: y }), [meio.x - canvas.width / 2, meio.y - canvas.height / 2 + 2 * TILE_PX]);
  await page.waitForTimeout(250);
  s = await estado();
  const naPagina = (x, y, cam) => ({
    x: canvas.left + (x - cam.scrollX - canvas.width / 2) * cam.zoom + canvas.width / 2,
    y: canvas.top + (y - cam.scrollY - canvas.height / 2) * cam.zoom + canvas.height / 2,
  });
  const c = cabras(s).map((u) => ({ x: (u.gx + 0.5) * TILE_PX, y: (u.gy + 0.5) * TILE_PX }));
  const a = naPagina(Math.min(...c.map((p) => p.x)) - TILE_PX, Math.min(...c.map((p) => p.y)) - TILE_PX, s.camera);
  const b = naPagina(Math.max(...c.map((p) => p.x)) + TILE_PX, Math.max(...c.map((p) => p.y)) + TILE_PX, s.camera);
  await page.keyboard.press('p');
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(250);
  await page.keyboard.press('p');
  await page.waitForTimeout(250);
  s = await estado();
  const barra = await page.evaluate(() => {
    const raiz = window.document.querySelector('#barra-da-tropa');
    if (raiz === null) return null;
    return { visivel: !raiz.hidden, retratos: raiz.querySelectorAll('.retrato:not(.mais)').length, mais: raiz.querySelectorAll('.retrato.mais').length };
  });
  afirmar(barra !== null && barra.visivel && barra.retratos > 0, `a barra da tropa aparece na campanha: ${JSON.stringify(barra)} (selecionados ${s.selecaoMilitar.length})`);
  console.log(`I-TELA-PREMIUM-LIGADO-POR-PADRAO: ${s.selecaoMilitar.length} selecionados, ${JSON.stringify(barra)}`);
  await capturar('campanha-tropa-premium');
}

module.exports = { roteiro };
