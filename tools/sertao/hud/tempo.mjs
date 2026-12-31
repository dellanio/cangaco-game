// K-TELA-HUD-TEMPO. No build, com a trava de testes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirJogo } from '../navegador.mjs';

const vila = JSON.parse(readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8')).estado;
delete vila.descoberto;

async function conferir(jogo, largura) {
  const aba = await jogo.abrir('?pausado');
  for (let i = 0; i < 4; i++) await aba.keyboard.press('Escape');
  await aba.evaluate((estado) => {
    window.__sertao.substituir(estado);
    window.__sertao.palco.usarPerfil('leve');
    window.lerTempo = () => {
      const { pausado, velocidade } = window.__sertao.laco;
      const ativos = [...document.querySelectorAll('#tempo [aria-pressed="true"]')].map((b) => b.dataset.tempo);
      return { pausado, velocidade, ativos };
    };
    // A propagação chega ao documento depois do botão e antes do próximo desenho.
    document.addEventListener('click', (e) => {
      if (e.target.closest('#tempo button')) window.tempoNoClique = window.lerTempo();
    });
  }, vila);
  await aba.waitForTimeout(500);
  for (const [botao, pausado, velocidade] of [['3', true, 3], ['pausa', false, 3], ['1', false, 1], ['pausa', true, 1]]) {
    await aba.click('#tempo [data-tempo="' + botao + '"]');
    await aba.waitForTimeout(300);
    const leituras = await aba.evaluate(() => [window.tempoNoClique, window.lerTempo()]);
    const ativos = pausado ? ['pausa', String(velocidade)] : [String(velocidade)];
    for (const leitura of leituras) assert.deepEqual(leitura, { pausado, velocidade, ativos });
    console.log(largura, botao, 'clique e 300 ms', ativos);
  }

  const mesa = aba.locator('#menu-build');
  const botao = aba.locator('#recolher-mesa');
  await aba.click('#abas [data-aba="construir"]');
  await mesa.waitFor();
  for (const alvo of ['#abas [data-aba="construir"]', '#recolher-mesa']) {
    await aba.locator('#corpo-aba').evaluate(async (m) => {
      await Promise.all(m.getAnimations().map((a) => a.finished));
    });
    await botao.click();
    assert.equal(await mesa.isVisible(), false, 'conteúdo deve sumir no clique');
    const fase = await aba.evaluate(() => ({
      recolhida: document.body.hasAttribute('data-mesa-recolhida'),
      saindo: document.body.hasAttribute('data-mesa-saindo'),
      duracao: document.querySelector('#corpo-aba').getAnimations().map((a) => a.effect.getTiming().duration),
      aria: document.querySelector('#recolher-mesa').getAttribute('aria-expanded'),
      ponteiro: window.getComputedStyle(document.querySelector('#menu-build')).pointerEvents,
    }));
    assert.equal(fase.aria, 'false');
    assert.ok(fase.recolhida);
    if (fase.saindo) {
      assert.equal(fase.ponteiro, 'none');
      assert.ok(fase.duracao.length && fase.duracao.every((d) => d <= 150));
    }
    await aba.waitForFunction(() => !document.body.hasAttribute('data-mesa-saindo'));
    assert.equal(await mesa.isVisible(), false);
    await aba.click(alvo);
    assert.equal(await mesa.isVisible(), true);
    assert.equal(await botao.getAttribute('aria-expanded'), 'true');
    console.log(largura, 'saída em ms', fase.duracao, 'reabriu', alvo);
  }
  assert.deepEqual(jogo.erros, []);
}

for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ largura, altura, pontos: 0.06 });
  try { await conferir(jogo, largura); } finally { await jogo.fechar(); }
}
