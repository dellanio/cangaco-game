// K-TELA-HUD-GIBAO-QUARTEL — prova curta no build. Rodar com a trava de testes, depois de build:sertao.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirJogo } from '../navegador.mjs';

const vila = JSON.parse(readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8')).estado;
const casa = vila.predios.ordem.map((id) => vila.predios.porId[id]).find((p) => p.lado === 0 && p.tipo === 'barracks');
const grade = '#painel-predio[data-tipo="barracks"] .grade-de-botoes';

async function conferir(jogo, largura) {
  const aba = await jogo.abrir('?pausado');
  for (let i = 0; i < 4; i++) await aba.keyboard.press('Escape');
  async function selecionar(estadoDaVila) {
    await aba.evaluate(({ estado, gx, gy }) => {
      delete estado.descoberto;
      window.__sertao.substituir(estado);
      window.__sertao.palco.definirZoom(44);
      window.__sertao.palco.centrarEm({ gx: gx + 1, gy: gy + 3 });
    }, { estado: estadoDaVila, gx: casa.gx, gy: casa.gy });
    await aba.waitForTimeout(400);
    const ponto = await aba.evaluate(({ gx, gy }) => window.__sertao.palco.telaDaCelula({ gx: gx + 1, gy }), casa);
    if (!await aba.locator(grade).isVisible()) await aba.mouse.click(ponto.x, ponto.y);
    await aba.waitForSelector(grade);
    // A mesa desliza ao entrar. Medir só quando a animação e a troca de fonte terminarem.
    await aba.locator('#corpo-aba').evaluate(async (mesa) => {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      await Promise.all(mesa.getAnimations().map((a) => a.finished));
      await document.fonts.ready;
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
    });
  }
  const cartas = aba.locator(grade + ' button.formar');
  const aviso = aba.locator(grade + ' .motivo-de-todos');
  async function medir() {
    return aba.locator(grade).evaluate((g) => {
      const mesa = document.querySelector('#corpo-aba').getBoundingClientRect();
      const botoes = [...g.querySelectorAll('button.formar')];
      const problemas = [];
      const caixas = [];
      for (const e of document.querySelectorAll('#corpo-aba :is(.nome,.detalhe,.motivo-de-todos,.item,.rotulo,.valor,button,h2)')) {
        if (!e.checkVisibility({ visibilityProperty: true })) continue;
        const r = e.getBoundingClientRect();
        // O botão redondo de recolher fica sobre a borda da mesa. Conferir sua margem na tela.
        const limite = e.id === 'recolher-mesa'
          ? { left: 16, right: window.innerWidth - 16, top: 16, bottom: window.innerHeight - 16 } : mesa;
        if (r.left < limite.left || r.right > limite.right || r.top < limite.top || r.bottom > limite.bottom
            || parseFloat(window.getComputedStyle(e).fontSize) < 14 || e.scrollWidth > e.clientWidth + 1) problemas.push([e.id, e.textContent, r.toJSON()]);
        if (e.matches('button.formar')) continue;
        if (caixas.some((c) => Math.min(c.right,r.right) - Math.max(c.left,r.left) > 1 && Math.min(c.bottom,r.bottom) - Math.max(c.top,r.top) > 1)) problemas.push('sobreposição ' + e.textContent);
        caixas.push(r);
      }
      return { altura: mesa.height, margem: Math.min(mesa.left, window.innerWidth - mesa.right, window.innerHeight - mesa.bottom),
        retratos: botoes.filter((b) => b.querySelector('img')?.naturalWidth > 0).length, problemas };
    });
  }

  // Como em contraste.mjs, comparar a tinta com o fundo médio visível sob cada nome.
  async function contraste() {
    const nomes = await cartas.locator('.nome').evaluateAll((lista) => lista.map((e) => {
      const { x, y, width, height } = e.getBoundingClientRect();
      return { x, y, width, height, cor: window.getComputedStyle(e).color.match(/\d+/g).map(Number) };
    }));
    assert.equal(nomes.length, 9);
    const estilo = await aba.addStyleTag({ content: grade + ' .nome { color: transparent !important; text-shadow: none !important; }' });
    const foto = (await aba.screenshot()).toString('base64');
    await estilo.evaluate((e) => e.remove());
    const minimo = await aba.evaluate(async ({ foto, nomes }) => {
      const imagem = new window.Image();
      imagem.src = 'data:image/png;base64,' + foto;
      await imagem.decode();
      const tela = document.createElement('canvas');
      tela.width = imagem.width;
      tela.height = imagem.height;
      const ctx = tela.getContext('2d');
      ctx.drawImage(imagem, 0, 0);
      function luz(rgb) {
        const [r, g, b] = rgb.map((v) => v / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      return Math.min(...nomes.map(({ x, y, width, height, cor }) => {
        const pixels = ctx.getImageData(x, y, width, height).data;
        const fundo = [0, 0, 0];
        for (let i = 0; i < pixels.length; i += 4) {
          for (let j = 0; j < 3; j++) fundo[j] += pixels[i + j];
        }
        const a = luz(cor);
        const b = luz(fundo.map((v) => 4 * v / pixels.length));
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      }));
    }, { foto, nomes });
    console.log(largura, 'contraste mínimo', minimo);
    assert.ok(minimo >= 4.5);
  }

  await selecionar(vila);
  await aba.waitForFunction(() => [...document.querySelectorAll('.formar img')].filter((i) => i.naturalWidth > 0).length === 9);
  const dados = await medir();
  console.log(largura, dados);
  assert.equal(await cartas.count(), 9);
  assert.equal(dados.retratos, 9);
  assert.ok(dados.altura <= 220 && dados.margem >= 16);
  assert.deepEqual(dados.problemas, []);
  await contraste();
  assert.equal(await aviso.count(), 1);
  assert.equal(await aba.locator(grade + ' button:disabled[data-motivo="sem-recruta"]').count(), 9);
  assert.equal(await aba.locator(grade + ' .detalhe:visible').count(), 0);

  // Mudar só a cópia de teste. O comando de formação continua passando pelo botão da partida.
  const comRecruta = globalThis.structuredClone(vila);
  comRecruta.predios.porId[casa.id].recrutas = 1;
  const semArma = globalThis.structuredClone(comRecruta);
  semArma.predios.porId[casa.id].estoque.entrada.hand_axe = 0;
  await selecionar(semArma);
  await aba.waitForSelector(grade + ' [data-motivo="sem-requisito"] .detalhe');
  assert.equal(await aviso.count(), 0);
  assert.deepEqual((await medir()).problemas, []);

  await selecionar(comRecruta);
  const primeiro = cartas.first();
  await aba.waitForSelector(grade + ' button:enabled');
  assert.ok(await primeiro.isEnabled());
  assert.deepEqual((await medir()).problemas, []);
  await contraste();
  await primeiro.focus();
  await aba.keyboard.press('Tab');
  assert.ok(await aba.locator(grade + ' button:focus-visible').evaluate((b) => window.getComputedStyle(b).boxShadow !== 'none'));
  const tipo = await primeiro.getAttribute('data-tipo');
  await aba.keyboard.press('p');
  assert.equal(await aba.evaluate(() => window.__sertao.laco.pausado), false);
  // A grade se refaz a cada passo. Pressionar na tela, como na prova do armazém.
  const r = await primeiro.boundingBox();
  await aba.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await aba.mouse.down();
  await aba.waitForTimeout(150);
  await aba.mouse.up();
  await aba.waitForFunction(({ id, tipo, anteriores }) => {
    const s = window.__sertao.estado();
    return s.predios.porId[id].recrutas === 0 && s.unidades.ordem.some((u) =>
      !anteriores.includes(u) && s.unidades.porId[u].tipo === tipo && s.unidades.porId[u].lado === 0);
  }, { id: casa.id, tipo, anteriores: vila.unidades.ordem });
  assert.deepEqual(jogo.erros, []);
  console.log(largura, 'formação confirmada', tipo);
}

for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ largura, altura, pontos: 0.12 });
  try { await conferir(jogo, largura); } finally { await jogo.fechar(); }
}
