// K-TELA-HUD-GIBAO-ARMAZEM — prova curta no build. Rodar com a trava de testes, depois de build:sertao.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirJogo } from '../navegador.mjs';

const vila = JSON.parse(readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8')).estado;
const casa = vila.predios.ordem.map((id) => vila.predios.porId[id]).find((p) => p.lado === 0 && p.tipo === 'storehouse');
const grade = '#painel-predio[data-tipo="storehouse"] .grade-de-aceite';

async function conferir(jogo, largura) {
  const aba = await jogo.abrir('?pausado');
  for (let i = 0; i < 4; i++) await aba.keyboard.press('Escape');
  await aba.evaluate(({ estado, gx, gy }) => {
    delete estado.descoberto;
    window.__sertao.substituir(estado);
    window.__sertao.palco.definirZoom(44);
    window.__sertao.palco.centrarEm({ gx: gx + 1, gy: gy + 3 });
  }, { estado: vila, gx: casa.gx, gy: casa.gy });
  await aba.waitForTimeout(400);
  const ponto = await aba.evaluate(({ gx, gy }) => window.__sertao.palco.telaDaCelula({ gx: gx + 1, gy }), casa);
  await aba.mouse.click(ponto.x, ponto.y);
  await aba.waitForSelector(grade);
  // A mesa desliza ao entrar. Medir só quando a animação e a troca de fonte terminarem.
  await aba.locator('#corpo-aba').evaluate(async (mesa) => {
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
    await Promise.all(mesa.getAnimations().map((a) => a.finished));
    await document.fonts.ready;
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
  });

  const medir = () => aba.locator(grade).evaluate((g) => {
    const luz = (cor) => {
      const [r, v, b] = cor.match(/\d+/g).slice(0, 3).map((s) => Number(s) / 255)
        .map((x) => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * v + 0.0722 * b;
    };
    const mesa = document.querySelector('#corpo-aba').getBoundingClientRect();
    const itens = [...g.querySelectorAll('button.aceite')].map((botao) => {
      const nome = botao.querySelector('.nome'), numero = botao.querySelector('.quantidade');
      const fundo = luz(window.getComputedStyle(botao).backgroundColor);
      const ret = botao.getBoundingClientRect();
      const legivel = [nome, numero].every((e) => {
        const t = window.getComputedStyle(e), l = luz(t.color), r = e.getBoundingClientRect();
        return parseFloat(t.fontSize) >= 14 && (Math.max(l, fundo) + 0.05) / (Math.min(l, fundo) + 0.05) >= 4.5
          && e.scrollWidth <= e.clientWidth + 1 && r.left >= ret.left && r.right <= ret.right && r.top >= ret.top && r.bottom <= ret.bottom;
      });
      return { id: botao.dataset.aceite, n: Number(numero.textContent), fundo, legivel,
        riscado: window.getComputedStyle(nome).textDecorationLine.includes('line-through'),
        aceita: botao.getAttribute('aria-pressed') };
    });
    return { itens, altura: mesa.height, margem: Math.min(mesa.left, window.innerWidth - mesa.right, window.innerHeight - mesa.bottom) };
  });
  const { itens, altura, margem } = await medir();
  assert.equal(itens.length, 28);
  assert.equal(new Set(itens.map((i) => i.id)).size, 28);
  assert.ok(margem >= 16 && (largura !== 1366 || altura <= 240), JSON.stringify({ margem, altura }));
  assert.deepEqual(itens.filter((i) => !i.legivel), []);
  for (const item of itens) {
    assert.equal(item.n, casa.estoque.saida[item.id] ?? 0, item.id);
    assert.equal(item.aceita, String(!(casa.naoAceita ?? []).includes(item.id)));
    assert.equal(item.fundo > 0.5, item.n > 0, item.id);
  }
  // Couro tem 20 nesta vila. O último algarismo não torna o saldo zero.
  const couro = aba.locator(grade + ' button[data-aceite="leather"]');
  assert.equal(await couro.getAttribute('data-quantidade'), '20');
  await couro.focus();
  await aba.keyboard.press('Tab');
  assert.ok(await aba.locator(grade + ' button:focus-visible').evaluate((b) => window.getComputedStyle(b).boxShadow !== 'none'));
  await aba.keyboard.press('p');
  assert.equal(await aba.evaluate(() => window.__sertao.laco.pausado), false);
  for (const bloquear of [true, false]) {
    const r = await couro.boundingBox();
    await aba.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await aba.mouse.down();
    await aba.waitForTimeout(150);
    await aba.mouse.up();
    await aba.waitForFunction(({ id, bloquear }) => {
      const p = window.__sertao.estado().predios.porId[id];
      return (p.naoAceita ?? []).includes('leather') === bloquear;
    }, { id: casa.id, bloquear });
    await aba.waitForSelector(grade + ' button[data-aceite="leather"][aria-pressed="' + !bloquear + '"]');
    const item = (await medir()).itens.find((i) => i.id === 'leather');
    assert.equal(item.riscado, bloquear);
    assert.ok(item.legivel && item.n > 0 && item.fundo > 0.5, JSON.stringify(item));
  }
  await aba.keyboard.press('p');
  assert.deepEqual(jogo.erros, []);
  console.log({ largura, altura, margem, mercadorias: itens.length, comEstoque: itens.filter((i) => i.n > 0).length });
}

for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ largura, altura, pontos: 0.12 });
  try { await conferir(jogo, largura); } finally { await jogo.fechar(); }
}
