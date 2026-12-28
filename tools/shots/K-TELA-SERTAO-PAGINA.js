'use strict';
// K-TELA-SERTAO-PAGINA — a mesma partida nas tres paginas. Em cada uma, o MOUSE de verdade traca a mesma rua, planta o mesmo
// predio, escolhe a mesma tropa e da a mesma ordem; o roteiro compara mapa, lado, hash de partida, comandos gravados e o hash
// de cada passo. Na pagina nova confere tambem cada requisicao do navegador (nada do visual antigo) e o clique despausado (§8).
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, URL } = require('node:url');
const { retanguloDoCanvas, pontoDoTileNaTela, pontoParaApertar } = require('./_canvas');

const PAGINAS = [{ nome: '2d', caminho: '/' }, { nome: '3d-anterior', caminho: '/three.html' }, { nome: 'sertao', caminho: '/sertao.html' }];
const TILE_PX = 64;

async function abrir(page, caminho, busca) {
  const origem = new URL(page.url()).origin;
  await page.goto(`${origem}${caminho}${busca}`);
  await page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__cangaco.hashDoEstado), null, { timeout: 60_000 });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
}

/** Centro da celula na tela, com a celula `centro` no meio da vista. */
async function pontos(page, nome, centro, tiles) {
  const canvas = await retanguloDoCanvas(page);
  if (nome === '2d') {
    const { zoom } = await page.evaluate(() => window.__cangaco.camera);
    const scroll = { scrollX: (centro.gx + 0.5) * TILE_PX - canvas.width / 2, scrollY: (centro.gy + 0.5) * TILE_PX - canvas.height / 2 };
    await page.evaluate((s) => { window.__cangaco.fixarCamera(s); }, scroll);
    await page.waitForTimeout(150);
    const camera = await page.evaluate(() => window.__cangaco.camera);
    if (camera.zoom !== zoom) throw new Error('o zoom mudou sozinho');
    return tiles.map((t) => pontoDoTileNaTela(canvas, t, camera, TILE_PX));
  }
  return page.evaluate(({ qual, c, ts }) => {
    if (qual === 'sertao') { window.__sertao.palco.centrarEm(c); return ts.map((t) => window.__sertao.palco.telaDaCelula(t)); }
    window.__migRender.centrar(c);
    return ts.map((t) => window.__migRender.projetar(t));
  }, { qual: nome, c: centro, ts: tiles });
}

async function apertar(page, seletor) {
  const p = await pontoParaApertar(page, seletor);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
}

async function arrastar(page, de, ate, botao = 'left') {
  await page.mouse.move(de.x, de.y);
  await page.mouse.down({ button: botao });
  await page.mouse.move(ate.x, ate.y, { steps: 12 });
  await page.mouse.up({ button: botao });
}

/** `n` passos, com o hash de cada um. */
function andar(page, n) {
  return page.evaluate((k) => {
    const hashes = [];
    for (let i = 0; i < k; i += 1) { window.__cangaco.avancar(1); hashes.push(window.__cangaco.hashDoEstado()); }
    return hashes;
  }, n);
}

const comandos = (page) => page.evaluate(() => JSON.parse(window.__cangaco.gravacao()).entradas);
const mapaDaPagina = (page) => page.evaluate(() => window.__cangacoPartida.mapa());

/** Vila: uma rua por arrasto, uma planta aceita, uma recusada em cima dela, e o cancelamento pelo botao direito. */
async function vila(page, nome) {
  const lote = { gx: 36, gy: 40 };
  const [a, b, casa, centro] = await pontos(page, nome, { gx: 33, gy: 38 }, [{ gx: 28, gy: 37 }, { gx: 38, gy: 37 }, lote, { gx: 33, gy: 38 }]);
  await apertar(page, '[data-ferramenta="estrada"]');
  await arrastar(page, a, b);
  await apertar(page, '[data-predio="schoolhouse"]');
  await page.mouse.click(casa.x, casa.y);
  await page.mouse.click(casa.x, casa.y);
  await page.mouse.click(centro.x, centro.y, { button: 'right' });
  await page.waitForTimeout(80);
  return andar(page, 300);
}

