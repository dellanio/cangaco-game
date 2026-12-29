// K-TELA-HUD-GIBAO-ABAS. No build, com a trava de testes, sem alterar a simulação.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { abrirJogo, fotoInteira } from '../navegador.mjs';

const vila = JSON.parse(readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8')).estado;
const { grupos } = JSON.parse(readFileSync('data/menu-build.json', 'utf8'));
mkdirSync('test-output/hud', { recursive: true });

async function conferir(jogo, largura) {
  const aba = await jogo.abrir('?pausado');
  for (let i = 0; i < 4; i++) await aba.keyboard.press('Escape');
  await aba.evaluate((estado) => {
    delete estado.descoberto;
    window.__sertao.substituir(estado);
  }, vila);
  await aba.waitForTimeout(900);
  await aba.click('#abas [data-aba="construir"]');
  await aba.waitForTimeout(500);
  for (const { id, predios } of grupos) {
    const guia = aba.locator('.subaba[data-grupo="' + id + '"]');
    await guia.click();
    const grade = aba.locator('#menu-build .grade[data-grupo]:visible');
    assert.equal(await grade.getAttribute('data-grupo'), id);
    assert.equal(await aba.locator('.subaba[aria-selected="true"]').getAttribute('data-grupo'), id);
    assert.equal(await grade.locator('[data-predio]').count(), predios.length);
    await aba.evaluate(() => document.fonts.ready);
    const cortes = await aba.locator('#menu-build').evaluate((menu) => {
      const falhas = [];
      for (const e of menu.querySelectorAll('.subaba, .grade[data-grupo] :is(.nome,.preco)')) {
        if (!e.checkVisibility()) continue;
        const r = e.getBoundingClientRect();
        const b = e.closest('button').getBoundingClientRect();
        if (Math.min(b.left, b.top, window.innerWidth - b.right, window.innerHeight - b.bottom) < 16 ||
          parseFloat(window.getComputedStyle(e).fontSize) < 14 || e.scrollWidth > e.clientWidth + 1 ||
          r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom) falhas.push(e.textContent);
      }
      return falhas;
    });
    console.log(largura, id, predios.length, cortes);
    assert.deepEqual(cortes, []);
  }
  await aba.click('.subaba[data-grupo="vila"]');
  const carta = aba.locator('#menu-build [data-predio="schoolhouse"]');
  await carta.focus();
  await aba.keyboard.press('Tab');
  await aba.keyboard.press('Shift+Tab');
  assert.ok(await carta.evaluate((e) => e.matches(':focus-visible') && window.getComputedStyle(e).boxShadow !== 'none'));
  await aba.keyboard.press('Enter');
  await aba.mouse.move(largura / 2, 120);
  const selecionada = aba.locator('#menu-build [data-predio][aria-pressed="true"]');
  await selecionada.waitFor();
  assert.equal(await selecionada.getAttribute('data-predio'), 'schoolhouse');
  await aba.waitForTimeout(550);
  await fotoInteira(aba, { path: 'test-output/hud/abas-' + largura + '.jpg', type: 'jpeg', quality: 89 });
  await carta.click();
  await aba.waitForFunction(() => !document.querySelector('#menu-build [data-predio][aria-pressed="true"]'));
  assert.deepEqual(jogo.erros, []);
}
for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ largura, altura, pontos: 0.12 });
  try { await conferir(jogo, largura); } finally { await jogo.fechar(); }
}
