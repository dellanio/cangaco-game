
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { NUVEM } from '../navegador.mjs';

const navegador = await chromium.launch(NUVEM ?? { args: ['--enable-gpu', '--use-angle=d3d11'] });
try {
  for (const [width, height] of [[1366, 768], [1920, 1080]]) {
    const a = await navegador.newPage({ viewport: { width, height } });
    const erros = [];
    a.on('pageerror', e => erros.push(String(e)));
    await a.goto('http://localhost:5499/sertao.html');
    await a.waitForSelector('#menu-inicial .logo-do-menu');
    async function escolher(acao) {
      const alvo = a.locator('#menu-inicial button[data-acao="' + acao + '"]:visible');
      await alvo.waitFor({ timeout: 5000 });
      for (let i = 0; i < 25; i++) {
        await a.keyboard.press('Tab');
        if (!await alvo.evaluate(b => b.matches(':focus-visible'))) continue;
        assert.notEqual(await alvo.evaluate(b => window.getComputedStyle(b).outlineStyle), 'none');
        await a.keyboard.press('Enter');
        return;
      }
      assert.fail('Tab não chegou a ' + acao);
    }
    await escolher('novo');
    await escolher('campanha');
    await escolher('fase-1');
    await a.waitForSelector('[data-tela="fase"]:visible');
    for (let i = 0; i < 3; i++) await escolher('voltar');
    await escolher('carregar');
    await a.waitForSelector('[data-tela="carregar"]:visible');
    await escolher('voltar');
    for (const [acao, id] of [['ajuda', '#ajuda'], ['opcoes', '#opcoes-de-som']]) {
      await escolher(acao);
      await a.waitForSelector(id);
      await a.keyboard.press('Escape');
      assert.ok(await a.locator(id).isHidden());
    }
    assert.deepEqual(erros, []);
    console.log(width, 'campanha, fase, gavetas, ajuda e som OK');
    await a.close();
  }
} finally { await navegador.close(); }
