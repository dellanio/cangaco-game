'use strict';

// I-TELA-DESFAZER-RUA-E-OBRA (aceites 2 e 3) — o botao do Desfazer se chama "Desfazer", e o arrasto dele sobre uma obra
// recem posta e o armazem pronto ao lado tira a obra do estado e deixa o armazem. O arrasto roda despausado e segura o
// botao (CLAUDE.md §8).

const { retanguloDoCanvas, arrastarDentroDoCanvas } = require('./_canvas');
const { aneisEmVolta, lotePelaPlanta } = require('./_lote-pela-planta');
const economia = require('../../data/economy.json');
const { predios } = require('../../data/buildings.json');

const TILE_PX = 64;
const defDe = (id) => predios.find((p) => p.id === id);

async function roteiro({ page, capturar, estado, afirmar }) {
  const canvas = await retanguloDoCanvas(page);
  const esperarFrame = () => page.waitForTimeout(200);
  const avancar = (n) => page.evaluate((k) => window.__cangaco.avancar(k), n);
  async function pontoDoTile(gx, gy) {
    const { camera } = await estado();
    const x = canvas.left + gx * TILE_PX + TILE_PX / 2 - camera.scrollX;
    const y = canvas.top + gy * TILE_PX + TILE_PX / 2 - camera.scrollY;
    afirmar(x > canvas.left && x < canvas.right && y > canvas.top && y < canvas.bottom, `o tile (${gx},${gy}) visivel`);
    return { x, y };
  }

  // aceite 2: o rotulo do botao
  const rotulo = (await page.textContent('[data-ferramenta="demolir-estrada"]')).trim();
  afirmar(rotulo === 'Desfazer', `o botao deveria dizer "Desfazer", veio "${rotulo}"`);

  // 1. uma obra de pedreira ao lado do armazem do cenario, posta pela planta (como na F07)
  const inicio = await estado();
  const id = 'quarry';
  await page.click(`[data-predio="${id}"]`);
  await esperarFrame();
  const armazem = economia.estadoInicial.predios.find((p) => p.id === 'storehouse');
  const [larguraDoPredio] = defDe(id).tamanho;
  const { escolhido } = await lotePelaPlanta({
    page, estado, canvas, tilePx: TILE_PX, esperar: esperarFrame,
    candidatos: aneisEmVolta({ gx: armazem.gx, gy: armazem.gy }, 8).map((t) => [t, { gx: t.gx + larguraDoPredio + 1, gy: t.gy }]),
  });
  afirmar(escolhido !== null, 'a planta deveria aprovar um lote perto do armazem');
  const lote = escolhido[0];
  const pontoDoLote = await pontoDoTile(lote.gx, lote.gy);
  await page.mouse.click(pontoDoLote.x, pontoDoLote.y);
  await avancar(1);
  await esperarFrame();
  let s = await estado();
  afirmar(s.obrasRenderizadas === 1, `deveria haver 1 obra, veio ${s.obrasRenderizadas}`);
  const obra = Object.entries(s.prediosDoEstado).find(([, p]) => p.estado === 'obra');
  afirmar(obra !== undefined, 'a obra esta no estado');
  await page.keyboard.press('Escape');
  await esperarFrame();
  await capturar('obra-posta');

  // 2. o Desfazer arrastado da obra ate o armazem, despausado
  await page.click('[data-ferramenta="demolir-estrada"]');
  await esperarFrame();
  const pontoDoArmazem = await pontoDoTile(armazem.gx, armazem.gy);
  await page.keyboard.press('p');
  await arrastarDentroDoCanvas(page, canvas, [pontoDoLote, pontoDoArmazem], { soltar: false });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.keyboard.press('p');
  await esperarFrame();
  s = await estado();
  afirmar(!(obra[0] in s.prediosDoEstado), `a obra ${obra[0]} deveria ter saido do estado`);
  afirmar(s.obrasRenderizadas === 0, `nao deveria haver obra desenhada, veio ${s.obrasRenderizadas}`);
  afirmar(s.prediosRenderizados === inicio.prediosRenderizados, `o armazem e o resto ficam: ${s.prediosRenderizados} de ${inicio.prediosRenderizados}`);
  afirmar(Object.values(s.prediosDoEstado).some((p) => p.tipo === 'storehouse' && p.estado === 'completo'), 'o armazem pronto continua');
  await capturar('obra-desfeita');
}

module.exports = { roteiro };
