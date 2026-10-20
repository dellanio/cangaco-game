'use strict';

// J-SAVE-GRAVACAO-E-HASH (aceite 7) — no jogo, com o relogio correndo: uma planta posta pela UI e uma rua arrastada;
// 50+ ticks depois, a gravacao da pagina (`window.__cangaco.gravacao()`) e reproduzida no Node (`reproduzir`) e o hash
// do tick atual confere com o calculado na pagina (`window.__cangaco.hashDoEstado()`). Os cliques despausam
// (CLAUDE.md §8): a planta e o arrasto rodam com o laco real.

const { createServer } = require('vite');
const { retanguloDoCanvas } = require('./_canvas');
const { aneisEmVolta, lotePelaPlanta } = require('./_lote-pela-planta');
const economia = require('../../data/economy.json');
const terreno = require('../../data/terrain.json');
const { predios } = require('../../data/buildings.json');

const defDe = (id) => predios.find((p) => p.id === id);

async function roteiro({ page, capturar, estado, afirmar }) {
  const canvas = await retanguloDoCanvas(page);
  const px = terreno.tile_px;
  const esperarFrame = () => page.waitForTimeout(200);
  const pontoDoTile = async (gx, gy) => {
    const { camera } = await estado();
    return { x: canvas.left + gx * px + px / 2 - camera.scrollX, y: canvas.top + gy * px + px / 2 - camera.scrollY };
  };
  const armazem = economia.estadoInicial.predios.find((p) => p.id === 'storehouse');
  const [larg, alt] = defDe('storehouse').tamanho;

  await page.keyboard.press('p'); // despausa: o laco real roda de agora em diante

  // 1. uma planta de pedreira perto do armazem
  const id = 'quarry';
  await page.click(`[data-predio="${id}"]`);
  await esperarFrame();
  const [larguraDoPredio] = defDe(id).tamanho;
  const { escolhido } = await lotePelaPlanta({
    page, estado, canvas, tilePx: px, esperar: esperarFrame,
    candidatos: aneisEmVolta({ gx: armazem.gx, gy: armazem.gy }, 8).map((t) => [t, { gx: t.gx + larguraDoPredio + 1, gy: t.gy }]),
  });
  afirmar(escolhido !== null, 'a planta deveria aprovar um lote perto do armazem');
  const lote = await pontoDoTile(escolhido[0].gx, escolhido[0].gy);
  await page.mouse.move(lote.x, lote.y);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await esperarFrame();

  // 2. uma rua de tres tiles abaixo da porta do armazem
  const de = await pontoDoTile(armazem.gx + Math.floor(larg / 2), armazem.gy + alt + 1);
  await page.click('[data-ferramenta="estrada"]');
  await esperarFrame();
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(de.x + 2 * px, de.y, { steps: 6 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.keyboard.press('Escape');

  // 3. deixa o laco rodar pelo menos 50 ticks, depois pausa para o tick parar
  const t0 = JSON.parse(await page.evaluate(() => window.__cangacoPartida.estadoSerializado())).tick;
  let t = t0;
  for (let n = 0; n < 100 && t - t0 < 50; n += 1) {
    await page.waitForTimeout(100);
    t = JSON.parse(await page.evaluate(() => window.__cangacoPartida.estadoSerializado())).tick;
  }
  await page.keyboard.press('p');
  await esperarFrame();
  afirmar(t - t0 >= 50, `deveriam ter corrido 50 ticks despausado, correram ${t - t0}`);

  // 4. a gravacao e o hash da pagina, no mesmo tick
  const lido = await page.evaluate(() => ({
    gravacao: window.__cangaco.gravacao(),
    hash: window.__cangaco.hashDoEstado(),
    tick: JSON.parse(window.__cangacoPartida.estadoSerializado()).tick,
  }));
  const gravacao = JSON.parse(lido.gravacao);
  afirmar(gravacao !== null && gravacao.entradas.length >= 2, `a gravacao deveria ter a planta e a rua: ${gravacao && gravacao.entradas.length} entradas`);
  const tipos = gravacao.entradas.flatMap((e) => e.comandos.map((c) => c.type));
  afirmar(tipos.includes('PlaceBlueprint') && tipos.includes('PlaceRoad'), `comandos gravados: ${tipos.join(',')}`);

  // 5. reproduz no Node e confere
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent' });
  try {
    const { reproduzir } = await server.ssrLoadModule('/src/gravacao.ts');
    const { hashDoEstado } = await server.ssrLoadModule('/src/sim/hash-do-estado.ts');
    const fim = reproduzir(gravacao, { ateTick: lido.tick, aCadaTicks: 1000, aoCheckpoint: () => undefined });
    afirmar(fim.tick === lido.tick, `a reproducao parou no tick ${fim.tick}, a pagina estava no ${lido.tick}`);
    afirmar(hashDoEstado(fim) === lido.hash, `hash no Node ${hashDoEstado(fim)} != hash da pagina ${lido.hash} (tick ${lido.tick})`);
  } finally {
    await server.close();
  }
  await capturar('gravacao-conferida');
}

module.exports = { roteiro };
