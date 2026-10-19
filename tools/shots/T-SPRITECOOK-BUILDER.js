'use strict';
const { carregarGaveta } = require('./_partida');
// T-SPRITECOOK-BUILDER (teste da branch teste-spritecook) — o builder (laborer) em pixel art do SpriteCook
// no jogo, ao lado do serf pintado: seis unidades paradas em fila (builder, serf, builder, serf, ...) no zoom 2,
// e depois um builder andando, com o jogo despausado. Afirma que os quadros em tela vem do atlas do obreiro.
const { readFileSync, writeFileSync } = require('node:fs');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

async function roteiro({ page, capturar, estado, afirmar }) {
  const salvo = JSON.parse(readFileSync('saves/teste-operador-vila-pronta.txt', 'utf8'));
  const unidades = salvo.estado.unidades;
  const modelo = unidades.porId['u7'];
  const tipos = ['laborer', 'serf', 'laborer', 'serf', 'laborer', 'serf'];
  const fila = tipos.map((tipo, i) => {
    const id = `sc-fila-${i}`;
    unidades.porId[id] = { ...modelo, id, tipo, gx: modelo.gx + 1 + i };
    unidades.ordem.push(id);
    return id;
  });
  await page.evaluate((s) => window.localStorage.setItem('cangaco:partida', s), JSON.stringify(salvo));
  await carregarGaveta(page);
  await page.keyboard.press('Escape');
  const canvas = await retanguloDoCanvas(page);
  await page.mouse.move(canvas.left + canvas.width / 2, canvas.top + canvas.height / 2);
  for (let n = 0; n < 10 && (await estado()).camera.zoom !== 2; n++) {
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(200);
  }
  await page.evaluate((s) => window.__cangaco.fixarCamera(s), {
    scrollX: Math.round((modelo.gx + 3.5) * terreno.tile_px - canvas.width * 0.62),
    scrollY: Math.round((modelo.gy + 0.5) * terreno.tile_px - canvas.height / 2),
  });
  await page.waitForFunction((lista) => lista.every((id) => window.__cangaco.unidadesRenderizadas.find((u) => u.id === id)?.frame), fila);
  await capturar('fila-parada');
  // segue um builder que anda: centro um pouco a direita da barra lateral
  async function seguir() {
    const alvo = (await estado()).unidadesRenderizadas.find((u) => u.tipo === 'laborer' && u.animacao === 'andar');
    if (!alvo) return null;
    await page.evaluate((s) => window.__cangaco.fixarCamera(s), {
      scrollX: Math.round((alvo.gxDesenhado + 0.5) * terreno.tile_px - canvas.width * 0.62),
      scrollY: Math.round((alvo.gyDesenhado + 0.5) * terreno.tile_px - canvas.height / 2),
    });
    return alvo;
  }
  const atlas = JSON.parse(readFileSync('assets/sprites/units/laborer/laborer.json', 'utf8'));
  const vistos = new Set();
  await page.keyboard.press('p');
  for (let n = 0; n < 40; n++) {
    for (const u of (await estado()).unidadesRenderizadas.filter((x) => x.tipo === 'laborer')) if (u.frame) vistos.add(u.frame);
    if (n % 2 === 0) await seguir();
    if (n === 8) await capturar('andando-a');
    if (n === 20) await capturar('andando-b');
    await page.waitForTimeout(250);
  }
  await page.keyboard.press('p');
  await page.waitForTimeout(150);
  const quadros = [...vistos].sort();
  afirmar(quadros.length > 0 && quadros.every((f) => f in atlas.frames), `todo quadro em tela esta no atlas: ${quadros.length} quadros`);
  afirmar(quadros.some((f) => f.startsWith('laborer/andar/')), 'o builder andou (quadros de andar em tela)');
  writeFileSync('test-output/T-SPRITECOOK-BUILDER.json', JSON.stringify(quadros, null, 2));
}

module.exports = { roteiro };