/** Escaramuca: a caixa em volta da tropa, a marcha com direcao arrastada e uma segunda ordem no meio do caminho. */
async function tropa(page, nome) {
  const caixa = await page.evaluate(() => {
    const e = JSON.parse(window.__cangacoPartida.estadoSerializado());
    const soldados = e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.lado === 0 && ['militia', 'axe_fighter', 'sword_fighter', 'bowman', 'crossbowman', 'lance_carrier', 'pikeman', 'scout', 'knight'].includes(u.tipo));
    const xs = soldados.map((u) => u.gx); const ys = soldados.map((u) => u.gy);
    return { n: soldados.length, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  const centro = { gx: Math.round((caixa.x0 + caixa.x1) / 2), gy: Math.round((caixa.y0 + caixa.y1) / 2) };
  const alvo = { gx: centro.gx + 3, gy: centro.gy + 3 };
  const [a, b, destino, leste, outro] = await pontos(page, nome, centro, [
    { gx: caixa.x0 - 1, gy: caixa.y0 - 1 }, { gx: caixa.x1 + 1, gy: caixa.y1 + 1 }, alvo, { gx: alvo.gx + 2, gy: alvo.gy }, { gx: centro.gx - 3, gy: centro.gy + 2 },
  ]);
  await arrastar(page, a, b);
  const escolhidos = await page.evaluate(() => [...window.__cangaco.selecaoMilitar].sort());
  await arrastar(page, destino, leste, 'right');
  const hashes = await andar(page, 40);
  await page.mouse.click(outro.x, outro.y, { button: 'right' });
  hashes.push(...await andar(page, 160));
  return { hashes, escolhidos, soldados: caixa.n };
}

async function roteiro({ page, capturar, afirmar }) {
  const { violacoesDasRequisicoes } = await import(pathToFileURL(path.resolve('tools/sertao/isolamento.mjs')).href);
  const pedidas = [];
  // conta tudo o que e pedido desde que a pagina nova comeca a abrir ate a proxima abrir, seja qual for o nome do arquivo
  let naNova = false;
  page.on('request', (r) => { if (naNova) pedidas.push(r.url()); });
  const medidas = {};
  for (const { nome, caminho } of PAGINAS) {
    naNova = nome === 'sertao';
    await abrir(page, caminho, '?livre&pausado');
    const mapa = await mapaDaPagina(page);
    const inicial = await page.evaluate(() => window.__cangaco.hashDoEstado());
    const hashesDaVila = await vila(page, nome);
    const comandosDaVila = await comandos(page);
    if (nome === 'sertao') await capturar('vila');
    await abrir(page, caminho, '?escaramuca&pausado');
    const inicialDaTropa = await page.evaluate(() => window.__cangaco.hashDoEstado());
    const t = await tropa(page, nome);
    medidas[nome] = { mapa, inicial, hashesDaVila, comandosDaVila, inicialDaTropa, ...t, comandosDaTropa: await comandos(page) };
    if (nome === 'sertao') await capturar('tropa');
  }
  const [base, ...outras] = PAGINAS.map((p) => p.nome);
  afirmar(medidas[base].comandosDaVila.length > 0 && medidas[base].comandosDaTropa.length > 1, `os gestos viraram comandos: ${JSON.stringify(medidas[base].comandosDaVila).slice(0, 300)}`);
  afirmar(medidas[base].escolhidos.length === medidas[base].soldados, `a caixa pegou a tropa inteira: ${medidas[base].escolhidos.length} de ${medidas[base].soldados}`);
  for (const nome of outras) {
    for (const campo of ['mapa', 'inicial', 'comandosDaVila', 'hashesDaVila', 'inicialDaTropa', 'escolhidos', 'comandosDaTropa', 'hashes']) {
      const x = JSON.stringify(medidas[base][campo]); const y = JSON.stringify(medidas[nome][campo]);
      afirmar(x === y, `${campo}: ${nome} igual a ${base}${x === y ? '' : ` — ${x.slice(0, 260)} x ${y.slice(0, 260)}`}`);
    }
  }
  // o lado e o que a tela nova usa para o sigilo; as outras paginas jogam pelo mesmo
  const lado = await page.evaluate(() => window.__sertao.lado);
  afirmar(lado === 0, `a pagina nova joga pelo lado do jogador: ${lado}`);
  const ruins = violacoesDasRequisicoes(pedidas);
  afirmar(pedidas.length > 50 && ruins.length === 0, `requisicoes da pagina nova sem visual antigo: ${pedidas.length} pedidas, ${JSON.stringify(ruins.slice(0, 5))}`);

  // §8 — um passo despausado: a aba e a planta com o botao seguro por 150 ms
  await abrir(page, '/sertao.html', '?livre&pausado');
  await page.keyboard.press('p');
  await apertar(page, '#abas [data-aba="estatisticas"]');
  await apertar(page, '#abas [data-aba="construir"]');
  await apertar(page, '[data-predio="schoolhouse"]');
  const armada = await page.evaluate(() => window.__cangaco.ferramentaAtiva);
  await page.keyboard.press('p');
  afirmar(armada === 'schoolhouse', `com o jogo andando, o botao da planta responde: ${armada}`);
  const resumo = Object.fromEntries(Object.entries(medidas).map(([n, m]) => [n, {
    mapa: m.mapa, hashInicial: m.inicial, hashFinalDaVila: m.hashesDaVila.at(-1), passosDaVila: m.hashesDaVila.length,
    hashInicialDaTropa: m.inicialDaTropa, hashFinalDaTropa: m.hashes.at(-1), passosDaTropa: m.hashes.length, tropa: m.escolhidos.length, comandos: m.comandosDaVila.length + m.comandosDaTropa.length,
  }]));
  fs.writeFileSync('test-output/K-TELA-SERTAO-PAGINA.json', `${JSON.stringify({ iguais: true, lado, paginas: resumo, requisicoes: pedidas.length, requisicoesAntigas: ruins.length }, null, 2)}\n`);
  console.log(JSON.stringify(resumo.sertao));
}

module.exports = { roteiro };
