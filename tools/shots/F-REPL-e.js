'use strict';
const { carregarGaveta } = require('./_partida');
// Roteiro da F-REPL-e — OS ESTADOS DA ARVORE NA TELA.
//
// Carrega pelo botao "carregar" (F23b) a partida que `tests/F-REPL-e-arvore.test.ts`
// grava no tick em que o lenhador acabou de replantar um toco, centra no tile a
// zoom 2 e anda o relogio (`__cangaco.avancar`) ate cada fronteira que o teste
// gravou em `test-output/F-REPL-e.json`: muda -> crescendo_1 -> crescendo_2 -> adulta.
// Em cada uma afirma o estado que o sprite desenhou e que o placeholder (sem PNG do
// estado) cresce; na adulta, o tile sai do crescimento e o sprite continua em pe.
const { readFileSync, existsSync } = require('node:fs');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');
const manifesto = require('../../assets/manifest.json');

const TILE_PX = terreno.tile_px;
const ZOOM_DA_ARVORE = 2;
const CHAVE_DO_SAVE = 'cangaco:partida'; // src/arquivo-da-partida.ts

async function roteiro(ctx) {
  const { page, capturar, estado, afirmar } = ctx;
  const evidencia = ctx.evidencia ?? 'F-REPL-e';
  const canvas = await retanguloDoCanvas(page);
  const esperarFrame = () => page.waitForTimeout(200); // __cangaco sai no POST_RENDER
  const avancar = (n) => page.evaluate((k) => window.__cangaco.avancar(k), n);

  async function centrarNoEixo(alvoEmTiles, eixo) {
    { // D-TELA-CAPTURA-DETERMINISTICA: a camera vai exata pela ponte (harness), e nao por setas no tempo de parede
      const vao = eixo === 'x' ? canvas.width : canvas.height;
      const alvo = alvoEmTiles * TILE_PX - vao / 2;
      await page.evaluate(([e, v]) => window.__cangaco.fixarCamera(e === 'x' ? { scrollX: v } : { scrollY: v }), [eixo, alvo]);
      await page.waitForTimeout(200); // o quadro seguinte publica a camera nova na ponte
    }
    const vao = eixo === 'x' ? canvas.width : canvas.height;
    const alvo = alvoEmTiles * TILE_PX - vao / 2;
    const [mais, menos] = eixo === 'x' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowDown', 'ArrowUp'];
    for (let i = 0; i < 120; i += 1) {
      const { camera } = await estado();
      const delta = alvo - (eixo === 'x' ? camera.scrollX : camera.scrollY);
      if (Math.abs(delta) < TILE_PX / 2) return;
      await page.keyboard.down(delta > 0 ? mais : menos);
      await page.waitForTimeout(Math.abs(delta) > 8 * TILE_PX ? 400 : 60);
      await page.keyboard.up(delta > 0 ? mais : menos);
      await esperarFrame();
    }
  }
  /** A roda, com o cursor no meio do canvas: o centro da vista nao anda. */
  async function zoomPara(nivel) {
    await page.mouse.move(canvas.left + canvas.width / 2, canvas.top + canvas.height / 2);
    for (let i = 0; i < 10; i += 1) {
      const { camera } = await estado();
      if (camera.zoom === nivel) return;
      await page.mouse.wheel(0, camera.zoom > nivel ? +200 : -200);
      await esperarFrame();
    }
    afirmar((await estado()).camera.zoom === nivel, `a camera deveria chegar a ${nivel}`);
  }

  for (const arquivo of [`test-output/${evidencia}.save.txt`, `test-output/${evidencia}.json`]) {
    afirmar(existsSync(arquivo), `${arquivo} nao existe: rode \`npm run test\` antes`);
  }
  const plano = JSON.parse(readFileSync(`test-output/${evidencia}.json`, 'utf8'));
  await page.evaluate(([k, v]) => window.localStorage.setItem(k, v), [CHAVE_DO_SAVE, readFileSync(`test-output/${evidencia}.save.txt`, 'utf8')]);
  await esperarFrame();
  await carregarGaveta(page);
  await esperarFrame();
  await page.keyboard.press('Escape');
  await esperarFrame();

  let s = await estado();
  afirmar(s.tick === plano.tick, `a partida carregada deveria estar no tick ${plano.tick}, veio ${s.tick}`);
  const [gx, gy] = plano.tile.split(',').map(Number);
  await zoomPara(terreno.zoom.inicial);
  await centrarNoEixo(gx + 0.5, 'x');
  await centrarNoEixo(gy + 0.5, 'y');
  // A muda no zoom em que o jogador joga (pedido do operador, 2026-09-28: "meça no zoom
  // 1 antes de eu decidir"). A captura e a evidencia; a medida em px vai no PROGRESS.
  s = await estado();
  afirmar(s.camera.zoom === 1, `a muda se mede no zoom 1, a camera esta em ${s.camera.zoom}`);
  afirmar(s.crescimentoDasArvores[plano.tile]?.estado === 'muda', `t${s.tick}: o tile ${plano.tile} deveria estar em muda`);
  await capturar('muda-no-zoom-1');
  await zoomPara(ZOOM_DA_ARVORE);

  let escalaAnterior = 0;
  for (const { estado: esperado, desde } of plano.fronteiras) {
    s = await estado();
    if (desde > s.tick) await avancar(desde - s.tick);
    await esperarFrame();
    s = await estado();
    const desenhado = s.crescimentoDasArvores[plano.tile];
    afirmar(desenhado !== undefined, `t${s.tick}: o tile ${plano.tile} deveria estar crescendo`);
    afirmar(desenhado.estado === esperado, `t${s.tick}: o sprite deveria desenhar '${esperado}', desenhou '${desenhado.estado}'`);
    const arquivo = manifesto.assets.find(a => a.id === 'tree' && a.tipo === 'vegetacao').estados[esperado];
    const comArte = desenhado.especie === 'presente' && typeof arquivo === 'string' && existsSync(`assets/${arquivo}`);
    afirmar(desenhado.fonte === (comArte ? 'png' : 'placeholder'), `'${esperado}': fonte ${desenhado.fonte}, PNG disponivel=${comArte}`);
    if (comArte) afirmar(desenhado.escala === 1, `'${esperado}': PNG usa porte proprio, escala=${desenhado.escala}`);
    else {
      afirmar(desenhado.escala > escalaAnterior && desenhado.escala < 1, `'${esperado}': a escala ${desenhado.escala} deveria crescer e ficar abaixo da adulta`);
      escalaAnterior = desenhado.escala;
    }
    await capturar(esperado);
  }

  s = await estado();
  const vegetacaoAntes = s.vegetacaoRenderizada;
  await avancar(plano.adultaEm - s.tick);
  await esperarFrame();
  s = await estado();
  afirmar(s.crescimentoDasArvores[plano.tile] === undefined, `t${s.tick}: a adulta deveria sair do crescimento`);
  // I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO: no jogo o lenhador pode plantar outra muda em chao limpo enquanto
  // isto avanca; a conta e que nenhuma sumiu (a adulta continua em pe), e nao que nenhuma nasceu
  afirmar(s.vegetacaoRenderizada >= vegetacaoAntes, `t${s.tick}: a adulta continua em pe (${vegetacaoAntes} -> ${s.vegetacaoRenderizada} sprites)`);
  await capturar('adulta');
}

module.exports = { roteiro };
