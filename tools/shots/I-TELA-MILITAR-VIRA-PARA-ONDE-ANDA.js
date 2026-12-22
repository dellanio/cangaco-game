'use strict';
const { novaEscaramuca } = require('./_partida');
// I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA (aceite 3) — as cabras da escaramuca, viradas para o sul, recebem ordem de marchar
// 6 tiles ao norte e parar viradas para o sul (botao direito arrastado para baixo). Enquanto andam, a direcao desenhada
// e a do norte (antes: o sul, de costas); paradas, a do sul, a da formacao. Despausado, com mouse.down / 150 ms /
// mouse.up (§8). A direcao sai do debug (`unidadesRenderizadas`), nunca de pixel.
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

const TILE_PX = terreno.tile_px;
const LADO_DO_JOGADOR = 0;

async function roteiro({ page, capturar, estado, afirmar }) {
  const canvas = await retanguloDoCanvas(page);
  const esperarFrame = () => page.waitForTimeout(200);
  await esperarFrame();
  await novaEscaramuca(page);
  await esperarFrame();
  await page.keyboard.press('Escape');
  await esperarFrame();
  const cabras = (st) => st.unidadesRenderizadas.filter((u) => u.lado === LADO_DO_JOGADOR && u.tipo === 'militia');
  let s = await estado();
  const meio = {
    gx: Math.round(cabras(s).reduce((n, u) => n + u.gx, 0) / cabras(s).length),
    gy: Math.round(cabras(s).reduce((n, u) => n + u.gy, 0) / cabras(s).length),
  };
  await page.evaluate((c) => window.__cangaco.fixarCamera(c), {
    scrollX: Math.round((meio.gx + 0.5) * TILE_PX - canvas.width / 2),
    scrollY: Math.round((meio.gy - 3 + 0.5) * TILE_PX - canvas.height / 2),
  });
  await esperarFrame();
  s = await estado();
  const naPagina = (x, y, cam) => ({
    x: canvas.left + (x - cam.scrollX - canvas.width / 2) * cam.zoom + canvas.width / 2,
    y: canvas.top + (y - cam.scrollY - canvas.height / 2) * cam.zoom + canvas.height / 2,
  });
  const antes = cabras(s).map((u) => u.direcao);
  afirmar(antes.every((d) => d === 's'), `as cabras nascem viradas para o sul: ${antes}`);

  await page.keyboard.press('p'); // despausado (§8)
  // a caixa pega a tropa
  const centros = cabras(s).map((u) => ({ x: (u.gx + 0.5) * TILE_PX, y: (u.gy + 0.5) * TILE_PX }));
  const a = naPagina(Math.min(...centros.map((p) => p.x)) - TILE_PX, Math.min(...centros.map((p) => p.y)) - TILE_PX, s.camera);
  const b = naPagina(Math.max(...centros.map((p) => p.x)) + TILE_PX, Math.max(...centros.map((p) => p.y)) + TILE_PX, s.camera);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await esperarFrame();
  s = await estado();
  afirmar(s.selecaoMilitar.length === cabras(s).length, `a caixa pega as ${cabras(s).length} cabras: ${s.selecaoMilitar.length}`);

  // o botao direito 6 tiles ao norte, arrastado para baixo: param viradas para o sul
  const destino = naPagina((meio.gx + 0.5) * TILE_PX, (meio.gy - 6 + 0.5) * TILE_PX, s.camera);
  await page.mouse.move(destino.x, destino.y);
  await page.mouse.down({ button: 'right' });
  await page.waitForTimeout(150);
  await page.mouse.move(destino.x, destino.y + 3 * TILE_PX * s.camera.zoom, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up({ button: 'right' });

  // na marcha: quem SOBE (o gy desenhado diminuiu desde a amostra anterior) nunca aparece virado para o sul. A tropa
  // tambem anda de lado para entrar na formacao; o que este roteiro mede e o andar de costas.
  // de costas e olhar para o sul subindo (antes desta feature, todo quadro de marcha era assim). As diagonais do sul
  // aparecem no giro suave do corpo (um octante por `passoDaViradaTicks`), de sul a norte, e nao contam
  const SUL = ['s'];
  const anterior = new Map();
  let subindo = 0;
  const deCostas = [];
  let capturou = false;
  for (let i = 0; i < 60; i += 1) {
    await page.waitForTimeout(120);
    s = await estado();
    const andando = cabras(s).filter((u) => u.animacao === 'andar');
    for (const u of cabras(s)) {
      const antes = anterior.get(u.id);
      if (antes !== undefined && u.animacao === 'andar' && u.gyDesenhado < antes - 0.05) {
        subindo += 1;
        if (SUL.includes(u.direcao)) deCostas.push(`${u.id}:${u.direcao}`);
      }
      anterior.set(u.id, u.gyDesenhado);
    }
    if (!capturou && andando.length >= cabras(s).length / 2) {
      await capturar('marchando-para-o-norte');
      capturou = true;
    }
    if (subindo > 0 && andando.length === 0) break;
  }
  afirmar(capturou, 'capturou a tropa marchando');
  afirmar(subindo > 50, `houve amostras de cabra subindo: ${subindo}`);
  afirmar(deCostas.length === 0, `nenhuma cabra sobe virada para o sul (de costas): ${deCostas.length} de ${subindo} (${deCostas.slice(0, 5)})`);

  // paradas: a formacao, virada para o sul
  for (let i = 0; i < 80 && cabras(await estado()).some((u) => u.fsm !== 'ocioso'); i += 1) await page.waitForTimeout(250);
  // a camera no destino: fora da vista o desenho nao atualiza a animacao (de proposito), e a parte da tropa que subiu
  // alem da borda ficaria com o ultimo quadro de marcha
  await page.evaluate((c) => window.__cangaco.fixarCamera(c), {
    scrollX: Math.round((meio.gx + 0.5) * TILE_PX - canvas.width / 2),
    scrollY: Math.round((meio.gy - 6 + 0.5) * TILE_PX - canvas.height / 2),
  });
  // a virada do desenho e suave (um octante por `passoDaViradaTicks`): de norte a sul sao quatro passos. Ela so anda quando
  // a tela desenha, e maquina carregada desenha pouco: espera-se pela virada, com limite (K-ENTREGA-ROTEIROS-DA-BATALHA)
  s = await estado();
  for (let i = 0; i < 60 && cabras(s).some((u) => u.direcao !== 's'); i += 1) {
    await page.waitForTimeout(250);
    s = await estado();
  }
  await page.keyboard.press('p');
  const depois = cabras(s).map((u) => u.direcao);
  afirmar(depois.every((d) => d === 's'), `paradas, viradas para o sul (a formacao): ${cabras(s).map((u) => `${u.direcao}:${u.fsm}:${u.animacao}@${u.gx},${u.gy}`)}`);
  await capturar('paradas-viradas-ao-sul');
  console.log(`I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA: ${JSON.stringify({ subindo, deCostas: deCostas.length })}`);
}

module.exports = { roteiro };
