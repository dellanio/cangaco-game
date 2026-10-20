'use strict';
const { carregarGaveta } = require('./_partida');
// I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO (aceite 6) — a mata nova em volta da casa do lenhador: o save que o
// teste grava (12 000 ticks de um lenhador sem arvore ao alcance) e carregado pela gaveta; cada muda plantada aparece
// desenhada (a que cresce, como juazeiro no estagio dela), e a captura e no zoom 0,5, centrada na casa.
const { readFileSync, existsSync } = require('node:fs');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

async function roteiro({ page, capturar, estado, afirmar }) {
  const arquivo = 'test-output/I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO.save.txt';
  afirmar(existsSync(arquivo), `${arquivo} nao existe: rode o teste antes`);
  const { w1, plantados } = JSON.parse(readFileSync('test-output/I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO-w1.json', 'utf8'));
  await page.evaluate((s) => window.localStorage.setItem('cangaco:partida', s), readFileSync(arquivo, 'utf8'));
  await carregarGaveta(page);
  await page.keyboard.press('Escape');
  const canvas = await retanguloDoCanvas(page);
  await page.mouse.move(canvas.left + canvas.width / 2, canvas.top + canvas.height / 2);
  // zoom 0,5: as mudas cobrem o alcance de 12 tiles em volta da casa
  for (let n = 0; n < 10 && (await estado()).camera.zoom !== 0.5; n++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(200); }
  await page.evaluate((c) => window.__cangaco.fixarCamera(c), {
    scrollX: Math.round((w1.gx + 1) * terreno.tile_px - canvas.width / 2),
    scrollY: Math.round((w1.gy + 1) * terreno.tile_px - canvas.height / 2),
  });
  await page.waitForTimeout(500);
  const s = await estado();
  const crescendo = Object.entries(s.crescimentoDasArvores).filter(([k]) => plantados.includes(k));
  afirmar(crescendo.every(([, c]) => c.especie === 'presente' && c.fonte === 'png'), `as mudas sao juazeiro com arte: ${JSON.stringify(crescendo)}`);
  afirmar(plantados.length > 3, `o teste plantou: ${plantados.length}`);
  // um passo despausado (§8), e pausa de novo
  await page.keyboard.press('p'); await page.waitForTimeout(300); await page.keyboard.press('p'); await page.waitForTimeout(200);
  await capturar('mata-nova');
  console.log(`I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO: ${plantados.length} plantadas, ${crescendo.length} crescendo na tela`);
}

module.exports = { roteiro };
