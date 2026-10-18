'use strict';
// I-ARTE-ENFEITES-NOVOS-NA-FASE-1 (aceite 3) — na fase 1, sem nevoa: os quatro enfeites novos desenhados (os potes e a
// caveira no mourao em todo sitio, o cupinzeiro e a galhada soltos); no jogo livre, nenhum deles. Capturas de um sitio
// e de um cupinzeiro, no zoom 2.
const { writeFileSync } = require('node:fs');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

const NOVOS = ['termite_mound', 'dry_branches', 'clay_pots', 'ox_skull_post'];

async function roteiro({ page, capturar, estado, afirmar }) {
  const abrir = async (busca) => {
    const url = new URL(page.url());
    url.search = busca;
    await page.goto(url.href);
    await page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto));
    await page.waitForTimeout(400);
  };
  await abrir('?pausado&semNevoa&livre');
  const noLivre = (await estado()).enfeitesPorTipo;
  afirmar(NOVOS.every((id) => !(id in noLivre)), `no jogo livre, nenhum dos novos: ${JSON.stringify(noLivre)}`);

  await abrir('?pausado&semNevoa&campanha=fase-01-pianco');
  const naFase = (await estado()).enfeitesPorTipo;
  for (const id of NOVOS) afirmar((naFase[id] ?? 0) > 0, `na fase 1, ${id} desenhado: ${JSON.stringify(naFase)}`);
  afirmar(naFase.clay_pots === naFase.ox_cart && naFase.ox_skull_post === naFase.ox_cart, `os de sitio, um por sitio: ${JSON.stringify(naFase)}`);

  const canvas = await retanguloDoCanvas(page);
  await page.mouse.move(canvas.left + canvas.width / 2, canvas.top + canvas.height / 2);
  for (let n = 0; n < 10 && (await estado()).camera.zoom !== 2; n++) { await page.mouse.wheel(0, -200); await page.waitForTimeout(200); }
  const centrar = async (t) => {
    await page.evaluate((c) => window.__cangaco.fixarCamera(c), { scrollX: Math.round((t.gx + 0.5) * terreno.tile_px - canvas.width / 2), scrollY: Math.round((t.gy + 0.5) * terreno.tile_px - canvas.height / 2) });
    await page.waitForTimeout(400);
  };
  const potes = await page.evaluate(() => window.__cangaco.enfeitesDesenhadosEm?.('clay_pots')?.[0] ?? null);
  afirmar(potes !== null, 'a ponte da o tile dos potes');
  await centrar({ gx: potes.gx + 3, gy: potes.gy });
  await capturar('sitio-com-os-novos');
  const cupim = await page.evaluate(() => window.__cangaco.enfeitesDesenhadosEm?.('termite_mound')?.[0] ?? null);
  afirmar(cupim !== null, 'a ponte da o tile de um cupinzeiro');
  await centrar(cupim);
  await capturar('cupinzeiro');
  await page.keyboard.press('p'); await page.waitForTimeout(400); await page.keyboard.press('p'); await page.waitForTimeout(150);
  writeFileSync('test-output/I-ARTE-ENFEITES-NOVOS-NA-FASE-1.json', JSON.stringify({ noLivre, naFase, potes, cupim }, null, 2));
}

module.exports = { roteiro };
