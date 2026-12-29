// K-TELA-TELAS-E-TECLADO — toda tela do jogo, em 1366 x 768 e 1920 x 1080, no build: nada fora da janela, nada coberto, texto inteiro; tudo ao
// alcance do Tab, com o foco a vista; o painel nao vaza clique para o mapa; o minimapa leva e traz.
//   node tools/sertao/telas.mjs [--saida docs/propostas/evidencias/telas] [--placa rtx] [--so 1366] [--pontos 0.25, sem placa de video]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { abrirJogo, fotoInteira, lerPlaca, RAIZ } from './navegador.mjs';
import { abrirServidor } from './sala.mjs';

const { apertar } = createRequire(import.meta.url)('../shots/_sala.js');
const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/telas'));
const vila = path.join(RAIZ, 'docs/propostas/evidencias/cadeias/vila.json');
const JANELAS = [[1366, 768], [1920, 1080]].filter(([w]) => opcao('--so', String(w)) === String(w));
const FASES = JSON.parse(readFileSync(path.join(RAIZ, 'tests/helpers/planos-da-campanha.json'), 'utf8'));
const { falhas, afirmar } = caderno();
const linhas = [];
/** Ensaio de um pedaco, que nao vale como prova: --partes menu,fases,partida,tropa */
const partes = opcao('--partes', null)?.split(',') ?? null;
const faz = (parte) => partes === null || partes.includes(parte);

