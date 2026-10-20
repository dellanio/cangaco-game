'use strict';
const fs = require('node:fs'), { URL } = require('node:url'), { createHash } = require('node:crypto');
const { retanguloDoCanvas } = require('./_canvas');
const cfg = require('../../data/jazida-carvao-pintada-piloto.json');
async function roteiro({ page, estado, capturar, afirmar }) {
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  const save = fs.readFileSync(dir + '/jazida-carvao-pintada.save.txt', 'utf8');
  const alvo = JSON.parse(fs.readFileSync(dir + '/jazida-carvao-pintada-posicao.json', 'utf8'));
  await page.addInitScript(() => { const s = window.sessionStorage.getItem('jazida-fixture'); if (s) window.localStorage.setItem('cangaco:partida', s); const criar = window.URL.createObjectURL; window.__jazidaBlobs = new Map(); window.URL.createObjectURL = blob => { const url = criar.call(window.URL, blob); window.__jazidaBlobs.set(url, blob); return url; }; });
  await page.evaluate(s => window.sessionStorage.setItem('jazida-fixture', s), save);
  const provas = [];
  for (const [nome, pintado] of [['base', true], ['estoque-0', true], ['estoque-1', true], ['estoque-5', true], ['obra', true], ['trabalho', true], ['base', false]]) {
    const arquivo = nome === 'base' ? save : fs.readFileSync(dir + '/jazida-carvao-' + nome + '.save.txt', 'utf8');
    await page.evaluate(s => window.sessionStorage.setItem('jazida-fixture', s), arquivo);
    const carregados = [], respostas = [];
    const responder = r => {
      if (r.ok() && r.url().includes('/buildings/pintados/coal_mine/') && r.url().includes('.png')) respostas.push(r);
    };
    page.on('response', responder);
    await page.goto(new URL('/?gaveta=1&pausado&semNevoa' + (pintado ? '&arte=pintada&depuracao=serf,miner' : '&arte=antiga'), page.url()).href);
    await page.waitForFunction(() => window.__cangaco?.pronto);
    await page.waitForTimeout(300);
    const canvas = await retanguloDoCanvas(page);
    for (const z of [2, 1, .5]) {
      await page.mouse.move(canvas.left + canvas.width / 2, canvas.top + canvas.height / 2);
      for (let i = 0; i < 12 && (await estado()).camera.zoom !== z; i++) {
        await page.mouse.wheel(0, (await estado()).camera.zoom > z ? 200 : -200); await page.waitForTimeout(100);
      }
      afirmar((await estado()).camera.zoom === z, 'zoom ' + z);
      await page.evaluate(p => window.__cangaco.fixarCamera(p), { scrollX: (alvo.gx + 1.5) * 64 - canvas.width / 2, scrollY: (alvo.gy + 1) * 64 - canvas.height / 2 });
      await page.mouse.move(canvas.left - 5, canvas.top + canvas.height / 2); await page.waitForTimeout(150);
      const s = await estado();
      afirmar(s.spritesDePredio.co1 === 'predio:coal_mine:' + (nome === 'obra' ? 'madeira' : 'completo'), 'mina usa sprite real');
      if (nome !== 'obra') afirmar(s.caixasDesenhadas.co1?.w > 0, 'imagem do corpo desenhada');
      const real = s.prediosAlternativos?.co1;
      if (pintado) {
        afirmar(real?.imagens.length > 0, 'imagens reais no container');
        for (const e of cfg.estados) {
          const fonte = real.fontes[e.estado];
          afirmar(JSON.stringify(fonte.tamanho) === JSON.stringify(cfg.tamanho), 'dimensoes decodificadas');
          const hash = await page.evaluate(async url => {
            const blob = window.__jazidaBlobs.get(url); if (!blob) throw Error('Blob da textura ausente');
            return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), n => n.toString(16).padStart(2, '0')).join('');
          }, fonte.arquivo);
          afirmar(hash === e.sha256, 'hash da fonte decodificada ' + e.estado);
        }
        if (nome !== 'obra') {
          const corpo = real.imagens.find(i => i.textura === 'predio:coal_mine:completo');
          afirmar(JSON.stringify(corpo.origem) === JSON.stringify(cfg.anchor), 'anchor real');
          afirmar(corpo.escala[0] === corpo.escala[1], 'escala uniforme');
          const sombra = corpo.sombra, escala = corpo.escala[0];
          afirmar(sombra != null, 'sombra real publicada');
          afirmar(Math.abs(sombra.x - (alvo.gx * 64 + corpo.posicao[0])) < .001, 'sombra X no apoio');
          afirmar(Math.abs(sombra.y - (alvo.gy * 64 + corpo.posicao[1] - 2 * escala)) < .001, 'sombra Y junto da fundacao');
          afirmar(sombra.w === cfg.sombraDeContato.largura * escala && sombra.h === cfg.sombraDeContato.altura * escala, 'elipse real curta');
          afirmar(sombra.opacidade === cfg.sombraDeContato.opacidade, 'opacidade real');

          afirmar(Math.abs(real.bandeira[0] - (corpo.posicao[0] + (90 - cfg.anchor[0] * 192) * corpo.escala[0])) < .001, 'bandeira X em material solido');
          afirmar(Math.abs(real.bandeira[1] - (corpo.posicao[1] + (34 - cfg.anchor[1] * 176) * corpo.escala[1])) < .001, 'bandeira Y em material solido');
        } else afirmar(s.revelacaoDasObras.co1 != null, 'obra intermediaria usa revelacao do par novo');
        if (nome.startsWith('estoque-')) {
          const n = Number(nome.split('-')[1]);
          afirmar((s.pilhasDesenhadas.co1?.find(p => p.mercadoria === 'coal')?.n ?? 0) === n, 'estoque dinamico ' + n);
          afirmar(s.quadrosOciosos.co1?.n === 1 && s.quadrosOciosos.co1.sprite === false && !s.quadrosDeTrabalho.co1, 'ocioso generico sem PNG preservado e exclusivo do trabalho');
        }
        if (nome === 'trabalho') {
          afirmar(s.quadrosDeTrabalho.co1?.n === 2, 'quadro de trabalho real');
          afirmar(s.unidadesRenderizadas.find(u => u.id === 'mineiro-carvao')?.visivel === false, 'ocupante logico oculto');
        }
      } else afirmar(!real, 'controle normal nao recebe metadados do piloto');
      provas.push({ nome, pintado, real, zoom: z, caixa: s.caixasDesenhadas.co1, camadas: s.camadasEmPx.co1, ocioso: s.quadrosOciosos.co1, trabalho: s.quadrosDeTrabalho.co1, pilhas: s.pilhasDesenhadas.co1 });
      await capturar((pintado ? 'pintada-' + nome : 'normal') + '-zoom-' + z);
    }
    for (const r of respostas) carregados.push({ url: r.url(), sha256: createHash('sha256').update(await r.body()).digest('hex') });
    if (pintado) for (const e of cfg.estados) afirmar(carregados.some(c => c.sha256 === e.sha256), 'bytes servidos do estado ' + e.estado);
    if (nome === 'base') {
      const botao = page.locator('button.subaba[data-grupo="materia"]');
      await page.keyboard.press('p'); const box = await botao.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); await page.keyboard.press('p');
      const icone = page.locator('[data-predio="coal_mine"] img');
      await icone.waitFor({ state: 'visible' });
      const src = await icone.getAttribute('src'), resposta = await page.request.get(new URL(src, page.url()).href);
      const hash = createHash('sha256').update(await resposta.body()).digest('hex');
      afirmar(hash === (pintado ? cfg.estados.find(e => e.estado === 'completo').sha256 : cfg.iconeNormal.sha256), 'icone real do menu');
      await capturar(pintado ? 'icone-pintado' : 'icone-normal');
    }
    if (nome === 'trabalho') {
      const antes = await estado(), quadros = new Set([antes.quadrosDeTrabalho.co1.n]);
      // Amostrar um tick por vez: saltar4ticks repete a fase do laco de4quadros.
      for (let i = 0; i < 4 && quadros.size < 2; i++) {
        const tickAntes = (await estado()).tick;
        await page.evaluate(() => window.__cangaco.avancar(1));
        await page.waitForFunction(t => window.__cangaco.tick > t, tickAntes);
        const q = (await estado()).quadrosDeTrabalho.co1;
        if (q) quadros.add(q.n);
      }
      afirmar(quadros.size > 1, 'animacao de trabalho muda com progresso real');
      await capturar('trabalho-quadro-seguinte');
      await page.keyboard.press('p');
      const tickCorrendo = (await estado()).tick;
      await page.waitForFunction(t => window.__cangaco.tick > t, tickCorrendo);
      await page.keyboard.press('p');
    }
    const tick = (await estado()).tick;
    await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForFunction(t => window.__cangaco.tick > t, tick);
    page.off('response', responder);
    provas.push({ nome, pintado, carregados });
  }
  fs.writeFileSync(dir + '/jazida-carvao-pintada-no-jogo.json', JSON.stringify(provas, null, 2));
}
module.exports = { roteiro };
