'use strict';
// K-TELA-FONTE-NAO-PRENDE-A-PAGINA — a fonte do titulo vem de fora, e o jogo nao pode esperar por ela. Cada pagina abre duas vezes:
// com a fonte respondendo (o titulo usa a fonte) e com a fonte que nunca responde (a partida abre e a barra aceita o clique).
const { URL } = require('node:url');
const { pontoParaApertar } = require('./_canvas');

const PAGINAS = ['/', '/three.html', '/sertao.html'];
const DE_FORA = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
/** So para o caso de travar (CLAUDE.md §8). */
const PRAZO_MS = 60_000;

/** `commit` e nao `load`: o que se mede e se a partida abre, e nao se o navegador deu a pagina por carregada. */
async function abriu(page, caminho) {
  await page.goto(`${new URL(page.url()).origin}${caminho}?livre&pausado`, { waitUntil: 'commit', timeout: PRAZO_MS });
  return page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto), null, { timeout: PRAZO_MS }).then(() => true, () => false);
}

/** §8 — com o jogo andando e o botao seguro por 150 ms. O sinal e o botao marcado, que as tres paginas mostram. */
async function plantaNaMao(page) {
  await page.keyboard.press('Escape');
  await page.keyboard.press('p');
  const p = await pontoParaApertar(page, '[data-predio="schoolhouse"]');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.keyboard.press('p');
  return page.getAttribute('[data-predio="schoolhouse"]', 'aria-pressed');
}

async function roteiro({ page, capturar, afirmar }) {
  for (const caminho of PAGINAS) {
    afirmar(await abriu(page, caminho), `${caminho}: abre com a fonte respondendo`);
    const comFonte = await page.waitForFunction(() => [...window.document.fonts].some((f) => /Alfa Slab One/.test(f.family) && f.status === 'loaded'), null, { timeout: PRAZO_MS }).then(() => true, () => false);
    afirmar(comFonte, `${caminho}: o titulo usa a Alfa Slab One quando ela chega`);
  }
  const presos = [];
  await page.route(DE_FORA, (rota) => { presos.push(rota.request().url()); return new Promise(() => undefined); });
  for (const caminho of PAGINAS) {
    presos.length = 0;
    const deu = await abriu(page, caminho);
    afirmar(deu, `${caminho}: abre com a fonte que nunca responde`);
    if (!deu) continue;
    const armada = await plantaNaMao(page);
    afirmar(armada === 'true', `${caminho}: a barra aceita o clique sem a fonte: botao marcado ${armada}`);
    afirmar(presos.length > 0, `${caminho}: a fonte foi pedida e ficou presa: ${presos.length}`);
  }
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await capturar('sertao-sem-a-fonte');
}

module.exports = { roteiro };
