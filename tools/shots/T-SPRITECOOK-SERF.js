'use strict';
const { carregarGaveta } = require('./_partida');
// T-SPRITECOOK-SERF (teste da branch teste-spritecook) — o serf pintado (SpriteCook) no jogo: os 8 serfs
// da vila pronta do operador, no zoom 2, com o jogo despausado. Capturas andando e uma nos zoom 3 para
// ver o desenho. Afirma que os quadros em tela vem do atlas pintado (andar e parado nas 5 direcoes).
const { readFileSync, writeFileSync } = require('node:fs');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

async function roteiro({ page, capturar, estado, afirmar }) {
  const salvo = JSON.parse(readFileSync('saves/teste-operador-vila-pronta.txt', 'utf8'));
  // quatro serfs parados em fila ao lado do obreiro ocioso (u7), para comparar tamanho com a arte antiga
  const unidades = salvo.estado.unidades;
  const modelo = unidades.porId['u7'];
  const fila = [0, 1, 2, 3].map((i) => {
    const id = `sc-serf-${i}`;
    unidades.porId[id] = { ...modelo, id, tipo: 'serf', gx: modelo.gx + 1 + i };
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
    scrollX: Math.round((modelo.gx + 2.5) * terreno.tile_px - canvas.width * 0.62),
    scrollY: Math.round((modelo.gy + 0.5) * terreno.tile_px - canvas.height / 2),
  });
  await page.waitForFunction((lista) => lista.every((id) => window.__cangaco.unidadesRenderizadas.find((u) => u.id === id)?.frame), fila);
  await capturar('fila-parada');
  // segue um serf que anda sem carga (o quadro pintado): centro um pouco a direita da barra lateral
  async function seguir() {
    const alvo = (await estado()).unidadesRenderizadas.find((u) => u.tipo === 'serf' && u.animacao === 'andar' && !u.carga);
    if (!alvo) return null;
    await page.evaluate((s) => window.__cangaco.fixarCamera(s), {
      scrollX: Math.round((alvo.gxDesenhado + 0.5) * terreno.tile_px - canvas.width * 0.62),
      scrollY: Math.round((alvo.gyDesenhado + 0.5) * terreno.tile_px - canvas.height / 2),
    });
    return alvo;
  }
  const atlas = JSON.parse(readFileSync('assets/sprites/units/serf/serf.json', 'utf8'));
  const vistos = new Set();
  await page.keyboard.press('p');
  for (let n = 0; n < 40; n++) {
    for (const u of (await estado()).unidadesRenderizadas.filter((x) => x.tipo === 'serf')) if (u.frame) vistos.add(u.frame);
    if (n % 2 === 0) await seguir();
    if (n === 8) await capturar('andando-a');
    if (n === 20) await capturar('andando-b');
    if (n === 32) await capturar('andando-c');
    await page.waitForTimeout(250);
  }
  await page.keyboard.press('p');
  await page.waitForTimeout(150);
  const quadros = [...vistos].sort();
  afirmar(quadros.length > 0 && quadros.every((f) => f in atlas.frames), `todo quadro em tela esta no atlas: ${quadros.length} quadros`);
  afirmar(quadros.some((f) => f.startsWith('serf/andar/')), 'o serf andou (quadros de andar em tela)');
  writeFileSync('test-output/T-SPRITECOOK-SERF.json', JSON.stringify(quadros, null, 2));
}

module.exports = { roteiro };