/** O que ha de errado com o que se ve agora. `dentro`: so o que esta por cima (uma caixa aberta), ou a pagina inteira. */
const conferir = (aba, dentro = 'body') => aba.evaluate(async (raiz) => {
  const topo = document.querySelector(raiz);
  if (topo === null) return { controles: 0, textos: 0, problemas: [`sem ${raiz}`] };
  const aVista = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
  const nome = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${Object.entries(e.dataset).slice(0, 2).map(([k, v]) => `[${k}=${v}]`).join('')} "${(e.textContent ?? '').trim().slice(0, 40)}"`;
  const rola = (e) => { const c = window.getComputedStyle(e); return /(auto|scroll)/.test(c.overflowY + c.overflowX) && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1); };
  const problemas = [];
  const controles = [...topo.querySelectorAll('button, select, input, textarea, a[href]')].filter(aVista);
  for (const e of controles) {
    // o que esta numa lista que rola so precisa aparecer quando se rola ate ele
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    await new Promise((r) => { window.requestAnimationFrame(r); });
    const r = e.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) { problemas.push(`fora da janela: ${nome(e)} ${[r.left, r.top, r.right, r.bottom].map(Math.round).join(',')}`); continue; }
    const quem = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (quem !== e && !e.contains(quem) && e.closest('label')?.contains(quem) !== true) problemas.push(`coberto: ${nome(e)} por ${quem === null ? 'nada' : nome(quem)}`);
  }
  // o titulo que so o leitor de tela le ocupa um ponto recortado inteiro: nao aparece, e nao tem como sair cortado
  const soParaLeitor = (e) => { for (let p = e; p !== null; p = p.parentElement) if (window.getComputedStyle(p).clipPath === 'inset(50%)' && p.clientWidth <= 1) return true; return false; };
  let textos = 0;
  const passeio = document.createTreeWalker(topo, window.NodeFilter.SHOW_TEXT);
  for (let n = passeio.nextNode(); n !== null; n = passeio.nextNode()) {
    if ((n.textContent ?? '').trim() === '' || n.parentElement === null || !aVista(n.parentElement) || n.parentElement.closest('option, script, style') !== null || soParaLeitor(n.parentElement)) continue;
    textos += 1;
    const faixa = document.createRange(); faixa.selectNodeContents(n);
    const caixas = [...faixa.getClientRects()].filter((c) => c.width > 1);
    let livre = false;
    for (let pai = n.parentElement; pai !== null && !livre; pai = pai.parentElement) {
      if (rola(pai)) { livre = true; break; }
      const c = window.getComputedStyle(pai);
      if (c.overflowX === 'visible' && c.overflowY === 'visible') continue;
      const p = pai.getBoundingClientRect();
      if (caixas.some((q) => q.left < p.left - 2 || q.right > p.right + 2 || q.top < p.top - 4 || q.bottom > p.bottom + 4)) { problemas.push(`texto cortado: ${nome(n.parentElement)}`); livre = true; }
    }
    if (!livre && caixas.some((q) => q.left < -1 || q.right > window.innerWidth + 1 || q.bottom > window.innerHeight + 1 || q.top < -1)) problemas.push(`texto fora da janela: ${nome(n.parentElement)}`);
  }
  return { controles: controles.length, textos, problemas: [...new Set(problemas)] };
}, dentro);

/** Anda com o Tab ate dar a volta: quais botoes ficaram sem foco, e quais tiveram foco sem marca nenhuma. */
async function comTab(aba, dentro) {
  const pedidos = await aba.evaluate((raiz) => {
    document.activeElement?.blur();
    const lista = [...document.querySelectorAll(`${raiz} button, ${raiz} select, ${raiz} input, ${raiz} textarea`)].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.disabled && e.tabIndex >= 0);
    // a marca do foco e o que MUDA nele: contorno que o botao ja tem parado e enfeite
    for (const [i, e] of lista.entries()) { const c = window.getComputedStyle(e); e.dataset.telaTab = String(i); e.dataset.telaParado = `${c.outline}|${c.outlineOffset}|${c.boxShadow}`; }
    return lista.length;
  }, dentro);
  const vistos = new Set(); const semMarca = [];
  for (let i = 0; i < pedidos * 2 + 60 && vistos.size < pedidos; i += 1) {
    await aba.keyboard.press('Tab');
    const f = await aba.evaluate(() => {
      const e = document.activeElement;
      if (e === null || e.dataset?.telaTab === undefined) return null;
      const c = window.getComputedStyle(e);
      const seVe = (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none';
      const marca = seVe && `${c.outline}|${c.outlineOffset}|${c.boxShadow}` !== e.dataset.telaParado;
      return { n: e.dataset.telaTab, marca, nome: `${e.tagName} ${e.id} ${e.textContent?.trim().slice(0, 30)}` };
    });
    if (f === null || vistos.has(f.n)) continue;
    vistos.add(f.n); if (!f.marca) semMarca.push(f.nome);
  }
  const faltam = await aba.evaluate((v) => {
    const r = [...document.querySelectorAll('[data-tela-tab]')].filter((e) => !v.includes(e.dataset.telaTab)).map((e) => `${e.tagName} ${e.id} ${e.textContent?.trim().slice(0, 30)}`);
    for (const e of document.querySelectorAll('[data-tela-tab]')) { delete e.dataset.telaTab; delete e.dataset.telaParado; }
    return r;
  }, [...vistos]);
  return { pedidos, alcancados: vistos.size, faltam, semMarca };
}

for (const [largura, altura] of JANELAS) {
  const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx'), largura, altura, pontos: Number(opcao('--pontos', process.env.CANGACO_PONTOS ?? '1')) });
  const servidor = await abrirServidor();
  const onde = path.join(pasta, String(largura)); mkdirSync(onde, { recursive: true });
  let placa;
  /** Uma tela: a foto, a conferencia e, onde ha botao, a volta do Tab. */
  const tela = async (aba, nome, { dentro = 'body', tab = true } = {}) => {
    const visto = await conferir(aba, dentro);
    await fotoInteira(aba, { path: path.join(onde, `${nome}.jpg`), type: 'jpeg', quality: 84 });
    const teclado = tab ? await comTab(aba, dentro) : null;
    afirmar(visto.problemas.length === 0, `${largura} ${nome}: ${visto.controles} controles, ${visto.textos} textos${visto.problemas.length === 0 ? '' : ` — ${visto.problemas.slice(0, 6).join(' | ')}`}`);
    if (teclado !== null) afirmar(teclado.faltam.length === 0 && teclado.semMarca.length === 0, `${largura} ${nome}: Tab alcanca ${teclado.alcancados} de ${teclado.pedidos}${teclado.faltam.length > 0 ? `, faltam ${teclado.faltam.slice(0, 4).join(' | ')}` : ''}${teclado.semMarca.length > 0 ? `, sem marca ${teclado.semMarca.slice(0, 4).join(' | ')}` : ''}`);
    linhas.push({ largura, altura, nome, ...visto, teclado });
  };
  const comEnter = async (aba, seletor) => { await aba.focus(seletor); await aba.keyboard.press('Enter'); };
  try {
    // ------------------------------------------------------------ o menu, so com o teclado
    if (faz('menu')) {
    const menu = await jogo.abrir('?menu', { ate: '#menu-inicial button[data-acao]' });
    placa ??= await lerPlaca(menu);
    await tela(menu, 'menu');
    for (const [acao, volta] of [['novo', 'voltar'], ['carregar', 'voltar']]) {
      await comEnter(menu, `#menu-inicial button[data-acao="${acao}"]`);
      await menu.waitForSelector(`#menu-inicial [data-tela="${acao}"]:visible`);
      await tela(menu, `menu-${acao}`);
      await comEnter(menu, `#menu-inicial [data-tela="${acao}"] button[data-acao="${volta}"]`);
    }
    await comEnter(menu, '#menu-inicial button[data-acao="opcoes"]');
    await menu.waitForSelector('#opcoes-de-som:visible');
    await tela(menu, 'menu-opcoes', { dentro: '#opcoes-de-som' });
    await menu.keyboard.press('Escape');
    afirmar(await menu.locator('#opcoes-de-som').isHidden(), `${largura}: Esc fecha as opcoes`);
    await comEnter(menu, '#menu-inicial button[data-acao="ajuda"]');
    await menu.waitForSelector('#ajuda:visible');
    await tela(menu, 'menu-ajuda', { dentro: '#ajuda' });
    await menu.keyboard.press('Escape');
    afirmar(await menu.locator('#ajuda').isHidden(), `${largura}: Esc fecha a ajuda`);
    // a campanha com tudo aberto mostra os dez nomes: o progresso e o que o jogo grava quando se vence
    await menu.evaluate((quantas) => { window.localStorage.setItem('cangaco.campanha', JSON.stringify({ vencidas: Array.from({ length: quantas }, (_, i) => i + 1) })); }, Object.keys(FASES).length);
    await menu.reload(); await menu.waitForSelector('#menu-inicial button[data-acao="novo"]');
    await comEnter(menu, '#menu-inicial button[data-acao="novo"]');
    await comEnter(menu, '#menu-inicial button[data-acao="campanha"]');
    await tela(menu, 'menu-campanha');
    for (let n = 1; n <= 10; n += 1) {
      const botao = menu.locator(`#menu-inicial button[data-acao="fase-${n}"]`);
      if (await botao.getAttribute('aria-disabled') === 'true') continue;
      await botao.focus(); await menu.keyboard.press('Enter');
      await tela(menu, `menu-fase-${n}`, { tab: n === 1 });
      await comEnter(menu, '#menu-inicial [data-tela="fase"] button[data-acao="voltar"]');
    }
    await menu.close();

    }
    // ------------------------------------------------------------ as dez fases: todas as falas, os objetivos e o fim
    if (faz('fases')) {
    for (const [i, fase] of Object.keys(FASES).entries()) {
      const aba = await jogo.abrir(`?campanha=${fase}&pausado`);
      await aba.waitForSelector('#falas:visible');
      for (let f = 1; f <= 12 && await aba.locator('#falas').isVisible(); f += 1) {
        await tela(aba, `${fase}-fala-${f}`, { dentro: '#falas', tab: i === 0 && f === 1 });
        await comEnter(aba, '#falas [data-acao="continuar"]');
      }
      afirmar(await aba.locator('#falas').isHidden(), `${largura} ${fase}: as falas da abertura acabam`);
      await tela(aba, `${fase}-partida`, { tab: i === 0 });
      for (const fim of ['derrota', 'vitoria']) {
        await aba.evaluate((r) => { const j = window.__sertao; const s = j.estado(); j.substituir({ ...s, partida: { fim: r, tick: s.tick } }); }, fim);
        const mostrou = await aba.waitForSelector('#fim-de-partida:visible, #falas:visible', { timeout: 5000 }).then(() => true, () => false);
        afirmar(mostrou, `${largura} ${fase}: o fim (${fim}) aparece`);
        if (!mostrou) continue;
        for (let f = 0; f < 12 && await aba.locator('#falas').isVisible(); f += 1) { await tela(aba, `${fase}-fecho-${f + 1}`, { dentro: '#falas', tab: false }); await comEnter(aba, '#falas [data-acao="continuar"]'); }
        await aba.waitForSelector('#fim-de-partida:visible', { timeout: 5000 });
        await tela(aba, `${fase}-${fim}`, { dentro: '#fim-de-partida', tab: i === 0 });
        await aba.evaluate(() => { const j = window.__sertao; const { partida: _p, ...s } = j.estado(); j.substituir(s); });
      }
      await aba.close();
    }

    }
    // ------------------------------------------------------------ a partida: abas, um painel de cada casa, salvar e carregar
    if (faz('partida')) {
    const aba = await jogo.abrir('?pausado');
    await aba.keyboard.press('Escape');
    if (existsSync(vila)) await aba.evaluate((texto) => { const { estado } = JSON.parse(texto); delete estado.descoberto; window.__sertao.substituir(estado); }, readFileSync(vila, 'utf8'));
    else afirmar(false, `${largura}: falta a vila de tools/sertao/cadeias.mjs`);
    for (const nome of ['construir', 'distribuicao', 'estatisticas', 'opcoes']) { await comEnter(aba, `#abas [data-aba="${nome}"]`); await tela(aba, `aba-${nome}`); }
    for (const acao of ['salvar', 'carregar']) {
      await comEnter(aba, `#opcoes [data-acao="abrir-${acao}"]`);
      await aba.waitForSelector('#gavetas:visible');
      await tela(aba, `${acao}`, { dentro: '#gavetas' });
      await aba.keyboard.press('Escape');
      afirmar(await aba.locator('#gavetas').isHidden(), `${largura}: Esc fecha ${acao}`);
    }
    await comEnter(aba, '#abas [data-aba="construir"]');
    const casas = await aba.evaluate(() => { const s = window.__sertao.estado(); const v = new Map(); for (const id of s.predios.ordem) { const p = s.predios.porId[id]; if (p.lado === 0 && !v.has(`${p.tipo}-${p.estado}`)) v.set(`${p.tipo}-${p.estado}`, id); } return [...v]; });
    for (const [nome, id] of casas) {
      const p = await aba.evaluate((qual) => {
        const { palco, estado } = window.__sertao; const c = estado().predios.porId[qual];
        palco.definirZoom(44); palco.centrarEm({ gx: c.gx + 1, gy: c.gy + 1 });
        return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula({ gx: c.gx + 1, gy: c.gy }); r({ x: t.x, y: t.y }); }); });
      }, id);
      await aba.mouse.click(p.x, p.y);
      const abriu = await aba.waitForFunction((qual) => document.querySelector('#painel-predio')?.dataset.predioAberto === qual, id, { timeout: 4000 }).then(() => true, () => false);
      afirmar(abriu, `${largura} ${nome}: o clique abre o painel`);
      if (abriu) await tela(aba, `painel-${nome}`, { dentro: '#barra', tab: false });
      await aba.keyboard.press('Escape');
    }

    // ------------------------------------------------------------ o painel nao vaza para o mapa, com o jogo andando
    const retrato = () => aba.evaluate(() => { const { palco } = window.__sertao; const texto = window.__cangaco.gravacao(); const g = texto === null ? null : JSON.parse(texto); return { vista: [palco.vista.x, palco.vista.z, palco.vista.pxPorCelula], ordens: g === null ? 0 : g.entradas.length, tropa: [...window.__cangaco.selecaoMilitar], ferramenta: window.__cangaco.ferramentaAtiva }; });
    await aba.keyboard.press('p');
    const antes = await retrato();
    const barra = await aba.locator('#corpo-aba').boundingBox();
    // uma beira sem botao: o clique e a roda morrem no painel
    for (const [x, y] of [[barra.x + 4, barra.y + barra.height - 6], [barra.x + barra.width / 2, barra.y + barra.height - 6]]) {
      await aba.mouse.move(x, y); await aba.mouse.down({ button: 'right' }); await aba.waitForTimeout(150); await aba.mouse.up({ button: 'right' });
      await aba.mouse.wheel(0, 240);
    }
    await aba.mouse.move(barra.x + 4, barra.y + barra.height - 6); await aba.mouse.down(); await aba.waitForTimeout(150);
    await aba.mouse.move(barra.x + barra.width + 300, barra.y + 60, { steps: 6 }); await aba.mouse.up();
    await aba.waitForTimeout(400);
    const depois = await retrato();
    afirmar(JSON.stringify(depois) === JSON.stringify(antes), `${largura}: botao direito, roda e arrasto que nascem no painel nao mexem no mapa ${JSON.stringify({ antes, depois })}`);
    // fechado, o painel nao fica no caminho: cada ponto do mapa responde o mapa, ou algo que se ve
    const estorvos = await aba.evaluate(() => {
      const r = document.querySelector('#jogo canvas').getBoundingClientRect(); const maus = new Set();
      for (let y = r.top + 8; y < r.bottom; y += 24) for (let x = r.left + 8; x < r.right; x += 24) {
        const e = document.elementFromPoint(x, y);
        if (e === null || e.tagName === 'CANVAS' || e.closest('#jogo') !== null) continue;
        let dono = e; while (dono.parentElement !== null && dono.parentElement !== document.body) dono = dono.parentElement;
        const c = window.getComputedStyle(e);
        const seVe = dono.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && (e.textContent.trim() !== '' || c.backgroundImage !== 'none' || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.borderTopWidth !== '0px' || c.borderImageSource !== 'none' || window.getComputedStyle(e, '::before').backgroundImage !== 'none' || e.tagName === 'IMG');
        if (!seVe) maus.add(`${dono.id || dono.tagName} > ${e.tagName}.${e.className}`);
      }
      return [...maus];
    });
    afirmar(estorvos.length === 0, `${largura}: nada invisivel por cima do mapa ${estorvos.join(' | ')}`);
    // aba apertada com o jogo andando, 150 ms sob o dedo
    for (const nome of ['estatisticas', 'construir']) {
      const b = await aba.locator(`#abas [data-aba="${nome}"]`).boundingBox();
      await aba.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up();
      afirmar(await aba.evaluate((n) => document.body.dataset.corpo === (n === 'construir' ? 'grade' : n), nome), `${largura}: a aba ${nome} abre com o jogo andando`);
    }
    await aba.keyboard.press('p');

    // ------------------------------------------------------------ o minimapa leva e traz
    const mini = aba.locator('#minimapa canvas').first();
    const centro = () => aba.evaluate(() => { const { vista } = window.__sertao.palco; return { gx: vista.x, gy: vista.z }; });
    const ir = async (c) => {
      const m = await mini.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x + e.clientLeft + Number(e.dataset.x0), y: r.y + e.clientTop + Number(e.dataset.y0), px: Number(e.dataset.pxPorTile) }; });
      await aba.mouse.move(m.x + c.gx * m.px, m.y + c.gy * m.px);
      await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(100);
      return centro();
    };
    const casa = await centro();
    const longe = await ir({ gx: 90, gy: 90 });
    const devolta = await ir(casa);
    const perto = (a, b, folga) => Math.abs(a.gx - b.gx) <= folga && Math.abs(a.gy - b.gy) <= folga;
    afirmar(perto(longe, { gx: 90, gy: 90 }, 3) && perto(devolta, casa, 3), `${largura}: minimapa de ${JSON.stringify(casa)} a ${JSON.stringify(longe)} e de volta a ${JSON.stringify(devolta)}`);
    // K-TELA-HUD-GIBAO: os quatro cantos do mapa valem, mesmo debaixo do aro redondo
    for (const [gx, gy] of [[2, 2], [125, 2], [2, 125], [125, 125]]) {
      const c = await ir({ gx, gy });
      afirmar(Math.abs(c.gx - gx) < 45 && Math.abs(c.gy - gy) < 45, `${largura}: o canto ${gx},${gy} do minimapa leva a camera a ${JSON.stringify(c)}`);
    }
    await ir(casa);

    // ------------------------------------------------------------ o tempo e a mesa da HUD
    const tempo = () => aba.evaluate(() => ({ pausado: window.__sertao.laco.pausado, velocidade: window.__sertao.laco.velocidade, vivos: [...document.querySelectorAll('#tempo [aria-pressed="true"]')].map((b) => b.dataset.tempo) }));
    for (const [botao, quer] of [['3', { pausado: true, velocidade: 3, vivos: ['pausa', '3'] }], ['pausa', { pausado: false, velocidade: 3, vivos: ['3'] }], ['1', { pausado: false, velocidade: 1, vivos: ['1'] }], ['pausa', { pausado: true, velocidade: 1, vivos: ['pausa', '1'] }]]) {
      await aba.click(`#tempo [data-tempo="${botao}"]`); await aba.waitForTimeout(300);
      const deu = await tempo();
      afirmar(JSON.stringify(deu) === JSON.stringify(quer), `${largura}: o botao ${botao} do tempo deixa ${JSON.stringify(deu)}`);
    }
    const mesa = () => aba.locator('#menu-build').isVisible();
    await aba.click('#recolher-mesa');
    const some = !await mesa();
    await aba.click('#abas [data-aba="construir"]');
    const volta = await mesa();
    await aba.click('#recolher-mesa'); await aba.click('#recolher-mesa');
    afirmar(some && volta && await mesa(), `${largura}: a mesa se recolhe, e volta pela aba e pelo botao`);
    await aba.close();

    }
    // ------------------------------------------------------------ a tropa, a primeira partida e a sala
    if (faz('tropa')) {
    const tropa = await jogo.abrir('?recorte&pausado');
    await tropa.keyboard.press('Escape');
    const soldado = await tropa.evaluate(() => { const { palco, estado } = window.__sertao; const s = estado(); const u = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((v) => v.tipo === 'militia' && v.lado === 0); palco.definirZoom(60); palco.centrarEm(u); return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula(u); const q = document.querySelector('#jogo canvas').getBoundingClientRect(); r({ x: q.left + t.x, y: q.top + t.y - 12 }); }); }); });
    await tropa.mouse.click(soldado.x, soldado.y);
    afirmar(await tropa.waitForSelector('#painel-grupo:visible', { timeout: 4000 }).then(() => true, () => false), `${largura}: o clique no soldado abre o painel da tropa`);
    await tela(tropa, 'tropa');
    // K-TELA-ORDENS-DA-TROPA-UMA-VEZ: cada ordem num lugar so, na mesa, com a tropa por tipo e a condicao
    const ordens = await tropa.evaluate(() => {
      const aVista = (e) => e.checkVisibility({ visibilityProperty: true });
      const onde = {};
      for (const acao of ['alimentar', 'menos-colunas', 'mais-colunas', 'parar', 'dividir', 'juntar', 'investida', 'converter']) {
        const botoes = [...document.querySelectorAll(`[data-acao="${acao}"], [data-espelha="${acao}"]`)];
        onde[acao] = { cabe: document.querySelector(`#painel-grupo [data-acao="${acao}"]`)?.hidden === false, vistos: botoes.filter(aVista).length };
      }
      return { onde, composicao: aVista(document.querySelector('#painel-grupo .tropa-por-tipo li')), condicao: aVista(document.querySelector('#painel-grupo [data-grupo="condicao"]')) };
    });
    const repetidas = Object.entries(ordens.onde).filter(([, o]) => o.vistos !== (o.cabe ? 1 : 0)).map(([acao]) => acao);
    afirmar(repetidas.length === 0 && ordens.composicao && ordens.condicao, `${largura}: cada ordem da tropa aparece uma vez, na mesa (fora do lugar: ${repetidas.join(', ') || 'nenhuma'}), com a tropa por tipo e a condicao`);
    const mandou = await tropa.evaluate(() => { const g = () => (JSON.parse(window.__cangaco.gravacao()).entradas ?? []).flatMap((e) => e.comandos).filter((c) => c.type === 'FeedUnits').length; return g(); });
    const alimentar = await tropa.locator('#painel-grupo [data-acao="alimentar"]').boundingBox();
    await tropa.mouse.move(alimentar.x + alimentar.width / 2, alimentar.y + alimentar.height / 2); await tropa.mouse.down(); await tropa.waitForTimeout(150); await tropa.mouse.up();
    await tropa.evaluate(() => { window.__sertao.laco.avancar(1); });
    const depois = await tropa.evaluate(() => (JSON.parse(window.__cangaco.gravacao()).entradas ?? []).flatMap((e) => e.comandos).filter((c) => c.type === 'FeedUnits').length);
    afirmar(depois === mandou + 1, `${largura}: Alimentar, na mesa, manda uma ordem so (${mandou} antes, ${depois} depois)`);
    // K-TELA-AVISO-QUE-SE-LE: com atirador na mao, a barra diz o que e o chao riscado; com a tropa de faca, nada
    const legenda = () => tropa.evaluate(async () => {
      for (let i = 0; i < 3; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
      const barra = document.querySelector('#corpo-aba'); const linha = barra.querySelector('.legenda-do-alcance'); const r = (e) => e.getBoundingClientRect();
      const visivel = linha?.checkVisibility({ visibilityProperty: true }) === true;
      const partes = [...barra.querySelectorAll('#painel-grupo :is(h2, .tropa-por-tipo li, button, .legenda-da-vida)')].filter((e) => e.checkVisibility());
      const cobre = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      const amostra = linha?.querySelector('i');
      return {
        visivel, texto: linha?.textContent ?? '', celulas: window.__sertao.palco.mundo.sinais.alcance.celulas, riscada: amostra !== null && amostra !== undefined && window.getComputedStyle(amostra).backgroundImage.includes('gradient'),
        cobertas: visivel ? partes.filter((e) => cobre(r(linha), r(e))).length : 0,
        cortada: visivel && (linha.scrollWidth > linha.clientWidth + 1 || r(linha).bottom > window.innerHeight || r(linha).top < r(barra).top || r(linha).left < r(barra).left), retratos: barra.querySelectorAll('.tropa-por-tipo li').length,
      };
    });
    afirmar(await tropa.locator('.legenda-da-ameaca').isHidden(), `${largura}: sem ameaca a vista nao ha legenda dela`);
    const semAtirador = await legenda();
    const atirador = await tropa.evaluate(() => { const { palco, estado } = window.__sertao; const s = estado(); const u = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((v) => v.tipo === 'bowman' && v.lado === 0); palco.centrarEm(u); return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula(u); r({ x: t.x, y: t.y - 12 }); }); }); });
    await tropa.mouse.click(atirador.x, atirador.y);
    await tropa.waitForFunction(() => window.__sertao.palco.mundo.sinais.alcance.celulas > 0, null, { timeout: 4000 }).catch(() => {});
    const comAtirador = await legenda();
    await tela(tropa, 'tropa-com-alcance');
    afirmar(semAtirador.celulas === 0 && !semAtirador.visivel, `${largura}: sem atirador nao ha chao riscado nem legenda`);
    afirmar(comAtirador.celulas > 0 && comAtirador.visivel && comAtirador.riscada && /alcance/i.test(comAtirador.texto), `${largura}: ${comAtirador.celulas} celulas riscadas, e a barra diz "${comAtirador.texto}" com a amostra ao lado`);
    afirmar(!comAtirador.cortada && comAtirador.cobertas === 0 && comAtirador.retratos > 0, `${largura}: a legenda nao corta nem cobre nome, retrato ou botao`);
    // K-TELA-DICA-FORA-DA-LUTA: a vida tem nome e cor; a dica vira etiqueta com tropa na mao, abre no clique e volta sozinha; o minimapa enche a moldura
    const vida = await tropa.evaluate(() => {
      const barra = document.querySelector('#corpo-aba'); const r = (e) => e.getBoundingClientRect(); const linha = barra.querySelector('.legenda-da-vida');
      const outros = [...barra.querySelectorAll('#painel-grupo :is(h2, .tropa-por-tipo li, button, .legenda-do-alcance)')].filter((e) => e.checkVisibility());
      const cobre = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      const cor = (faixa) => { const i = barra.querySelector('.tropa-por-tipo .medida i'); const era = i.className; i.className = faixa; const c = window.getComputedStyle(i).borderImageSource; i.className = era; return c; };
      return { texto: linha?.textContent, cobertas: outros.filter((e) => cobre(r(linha), r(e))).length, dentro: r(linha).top >= r(barra).top && r(linha).bottom <= r(barra).bottom, cores: ['verde', 'ambar', 'vermelho'].map(cor), amostras: [...linha.querySelectorAll('i')].map((i) => window.getComputedStyle(i).borderImageSource) };
    });
    afirmar(vida.texto === 'Vida' && vida.cobertas === 0 && vida.dentro && new Set(vida.cores).size === 3 && JSON.stringify(vida.cores) === JSON.stringify(vida.amostras), `${largura}: a barra da tropa diz o que e a vida, em tres cores, sem cobrir nada ${JSON.stringify(vida)}`);
    // K-TELA-TROPA-DE-MUITAS-CLASSES: a mesma fileira, com cada soldado de uma classe, escolhida com a caixa do mouse
    const TIPOS = ['militia', 'axe_fighter', 'sword_fighter', 'bowman', 'crossbowman', 'lance_carrier', 'pikeman', 'scout', 'knight', 'rebel', 'rogue', 'vagabond', 'barbarian', 'warrior'];
    for (const quantas of [6, 8, 13]) {
      const mista = await jogo.abrir('?recorte&pausado');
      const cantos = await mista.evaluate(({ tipos, n }) => {
        const { palco, estado, substituir, laco } = window.__sertao; const s = estado(); let i = 0;
        const porId = Object.fromEntries(Object.entries(s.unidades.porId).map(([id, u]) => [id, u.lado === 0 && tipos.includes(u.tipo) ? { ...u, tipo: tipos[i++ % n] } : u]));
        // K-TELA-AMEACA-POR-CIMA: um atirador, um cavalo e uma carga do outro lado, perto da fileira, para a legenda aparecer cheia
        const modelo = Object.values(porId).find((u) => u.lado === 0 && tipos.includes(u.tipo));
        const contra = [['ameaca-tiro', 'bowman', 34, 45, 'ocioso'], ['ameaca-cavalo', 'knight', 37, 44, 'ocioso'], ['ameaca-mao', 'militia', 40, 44, 'em_carga']];
        for (const [id, tipo, gx, gy, fsm] of contra) porId[id] = { ...modelo, id, tipo, lado: 1, gx, gy, fsm, direcao: 0 };
        laco.avancar(1);
        substituir({ ...s, unidades: { ...s.unidades, porId, ordem: [...s.unidades.ordem, ...contra.map(([id]) => id)] } });
        palco.definirZoom(48); palco.centrarEm({ gx: 38, gy: 40 });
        return [palco.telaDaCelula({ gx: 32, gy: 37 }), palco.telaDaCelula({ gx: 42, gy: 40 })];
      }, { tipos: TIPOS, n: quantas });
      await mista.mouse.move(cantos[0].x, cantos[0].y); await mista.mouse.down(); await mista.mouse.move(cantos[1].x, cantos[1].y, { steps: 10 }); await mista.mouse.up();
      await mista.waitForSelector('#painel-grupo:visible', { timeout: 4000 }).catch(() => {});
      const mesa = await mista.evaluate(async () => {
        for (let i = 0; i < 3; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
        const r = (e) => e.getBoundingClientRect(); const texto = (e) => { const f = document.createRange(); f.selectNodeContents(e); return f.getBoundingClientRect(); };
        const cruza = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        const dentro = (a, b) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
        const pecas = [...document.querySelectorAll('#corpo-aba, #painel-grupo > *, .tropa-por-tipo > *')].filter((e) => e.checkVisibility()); const vizinhos = ['#abas', '#minimapa'].map((q) => r(document.querySelector(q)));
        const cartoes = [...document.querySelectorAll('.tropa-por-tipo li')]; const legenda = document.querySelector('.legenda-da-ameaca');
        const outros = [...document.querySelectorAll('#painel-grupo :is(button, h2, .tropa-por-tipo li, .legenda-da-vida, .legenda-do-alcance)')].filter((e) => e.checkVisibility());
        return { ameacas: [...legenda.querySelectorAll('span')].filter((e) => e.checkVisibility()).map((e) => e.dataset.classe), sinais: window.__sertao.palco.mundo.sinais.luta.sinais.map((q) => q.classe), legendaCobre: outros.filter((e) => cruza(r(legenda), r(e))).length, classes: cartoes.length, porCima: pecas.filter((e) => vizinhos.some((v) => cruza(r(e), v))).length, fora: pecas.filter((e) => !dentro(r(e), r(document.querySelector('#corpo-aba')))).length,
          apertados: cartoes.filter((c) => { const nome = texto(c.querySelector('.nome')); return !dentro(nome, r(c)) || cruza(nome, r(c.querySelector('.medida'))) || cruza(nome, r(c.querySelector('b'))) || r(c.querySelector('img')).height < 20; }).map((c) => c.querySelector('.nome').textContent) };
      });
      afirmar(new Set(mesa.sinais).size === 3 && mesa.ameacas.length === 3 && mesa.legendaCobre === 0, `${largura}: com ${quantas} classes a legenda da ameaca mostra as tres formas sem cobrir nada ${JSON.stringify([mesa.sinais, mesa.ameacas, mesa.legendaCobre])}`);
      afirmar(mesa.classes === quantas && mesa.porCima === 0 && mesa.fora === 0 && mesa.apertados.length === 0, `${largura}: com ${quantas} classes a mesa da tropa cabe no lugar dela ${JSON.stringify(mesa)}`);
      await tela(mista, `tropa-${quantas}-classes`);
      await mista.close();
    }
    const comDica = await jogo.abrir('?recorte&pausado');
    const caixa = () => comDica.evaluate(async () => {
      for (let i = 0; i < 2; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
      const d = document.querySelector('#dica'); const barra = document.querySelector('#corpo-aba'); const r = d.getBoundingClientRect();
      const m = window.__sertao.palco.desenhista.domElement.getBoundingClientRect();
      return { visivel: d.checkVisibility(), dica: d.dataset.dica ?? null, recolhida: d.classList.contains('recolhida'), altura: Math.round(r.height), parte: Math.round((1000 * r.width * r.height) / (m.width * m.height)) / 10, naBarra: barra.checkVisibility() && r.bottom > barra.getBoundingClientRect().top };
    });
    await comDica.evaluate(() => { window.__sertao.laco.avancar(1); });
    const solta = await caixa();
    const homem = await comDica.evaluate(() => { const { palco, estado } = window.__sertao; const s = estado(); const u = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((v) => v.tipo === 'militia' && v.lado === 0); palco.definirZoom(60); palco.centrarEm(u); return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula(u); const c = palco.desenhista.domElement.getBoundingClientRect(); r({ x: c.left + t.x, y: c.top + t.y }); }); }); });
    await comDica.mouse.click(homem.x, homem.y); await comDica.waitForSelector('#painel-grupo:visible', { timeout: 4000 }).catch(() => {});
    const naLuta = await caixa();
    await tela(comDica, 'tropa-com-dica');
    await apertar(comDica, '#dica .titulo');
    const reaberta = await caixa();
    await comDica.keyboard.press('Escape');
    const depoisDaLuta = await caixa();
    afirmar(solta.visivel && !solta.recolhida && naLuta.visivel && naLuta.recolhida && naLuta.altura <= 34 && !naLuta.naBarra && naLuta.dica === solta.dica, `${largura}: com tropa na mao a dica cabe numa linha, fora da barra ${JSON.stringify({ solta, naLuta })}`);
    afirmar(reaberta.visivel && !reaberta.recolhida && reaberta.dica === solta.dica && depoisDaLuta.visivel && !depoisDaLuta.recolhida, `${largura}: o clique na etiqueta abre a caixa, e soltar a tropa tambem ${JSON.stringify({ reaberta, depoisDaLuta })}`);
    // o nome da estacao: o claro da letra contra o tom do meio do que esta atras dela, lido na foto
    const estacao = await comDica.evaluateHandle(() => [...document.querySelectorAll('#gibao *')].find((e) => e.children.length === 0 && /\d:\d\d$/.test((e.textContent ?? '').trim()) && e.checkVisibility()) ?? null);
    const contraste = estacao.asElement() === null ? 0 : await comDica.evaluate(async ({ foto, cor }) => {
      const i = new window.Image(); i.src = `data:image/png;base64,${foto}`; await i.decode();
      const tela2 = document.createElement('canvas'); tela2.width = i.width; tela2.height = i.height; const g = tela2.getContext('2d'); g.drawImage(i, 0, 0);
      const luz = (c) => [0.2126, 0.7152, 0.0722].reduce((n, k, j) => { const v = c[j] / 255; return n + k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
      const d = g.getImageData(0, 0, i.width, i.height).data; const tons = [];
      for (let k = 0; k < d.length; k += 4) tons.push(luz([d[k], d[k + 1], d[k + 2]]));
      tons.sort((x, y) => x - y);
      const [a, b] = [luz(cor.match(/[\d.]+/g).map(Number)), tons[tons.length >> 1]];
      return Math.round((100 * (Math.max(a, b) + 0.05)) / (Math.min(a, b) + 0.05)) / 100;
    }, { foto: (await estacao.asElement().screenshot()).toString('base64'), cor: await estacao.evaluate((e) => window.getComputedStyle(e).color) });
    afirmar(contraste >= 4.5, `${largura}: o nome da estacao se le sobre o fundo dele, ${contraste} para 1`);
    // acabou a partida com a dica aberta: nem caixa, nem etiqueta
    for (const fim of ['derrota', 'vitoria']) {
      await comDica.evaluate((r) => { const j = window.__sertao; const s = j.estado(); j.substituir({ ...s, partida: { fim: r, tick: s.tick } }); }, fim);
      const veio = await comDica.waitForSelector('#fim-de-partida:visible', { timeout: 5000 }).then(() => true, () => false);
      const sobra = await comDica.evaluate(() => [...document.querySelectorAll('#dica, #dica *, #dica-ajuda')].filter((e) => e.checkVisibility()).length);
      afirmar(veio && depoisDaLuta.visivel && sobra === 0, `${largura}: na tela da ${fim} nao sobra caixa nem etiqueta de dica (${sobra})`);
      await tela(comDica, `fim-com-dica-${fim}`, { dentro: '#fim-de-partida' });
      await comDica.evaluate(() => { const j = window.__sertao; const { partida: _p, ...s } = j.estado(); j.substituir(s); });
    }
    await comDica.close();
    const mini = await tropa.evaluate(() => { const c = document.querySelector('#minimapa canvas'); const lado = Math.min(c.width, c.height); return { largura: c.width, altura: c.height, pxPorTile: Number(c.dataset.pxPorTile), sobra: Math.round((50 * (c.width - lado)) / c.width * 10) / 10 }; });
    if (altura >= 900) afirmar(mini.sobra <= 10, `${largura}: o minimapa enche a moldura ${JSON.stringify(mini)}`);
    await tropa.close();
    const guiada = await jogo.abrir('?menu', { ate: '#menu-inicial button[data-acao="aprender"]' });
    await comEnter(guiada, '#menu-inicial button[data-acao="aprender"]');
    await guiada.waitForFunction(() => window.__cangaco?.pronto === true, null, { timeout: 90_000 });
    await tela(guiada, 'aprender');
    await guiada.close();
    const sala = await jogo.abrir(`?sala=nova&servidor=${servidor.endereco}`, { ate: '#saguao-nome' });
    await tela(sala, 'sala-nome');
    await sala.fill('#saguao-nome', 'Maria das Dores'); await comEnter(sala, '[data-acao="criar-sala"]');
    await sala.waitForSelector('#saguao-link');
    await sala.selectOption('[data-campo="mapa"]', 'quatro-cantos');
    await sala.waitForFunction(() => document.querySelectorAll('.saguao-vaga').length === 4);
    await tela(sala, 'sala-quatro-vagas');
    await sala.close();
    }
    afirmar(jogo.erros.length === 0, `${largura}: ${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
  } finally { servidor.fechar(); await jogo.fechar(); }
  writeFileSync(path.join(onde, 'telas.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, pontosPorPonto: Number(opcao('--pontos', process.env.CANGACO_PONTOS ?? '1')), ensaio: partes !== null, placa, janela: [largura, altura], telas: linhas.filter((l) => l.largura === largura), falhas: falhas.filter((f) => f.startsWith(String(largura))), erros: jogo.erros }, null, 2)}\n`);
}
if (falhas.length > 0) process.exitCode = 1;
