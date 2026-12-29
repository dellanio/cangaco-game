// K-TELA-MESA-SEM-EMENDA — a interface sem linha de emenda e a mesa que abre, troca e fecha a vista, no build, com o mouse, nos dois tamanhos de janela.
//   node tools/sertao/mesa-que-abre.mjs [--perfil alto|leve] [--saida docs/propostas/evidencias/mesa] [--so 1366]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { abrirJogo, fotoInteira, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const perfil = opcao('--perfil', 'alto');
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mesa'));
const { falhas, afirmar } = caderno();
const vila = JSON.parse(readFileSync(path.join(RAIZ, 'docs/propostas/evidencias/cadeias/vila.json'), 'utf8')).estado;
delete vila.descoberto;
/** Os instantes da entrada que viram quadro, em ms. */
const QUADROS = [0, 30, 60, 90, 130, 180];

/** Quem usa peca de nove cortes e cai em meio ponto: ali cada pedaco desbota na beira, e o fundo vaza como linha. */
const emMeioPonto = (aba) => aba.evaluate(() => {
  const maus = [];
  for (const e of document.querySelectorAll('#gibao *')) {
    if (!e.checkVisibility({ visibilityProperty: true }) || window.getComputedStyle(e).borderImageSource === 'none') continue;
    for (let p = e; p !== null; p = p.parentElement) {
      const t = window.getComputedStyle(p).transform;
      if (t === 'none') continue;
      const m = new window.DOMMatrix(t);
      if ([m.e, m.f].some((v) => Math.abs(v - Math.round(v)) > 0.01)) { maus.push(`${e.id || e.className || e.tagName} por ${p.id || p.className}: ${m.e},${m.f}`); break; }
    }
  }
  return [...new Set(maus)];
});
/** A linha de emenda lida na foto: quanto a coluna do corte se afasta das vizinhas, em 255. */
const emendaNaFoto = async (aba, seletor) => {
  const alvo = aba.locator(seletor);
  const foto = (await alvo.screenshot()).toString('base64');
  const corte = await alvo.evaluate((e) => { const b = window.getComputedStyle(e).borderImageWidth.split(' ').map(parseFloat); return b[1] ?? b[0]; });
  return aba.evaluate(async ({ png, x0 }) => {
    const i = new window.Image(); i.src = `data:image/png;base64,${png}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    // o miolo da altura, onde so ha papel ou couro liso
    const y0 = Math.floor(i.height * 0.36); const n = Math.max(4, Math.floor(i.height * 0.28)); const d = g.getImageData(0, y0, i.width, n).data;
    const media = (x) => { const l = []; for (let y = 0; y < n; y += 1) { const k = (y * i.width + x) * 4; l.push((d[k] + d[k + 1] + d[k + 2]) / 3); } l.sort((a, b) => a - b); return l[l.length >> 1]; };
    let pior = 0;
    for (const x of [x0 - 1, x0, x0 + 1]) pior = Math.max(pior, Math.min(Math.abs(media(x) - media(x - 3)), Math.abs(media(x) - media(x + 3))));
    return Math.round(pior * 10) / 10;
  }, { png: foto, x0: Math.round(corte) });
};
/** Todo botao a vista que outra peca cobre no centro: quem joga ve um pedaco dele e nao o alcanca. */
const cobertos = (aba) => aba.evaluate(() => [...document.querySelectorAll('#gibao button')].flatMap((b) => {
  if (!b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || window.getComputedStyle(b).pointerEvents === 'none') return [];
  const r = b.getBoundingClientRect(); const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
  if (r.width < 4 || x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return [];
  // o que rolou para fora da lista dele nao esta a vista
  for (let p = b.parentElement; p !== null && p !== document.body; p = p.parentElement) { if (window.getComputedStyle(p).overflowY === 'visible') continue; const q = p.getBoundingClientRect(); if (y < q.top || y > q.bottom || x < q.left || x > q.right) return []; }
  // a legenda e a placa deixam o clique passar, mas tapam do mesmo jeito: aqui toda peca conta
  const pinta = (c) => c.borderImageSource !== 'none' || c.backgroundImage !== 'none' || !/^rgba\(.*, 0\)$|^transparent$/.test(c.backgroundColor);
  const de = [...document.querySelectorAll('#gibao *')].filter((e) => { const c = window.getComputedStyle(e); return c.pointerEvents === 'none' && pinta(c) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); })
    .map((e) => [e, e.style.pointerEvents, e.style.getPropertyPriority('pointer-events')]);
  for (const [e] of de) e.style.setProperty('pointer-events', 'auto', 'important');
  const alvo = document.elementFromPoint(x, y);
  for (const [e, valor, forca] of de) { e.style.removeProperty('pointer-events'); if (valor !== '') e.style.setProperty('pointer-events', valor, forca); }
  return alvo !== null && (b.contains(alvo) || alvo.contains(b)) ? [] : [`${b.id || b.dataset.acao || b.className || b.textContent} sob ${alvo?.id || alvo?.className || alvo?.tagName}`];
}));
const segurar = async (aba, seletor) => {
  const b = await aba.locator(seletor).boundingBox();
  await aba.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await aba.mouse.down(); await aba.waitForTimeout(150);
};
/** Solta o botao e para a entrada em cada instante dela: os quadros sao da propria animacao, e nao de um relogio de parede. */
async function filmar(aba, onde, nome, seletor) {
  await segurar(aba, seletor);
  await aba.evaluate(() => { document.addEventListener('click', () => { window.__entradas = document.getAnimations().filter((a) => a.constructor.name === 'Animation'); for (const a of window.__entradas) a.pause(); window.__respondeu = [document.body.hasAttribute('data-mesa-recolhida'), document.querySelector('.subaba[aria-selected="true"]')?.dataset.grupo ?? null, document.body.dataset.corpo ?? null]; }, { once: true }); });
  await aba.mouse.up();
  const { quantas, dura, respondeu } = await aba.evaluate(() => ({ quantas: window.__entradas.length, dura: Math.max(0, ...window.__entradas.map((a) => a.effect.getComputedTiming().endTime)), respondeu: window.__respondeu }));
  if (quantas > 0) for (const [i, ms] of QUADROS.entries()) {
    await aba.evaluate(async (t) => { for (const a of window.__entradas) a.currentTime = Math.min(t, a.effect.getComputedTiming().endTime - 0.01); await new Promise((r) => { window.requestAnimationFrame(() => { window.requestAnimationFrame(r); }); }); }, ms);
    await fotoInteira(aba, { path: path.join(onde, `${nome}-${i}.png`) });
  }
  await aba.evaluate(() => { for (const a of window.__entradas) a.finish(); });
  await aba.waitForFunction(() => !document.body.hasAttribute('data-mesa-saindo'));
  return { quantas, dura, respondeu };
}

for (const [largura, altura] of [[1366, 768], [1920, 1080]].filter(([w]) => opcao('--so', String(w)) === String(w))) {
  const jogo = await abrirJogo({ placa: perfil === 'leve' ? 'radeon' : 'rtx', largura, altura });
  const onde = path.join(pasta, `${perfil}-${largura}`); rmSync(onde, { recursive: true, force: true }); mkdirSync(onde, { recursive: true });
  const linhas = {};
  try {
    const aba = await jogo.abrir('?recorte&pausado');
    await aba.keyboard.press('Escape');
    await aba.evaluate((p) => { window.__sertao.palco.usarPerfil(p); window.__sertao.palco.definirZoom(60); }, perfil);
    linhas.placa = await lerPlaca(aba);
    const semEmenda = async (nome, qual = aba) => { const maus = await emMeioPonto(qual); afirmar(maus.length === 0, `${largura} ${nome}: nenhuma caixa em meio ponto ${maus.slice(0, 3).join(' | ')}`); };
    await semEmenda('construir');
    const folga = await aba.evaluate(() => [...document.querySelectorAll('#menu-build .ferramentas .icone')].map((b) => {
      const f = document.createRange(); f.selectNodeContents(b.querySelector('.nome')); const t = f.getBoundingClientRect(); const r = b.getBoundingClientRect();
      return { nome: b.querySelector('.nome').textContent, folga: Math.round(10 * Math.min(t.left - r.left, r.right - t.right)) / 10 };
    }));
    afirmar(folga.length > 0 && folga.every((f) => f.folga >= 5), `${largura}: o nome da ferramenta tem folga na beira ${JSON.stringify(folga)}`);
    linhas.folga = folga;
    const semTampa = async (nome, qual = aba) => { const maus = await cobertos(qual); afirmar(maus.length === 0, `${largura} ${nome}: nenhum botao a vista coberto ${maus.slice(0, 4).join(' | ')}`); };
    await semTampa('construir');
    // K-TELA-MENU-DIZ-O-QUE-ESTA-ABERTO: aceso e o botao cuja moldura e a viva, como o jogador ve
    const acesos = (qual = aba) => qual.evaluate(() => [...document.querySelectorAll('#abas button')].filter((b) => window.getComputedStyle(b).borderImageSource.includes('quadro-vivo')).map((b) => b.dataset.aba).join());
    const acende = async (nome, quer, qual = aba) => { const foi = await acesos(qual); afirmar(foi === quer, `${largura} ${nome}: aceso no menu "${quer}" ("${foi}")`); };
    await acende('grade', 'construir');
    for (const a of ['distribuicao', 'estatisticas', 'opcoes', 'construir']) { await aba.click(`#abas [data-aba="${a}"]`); await acende(a, a); }
    await aba.click('#recolher-mesa'); await acende('recolhida', ''); await aba.click('#recolher-mesa'); await acende('aberta de novo', 'construir');
    await aba.waitForFunction(() => !document.body.hasAttribute('data-mesa-saindo') && document.getAnimations().every((a) => a.constructor.name !== 'Animation'));
    // ---- abrir, trocar e recolher
    for (const [nome, seletor, quer] of [
      ['trocar', '#menu-build .subaba[data-grupo="guerra"]', (r) => r[1] === 'guerra'], ['recolher', '#recolher-mesa', (r) => r[0] === true],
      ['abrir', '#recolher-mesa', (r) => r[0] === false], ['aba', '#abas [data-aba="estatisticas"]', (r) => r[2] === 'estatisticas'],
    ]) {
      const f = await filmar(aba, onde, nome, seletor);
      afirmar(f.quantas > 0 && f.dura > 0 && f.dura <= 200 && quer(f.respondeu), `${largura} ${nome}: responde no clique e entra em ${f.dura} ms ${JSON.stringify(f)}`);
      linhas[nome] = f;
    }
    // ---- a saida: segura o clique, nada nela responde, e abrir no meio a deixa aberta
    await aba.click('#abas [data-aba="construir"]');
    await aba.waitForFunction(() => document.getAnimations().every((a) => a.constructor.name !== 'Animation'));
    await segurar(aba, '#recolher-mesa');
    await aba.evaluate(() => { document.addEventListener('click', () => { for (const a of document.getAnimations()) if (a.constructor.name === 'Animation') { a.pause(); a.currentTime = 60; } }, { once: true }); });
    await aba.mouse.up();
    linhas.saida = await aba.evaluate(() => {
      const m = document.getElementById('corpo-aba'); const r = m.getBoundingClientRect(); const alvo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { saindo: document.body.hasAttribute('data-mesa-saindo'), dura: Math.max(0, ...document.getAnimations().filter((a) => a.constructor.name === 'Animation').map((a) => a.effect.getComputedTiming().endTime)), quemRecebe: alvo?.id ?? '', opacidade: Number(window.getComputedStyle(m).opacity) };
    });
    afirmar(linhas.saida.saindo && linhas.saida.dura <= 150 && linhas.saida.quemRecebe === 'corpo-aba' && linhas.saida.opacidade < 1, `${largura}: a mesa sai em ate 150 ms e segura o clique ${JSON.stringify(linhas.saida)}`);
    await aba.click('#abas [data-aba="construir"]');
    await aba.waitForTimeout(260);
    afirmar(await aba.evaluate(() => !document.body.hasAttribute('data-mesa-saindo') && !document.body.hasAttribute('data-mesa-recolhida') && document.getElementById('menu-build').checkVisibility()), `${largura}: aberta no meio da saida, a mesa fica`);
    // ---- os icones escuros se soltam do couro da barra
    linhas.contorno = {};
    for (const nome of ['Carvão', 'Ferro', 'Armaduras']) {
      const png = (await aba.locator(`#barra-rapida .item[title="${nome}"] img`).screenshot()).toString('base64');
      linhas.contorno[nome] = await aba.evaluate(async (b64) => {
        const i = new window.Image(); i.src = `data:image/png;base64,${b64}`; await i.decode();
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data;
        const luz = (x, y) => { const k = (y * i.width + x) * 4; return 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; };
        // de cada beira para dentro, o primeiro salto: o couro esta em volta e o contorno e o que vem depois dele
        const saltos = [];
        for (let y = 6; y < i.height - 6; y += 1) for (const passo of [1, -1]) { const de = passo === 1 ? 0 : i.width - 1; const couro = luz(de, y); for (let x = de; x >= 0 && x < i.width; x += passo) if (Math.abs(luz(x, y) - couro) > 12) { saltos.push(Math.max(...[0, 1, 2].map((n) => luz(Math.min(i.width - 1, Math.max(0, x + n * passo)), y))) - couro); break; } }
        saltos.sort((a, b) => a - b); return Math.round(saltos[saltos.length >> 1] ?? 0);
      }, png);
    }
    afirmar(Object.values(linhas.contorno).every((v) => v >= 40), `${largura}: contorno claro nos icones escuros ${JSON.stringify(linhas.contorno)}`);
    await aba.waitForFunction(() => document.getAnimations().every((a) => a.constructor.name !== 'Animation'));
    await aba.emulateMedia({ reducedMotion: 'reduce' });
    await segurar(aba, '#recolher-mesa'); await aba.mouse.up();
    const paradas = await aba.evaluate(() => document.getAnimations().filter((a) => a.constructor.name === 'Animation').length);
    afirmar(paradas === 0 && await aba.locator('#menu-build').isHidden(), `${largura}: com movimento reduzido a mesa fecha sem se mexer (${paradas})`);
    await aba.emulateMedia({ reducedMotion: 'no-preference' });
    await aba.click('#recolher-mesa');
    // ---- com tropa na mao
    const cabra = await aba.evaluate(() => {
      const { palco, estado } = window.__sertao; const s = estado(); const u = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((q) => q.lado === 0 && ['militia', 'axe_fighter', 'bowman', 'sword_fighter'].includes(q.tipo));
      if (u === undefined) return null;
      palco.centrarEm({ gx: u.gx, gy: u.gy });
      return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula({ gx: u.gx, gy: u.gy }); r({ x: t.x, y: t.y }); }); });
    });
    afirmar(cabra !== null, `${largura}: a vila tem tropa para por na mao`);
    if (cabra !== null) {
      await aba.mouse.click(cabra.x, cabra.y - 8);
      await aba.waitForSelector('#painel-grupo:visible', { timeout: 4000 }).catch(() => {});
      await aba.waitForTimeout(260);
      afirmar(await aba.locator('#painel-grupo').isVisible(), `${largura}: a tropa escolhida abre a mesa dela`);
      await semTampa('tropa'); await acende('tropa', '');
      await aba.click('#abas [data-aba="construir"]'); await acende('largada a tropa', 'construir');
      // K-TELA-TROPA-NO-MINIMAPA: no canto do mapa onde a tropa esta ha a cor do bando, no ponto da propria celula
      const mini = await aba.evaluate(() => {
        const c = document.querySelector('canvas[data-campo="minimapa"]'); const s = window.__sertao.estado(); const g = c.getContext('2d'); const px = Number(c.dataset.pxPorTile);
        const tropa = s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === 0 && ['militia', 'axe_fighter', 'bowman', 'sword_fighter'].includes(u.tipo));
        // a beira da vista da camera passa por cima: conta quantos, e nao todos
        const nele = tropa.filter((u) => { const [r, v, a] = g.getImageData(Math.round(Number(c.dataset.x0) + (u.gx + 0.5) * px), Math.round(Number(c.dataset.y0) + (u.gy + 0.5) * px), 1, 1).data; return r === 0xd6 && v === 0x4b && a === 0x3f; }).length;
        return { publicadas: Number(c.dataset.unidades), tropa: tropa.length, naCorDela: nele };
      });
      afirmar(mini.tropa > 0 && mini.publicadas >= mini.tropa && mini.naCorDela >= mini.tropa / 2, `${largura}: a tropa aparece no minimapa na cor do bando ${JSON.stringify(mini)}`);
      linhas.minimapa = mini;
    }
    // ---- a casa aberta, com quem trabalha e com o lugar vago
    await aba.evaluate((s) => { window.__sertao.substituir(s); }, vila);
    for (const [nome, vago] of [['moinho', false], ['moinho-vago', true]]) {
      if (vago) await aba.evaluate(() => {
        const j = window.__sertao; const s = j.estado(); const m = s.predios.ordem.map((id) => s.predios.porId[id]).find((p) => p.tipo === 'mill' && p.lado === 0);
        const fora = document.querySelector('#painel-predio [data-ocupante]').dataset.ocupante; const { [fora]: _u, ...porId } = s.unidades.porId;
        j.substituir({ ...s, unidades: { ...s.unidades, porId, ordem: s.unidades.ordem.filter((id) => id !== fora) }, predios: { ...s.predios, porId: { ...s.predios.porId, [m.id]: { ...m, ocupante: null } } } });
      });
      const p = await aba.evaluate(() => {
        const { palco, estado } = window.__sertao; const s = estado(); const c = s.predios.ordem.map((id) => s.predios.porId[id]).find((q) => q.tipo === 'mill' && q.lado === 0);
        palco.definirZoom(44); palco.centrarEm({ gx: c.gx + 1, gy: c.gy + 1 });
        return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula({ gx: c.gx + 1, gy: c.gy }); r({ x: t.x, y: t.y }); }); });
      });
      await aba.keyboard.press('Escape'); await aba.mouse.click(p.x, p.y);
      await aba.waitForSelector('#painel-predio [data-ocupante]:visible', { timeout: 4000 }).catch(() => {});
      await aba.waitForTimeout(260);
      const visto = await aba.evaluate(() => { const l = document.querySelector('#painel-predio [data-ocupante]'); const a = l === null ? null : window.getComputedStyle(l, '::after'); return { nome: l?.querySelector('.valor').textContent, vago: l?.dataset.ocupante === 'vago', imagem: a?.backgroundImage.includes('/retratos/') || a?.backgroundImage.includes('.webp'), cinza: a?.filter !== 'none', acimaDoNome: l !== null && a !== null && parseFloat(a.height) >= 60 && l.querySelector('.rotulo').getBoundingClientRect().top - l.getBoundingClientRect().top >= parseFloat(a.height) }; });
      // o retrato de verdade tem claro e escuro no miolo da moldura; papel liso nao tem
      const linha = await aba.locator('#painel-predio [data-ocupante]').boundingBox();
      const miolo = (await aba.screenshot({ clip: { x: linha.x + linha.width / 2 - 24, y: linha.y + 18, width: 48, height: 48 } })).toString('base64');
      visto.contraste = await aba.evaluate(async (png) => {
        const i = new window.Image(); i.src = `data:image/png;base64,${png}`; await i.decode();
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
        const d = g.getImageData(0, 0, i.width, i.height).data; const t = []; for (let k = 0; k < d.length; k += 4) t.push((d[k] + d[k + 1] + d[k + 2]) / 3);
        t.sort((a, b) => a - b); return Math.round(t[Math.floor(t.length * 0.95)] - t[Math.floor(t.length * 0.05)]);
      }, miolo);
      afirmar(visto.acimaDoNome && visto.contraste >= 40 && visto.imagem === true && visto.vago === vago && visto.cinza === vago, `${largura} ${nome}: o painel mostra o retrato do oficio ${JSON.stringify(visto)}`);
      await semEmenda(nome); await semTampa(nome); await acende(nome, '');
      await fotoInteira(aba, { path: path.join(onde, `${nome}.jpg`), type: 'jpeg', quality: 88 });
    }
    await aba.keyboard.press('Escape'); await acende('largada a casa', 'construir');
    // ---- o jornal: a noticia da estacao chega, e o botao se acha e se aperta com o jogo andando
    await aba.evaluate(async () => { const { laco } = window.__sertao; for (let i = 0; i < 3800; i += 100) { laco.avancar(100); await new Promise((r) => { window.requestAnimationFrame(r); }); } });
    await aba.waitForSelector('#jornal-icone:visible', { timeout: 5000 });
    linhas.jornal = await aba.evaluate(() => {
      const b = document.getElementById('jornal-icone'); const r = b.getBoundingClientRect(); const f = 4;
      return [[r.left + r.width / 2, r.top + r.height / 2], [r.left + f, r.top + f], [r.right - f, r.top + f], [r.left + f, r.bottom - f], [r.right - f, r.bottom - f]].map(([x, y]) => b.contains(document.elementFromPoint(x, y)));
    });
    afirmar(linhas.jornal.every(Boolean), `${largura}: o centro e os quatro cantos do botao do jornal respondem a ele ${JSON.stringify(linhas.jornal)}`);
    await semTampa('jornal');
    await fotoInteira(aba, { path: path.join(onde, 'jornal.jpg'), type: 'jpeg', quality: 88 });
    await aba.keyboard.press('p');
    await segurar(aba, '#jornal-icone'); await aba.mouse.up();
    const abriu = await aba.locator('#jornal .papel').isVisible();
    await aba.keyboard.press('Escape'); await aba.keyboard.press('p');
    afirmar(abriu, `${largura}: o clique de 150 ms com o jogo andando abre a folha do jornal`);
    await aba.close();
    // ---- a fase de cerco: a mesa comeca recolhida
    const cerco = await jogo.abrir('?campanha=fase-10-cabedelo&pausado');
    for (let i = 0; i < 12 && await cerco.locator('#falas').isVisible().catch(() => false); i += 1) await cerco.keyboard.press('Escape');
    const mesa = () => cerco.evaluate(() => ({ recolhida: document.body.hasAttribute('data-mesa-recolhida'), menu: document.querySelector('#menu-build').checkVisibility() }));
    const nasce = await mesa();
    await fotoInteira(cerco, { path: path.join(onde, 'cerco.jpg'), type: 'jpeg', quality: 88 });
    await cerco.click('#recolher-mesa'); const pelo = await mesa(); await cerco.click('#recolher-mesa'); await cerco.click('#abas [data-aba="construir"]'); const pela = await mesa();
    afirmar(nasce.recolhida && !nasce.menu && pelo.menu && pela.menu, `${largura}: sem nada liberado a mesa nasce recolhida, e volta pelo botao e pela aba ${JSON.stringify({ nasce, pelo, pela })}`);
    // ---- o fim da partida
    await cerco.evaluate(() => { const j = window.__sertao; const s = j.estado(); j.substituir({ ...s, partida: { fim: 'derrota', tick: s.tick } }); });
    await cerco.waitForSelector('#fim-de-partida:visible', { timeout: 5000 });
    await semEmenda('fim', cerco); await semTampa('fim', cerco);
    const fim = await cerco.evaluate(() => ({ aVista: ['corpo-aba', 'abas', 'faixa-alertas'].filter((id) => document.getElementById(id)?.checkVisibility()), sombra: window.getComputedStyle(document.getElementById('fim-de-partida')).boxShadow !== 'none',
      botoes: [...document.querySelectorAll('#fim-de-partida button')].filter((b) => b.checkVisibility()).map((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }) }));
    afirmar(fim.aVista.length === 0 && fim.sombra && fim.botoes.length > 0 && fim.botoes.every(Boolean), `${largura}: no fim, a mesa sai, o campo escurece e os botoes respondem ${JSON.stringify(fim)}`);
    linhas.fim = fim; linhas.emenda = {};
    for (const q of ['#fim-de-partida', '#fim-de-partida .botoes-do-fim button:not([hidden])']) {
      const v = await emendaNaFoto(cerco, `${q} >> nth=0`); linhas.emenda[q] = v;
      afirmar(v <= 4, `${largura}: a coluna do corte em ${q} difere ${v} em 255 das vizinhas`);
    }
    await fotoInteira(cerco, { path: path.join(onde, 'fim.jpg'), type: 'jpeg', quality: 88 });
    await cerco.close();
    afirmar(jogo.erros.length === 0, `${largura}: ${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
  } finally { await jogo.fechar(); }
  // a folha: uma fileira por movimento, so o pe da tela
  const nomes = ['abrir', 'trocar', 'aba', 'recolher'].filter((n) => (linhas[n]?.quantas ?? 0) > 0);
  const entradas = nomes.flatMap((n) => QUADROS.flatMap((_, i) => ['-i', path.join(onde, `${n}-${i}.png`)]));
  const total = nomes.length * QUADROS.length; const corte = Math.round(altura * 0.32);
  if (total > 0) {
    const filtro = `${Array.from({ length: total }, (_, i) => `[${i}:v]crop=${Math.round(largura * 0.62)}:${corte}:${Math.round(largura * 0.24)}:${altura - corte},scale=620:-2[q${i}]`).join(';')};${Array.from({ length: total }, (_, i) => `[q${i}]`).join('')}xstack=inputs=${total}:layout=${Array.from({ length: total }, (_, i) => { const [c, l] = [i % 3, Math.floor(i / 3)]; return `${c === 0 ? '0' : Array.from({ length: c }, () => 'w0').join('+')}_${l === 0 ? '0' : Array.from({ length: l }, () => 'h0').join('+')}`; }).join('|')}`;
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...entradas, '-filter_complex', filtro, '-q:v', '3', path.join(onde, 'folha.jpg')], { stdio: 'inherit' });
    afirmar(r.status === 0, `${largura}: a folha de quadros foi montada (${nomes.join(', ')})`);
    for (const n of nomes) for (const i of QUADROS.keys()) rmSync(path.join(onde, `${n}-${i}.png`), { force: true });
  }
  writeFileSync(path.join(onde, 'mesa.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, perfil, janela: [largura, altura], quadrosMs: QUADROS, ...linhas, falhas: falhas.filter((f) => f.startsWith(String(largura))) }, null, 2)}\n`);
}
if (falhas.length > 0) process.exitCode = 1;
