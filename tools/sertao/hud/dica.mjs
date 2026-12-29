// K-TELA-HUD-GIBAO-DICA. Prova curta do build com a mesma vila de fotos.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirJogo } from '../navegador.mjs';

const vila = JSON.parse(readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8')).estado;
delete vila.descoberto;
for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ largura, altura, pontos: 0.12 });
  try {
    const a = await jogo.abrir('?pausado');
    for (let i = 0; i < 4; i++) await a.keyboard.press('Escape');
    await a.evaluate((s) => window.__sertao.substituir(s), vila);
    const titulo = a.locator('#dica .titulo');
    const texto = a.locator('#dica .texto');
    const marca = a.locator('#marca-da-dica');
    await marca.waitFor({ state: 'visible' });
    await a.evaluate(() => document.fonts.ready);
    const faixa = await titulo.evaluate((b) => {
      const r = b.getBoundingClientRect();
      const estilo = window.getComputedStyle(b);
      return { largura: r.width, altura: r.height, direita: window.innerWidth - r.right,
        letra: parseFloat(estilo.fontSize), cabe: b.scrollWidth <= b.clientWidth && b.scrollHeight <= b.clientHeight };
    });
    assert.ok(faixa.altura <= 48 && faixa.letra >= 14 && faixa.direita >= 16 && faixa.cabe, JSON.stringify(faixa));
    assert.equal(await titulo.getAttribute('aria-expanded'), 'false');
    assert.equal(await texto.isVisible(), false);
    assert.equal(await marca.evaluate((m) => window.getComputedStyle(m).pointerEvents), 'none');
    await titulo.press('Enter');
    assert.ok(await texto.isVisible());
    await titulo.click();
    assert.equal(await texto.isVisible(), false);
    await titulo.click();
    await a.click('#dica [data-acao="ver"]');
    const alvo = await a.evaluate(() => {
      const { x, z } = window.__sertao.palco.vista;
      return { gx: x - 0.5, gy: z - 0.5 };
    });
    for (const zoom of [44, 60]) {
      await a.evaluate((px) => window.__sertao.palco.definirZoom(px), zoom);
      await a.waitForFunction((tile) => {
        const p = window.__sertao.palco.telaDaCelula(tile);
        const r = document.querySelector('#marca-da-dica').getBoundingClientRect();
        return Math.abs(r.left + r.width / 2 - p.x) < 1 && Math.abs(r.bottom + 11 - p.y) < 1;
      }, alvo);
    }
    await a.click('#dica [data-acao="entendi"]');
    assert.equal(await marca.isVisible(), false);
    assert.deepEqual(jogo.erros, []);
    console.log(largura, faixa, alvo);
  } finally { await jogo.fechar(); }
}
