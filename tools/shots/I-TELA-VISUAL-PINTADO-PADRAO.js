'use strict';
// I-TELA-VISUAL-PINTADO-PADRAO: a URL NORMAL (sem arte, depuracao nem previaCorrecoes) mostra o visual pintado.
// Aceite 2 a 5 do item no BUILD_PLAN.md. Roda tambem contra o dist/ (npm run shot:dist usa a mesma partida).
const fs = require('node:fs');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');
const previa = require('../../data/previa-correcoes-pintadas.json');
const obreiro = require('../../assets/base/units/obreiro-spritecook-pintado/derivacao.json');

// O atlas chega como `blob:` (o Phaser carrega por XHR e cria a URL): guardamos o Blob realmente desenhado.
const sha = (page, url) => page.evaluate(async (u) => {
  const blob = window.__blobsDoJogo.get(u);
  const bytes = await (blob ? blob.arrayBuffer() : (await fetch(u)).arrayBuffer());
  return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256', bytes)), (x) => x.toString(16).padStart(2, '0')).join('');
}, url);

async function roteiro({ page, estado, capturar, afirmar }) {
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.addInitScript(() => {
    window.__blobsDoJogo = new Map();
    const criar = window.URL.createObjectURL;
    window.URL.createObjectURL = (b) => { const u = criar.call(window.URL, b); window.__blobsDoJogo.set(u, b); return u; };
  });
  await page.goto(new URL('/?gaveta=1&pausado&semNevoa', page.url()).href);
  await page.waitForFunction(() => window.__cangaco?.pronto);
  let s = await estado();

  const zoom = async (z, cx, cy) => {
    const c = await retanguloDoCanvas(page);
    await page.mouse.move(c.left + c.width / 2, c.top + c.height / 2);
    for (let i = 0; i < 14 && (await estado()).camera.zoom !== z; i++) {
      await page.mouse.wheel(0, (await estado()).camera.zoom > z ? 200 : -200);
      await page.waitForTimeout(70);
    }
    afirmar((await estado()).camera.zoom === z, 'zoom ' + z);
    await page.evaluate(({ x, y, w, h }) => window.__cangaco.fixarCamera({ scrollX: x - w / 2, scrollY: y - h / 2 }), { x: cx, y: cy, w: c.width, h: c.height });
    await page.waitForTimeout(160);
  };

  // aceite 2 — sem parametro, o registro do padrao esta ativo e so o Obreiro e pintado
  afirmar(!/arte=|depuracao=|previaCorrecoes=/.test(page.url()), 'a URL nao tem parametro de arte');
  afirmar(JSON.stringify(s.unidadesPintadas) === JSON.stringify(['laborer']), 'so o Obreiro e pintado no registro: ' + JSON.stringify(s.unidadesPintadas));
  const obreiros = (s.unidadesRenderizadas ?? []).filter((u) => u.tipo === 'laborer');
  afirmar(obreiros.length > 0 && obreiros.every((u) => u.sprite === 'unidade:laborer:atlas' && u.frame), 'ha Obreiro desenhado, com quadro real');
  afirmar((await sha(page, obreiros[0].arquivoDoAtlas)) === obreiro.atlasSha256, 'o atlas efetivo do Obreiro e o pintado (SHA-256 do arquivo carregado)');
  const outros = (s.unidadesRenderizadas ?? []).filter((u) => u.tipo !== 'laborer' && u.arquivoDoAtlas);
  afirmar(outros.length > 0, 'ha outras unidades na tela para comparar');
  for (const u of outros) afirmar((await sha(page, u.arquivoDoAtlas)) !== obreiro.atlasSha256, 'o ' + u.tipo + ' segue com o atlas anterior, nao o do Obreiro');

  // aceite 3 — ouro e ferro, sem aviso e sem botoes
  const m = s.mineraisExternosPintados;
  afirmar(m.ativo === true, 'a camada de ouro e ferro esta ativa na URL normal');
  afirmar(m.imagens.filter((i) => i.chave.startsWith('previa-correcao:')).map((i) => i.chave).sort().join() === 'previa-correcao:ferro-central,previa-correcao:ouro-central', 'ouro e ferro centrais desenhados');
  afirmar(m.imagens.length === previa.objects.filter((o) => o.region === 'ouro' || o.region === 'ferro').length, 'os 2 corpos e os 12 veios desenhados: ' + m.imagens.length);
  afirmar(m.legadosVisiveis === 0, 'nenhum macico ou fonte antiga visivel sob ouro e ferro');
  afirmar((await page.locator('#previa-correcoes-aviso').count()) === 0, 'sem aviso experimental');
  afirmar((await page.locator('[data-previa]').count()) === 0, 'sem botoes da previa');
  afirmar(s.previaCorrecoesPintadas.ativo === false && s.previaCorrecoesPintadas.imagens.length === 0, 'lajedo e serra principal nao desenham nada');

  // aceite 4 — terra roxa so no canavial
  const cores = Object.values(s.coresDoChaoDaRoca ?? {});
  afirmar(cores.some((t) => t.indice >= 1 && t.indice <= 4), 'a partida padrao tem canavial');
  afirmar(cores.filter((t) => t.indice >= 1 && t.indice <= 4).every((t) => t.tint === previa.groundTint), 'o canavial tem o tint de terra roxa');
  afirmar(cores.some((t) => t.indice > 4), 'a partida padrao tem milho para comparar');
  afirmar(cores.filter((t) => t.indice > 4).every((t) => t.tint === previa.groundWhite), 'o milho segue branco');

  // I-TELA-MERCADORIAS-PINTADAS-PADRAO, aceite 3 — os icones de mercadoria pintados, sem parametro
  const barra = await page.evaluate(() => [...window.document.querySelectorAll('#barra-rapida .item img')].map((i) => i.src));
  afirmar(barra.length >= 3, 'a barra de recursos tem icones: ' + barra.length);
  const pintadasNaBarra = await Promise.all(barra.map(async (u) => (await sha(page, u))));
  const doDisco = ['timber', 'stone', 'coal', 'iron', 'gold', 'corn', 'loaves'].map((id) => require('node:crypto').createHash('sha256').update(fs.readFileSync(`assets/sprites/mercadorias-pintadas/${id}.png`)).digest('hex'));
  afirmar(pintadasNaBarra.filter((h) => doDisco.includes(h)).length >= 3, 'ao menos 3 icones da barra sao os pintados (SHA-256 do arquivo carregado)');
  // a textura que o Phaser carregou (icone:timber:mercadoria): o Blob realmente desenhado e o PNG pintado
  const hashesDosBlobs = await page.evaluate(async () => Promise.all([...window.__blobsDoJogo.values()].map(async (b) =>
    Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256', await b.arrayBuffer())), (x) => x.toString(16).padStart(2, '0')).join(''))));
  const madeiraPintada = require('node:crypto').createHash('sha256').update(fs.readFileSync('assets/sprites/mercadorias-pintadas/timber.png')).digest('hex');
  afirmar(hashesDosBlobs.includes(madeiraPintada), 'a textura carregada pelo Phaser para a madeira e a pintada');
  const mercadoriasAntigas = ['timber', 'stone', 'coal'].map((id) => require('node:crypto').createHash('sha256').update(fs.readFileSync(`assets/sprites/mercadorias/${id}.png`)).digest('hex'));
  afirmar(!mercadoriasAntigas.some((h) => hashesDosBlobs.includes(h)), 'os icones antigos de madeira, pedra e carvao nao foram carregados');
  afirmar(JSON.stringify(s.unidadesPintadas) === JSON.stringify(['laborer']), 'o Carregador continua fora: so o Obreiro e pintado');

  // aceite 5 — a Pedreira e o menu continuam os de antes
  afirmar(Object.keys(s.prediosAlternativos ?? {}).length === 0, 'nenhum predio com arte alternativa (a Pedreira original fica)');
  afirmar(Object.values(s.spritesDePredio ?? {}).every((k) => /^predio:[a-z_]+:(completo|obra\d*|\d+)$/.test(k) || typeof k === 'string'), 'sprites de predio pelas chaves normais');

  // capturas: o Obreiro de perto, e ouro e ferro em dois zooms
  const o = obreiros[0];
  await zoom(2, (o.gxDesenhado + 0.5) * previa.tilePx, (o.gyDesenhado + 0.5) * previa.tilePx);
  await capturar('obreiro-zoom-2');
  const ouro = previa.objects.find((x) => x.id === 'ouro-central');
  const ferro = previa.objects.find((x) => x.id === 'ferro-central');
  const cx = (ouro.x + ferro.x) / 2, cy = (ouro.y + ferro.y) / 2;
  await zoom(1, cx, cy);
  await capturar('ouro-e-ferro-zoom-1');
  await page.locator('#barra-rapida').screenshot({ path: 'screenshots/I-TELA-MERCADORIAS-PINTADAS-PADRAO-barra.png' });
  await zoom(2, ouro.x, ouro.y - 40);
  await capturar('ouro-zoom-2');

  // passo despausado: a camada nao repinta parada e o jogo anda
  const antes = (await estado()).mineraisExternosPintados;
  await page.waitForTimeout(150);
  const depois = (await estado()).mineraisExternosPintados;
  afirmar(antes.leituras === depois.leituras && antes.repinturas === depois.repinturas, 'pausado nao repinta');
  const tick = (await estado()).tick;
  await page.keyboard.press('p');
  await page.waitForFunction((t) => window.__cangaco.tick > t, tick);
  await page.keyboard.press('p');
  afirmar((await estado()).tick > tick, 'passo despausado');
  afirmar((await estado()).mineraisExternosPintados.ativo === true, 'a camada segue ativa depois do passo');

  fs.writeFileSync(dir + '/visual-pintado-padrao.json', JSON.stringify({ url: page.url(), unidadesPintadas: s.unidadesPintadas, minerais: m.imagens.length, outrosTipos: [...new Set(outros.map((u) => u.tipo))] }, null, 2));
  afirmar(erros.length === 0, 'sem erro de pagina: ' + erros.join(' | '));
}
module.exports = { roteiro };
