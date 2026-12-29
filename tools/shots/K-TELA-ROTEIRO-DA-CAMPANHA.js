'use strict';
// K-TELA-ROTEIRO-DA-CAMPANHA pela pagina nova: a abertura segura o jogo, a fala do marco vem no canto, reler, os lugares, o objetivo cumprido, a
// derrota com motivo, o fecho e a volta a Pianco. Cabedelo (fase 10) tem tudo isso numa fase so.
// Os botoes sao apertados com o mouse. O roteiro so encurta a espera (o relogio perto do prazo) e derruba os predios pela sessao.
const { mkdirSync, writeFileSync } = require('node:fs');
const { URL } = require('node:url');
const { pontoParaApertar } = require('./_canvas');
const roteiro10 = require('../../data/roteiro-da-campanha.json').fases['fase-10-cabedelo'];
const ESPERA = 90_000;

async function roteiro({ page, capturar, afirmar }) {
  const origem = new URL(page.url()).origin;
  const ver = (f, a) => page.evaluate(f, a);
  const espera = (ms) => page.waitForTimeout(ms);
  const tick = () => ver(() => window.__sertao.estado().tick);
  const pronta = () => page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__sertao), null, { timeout: ESPERA });
  const texto = (seletor) => ver((s) => { const e = window.document.querySelector(s); return e === null || e.hidden ? null : e.textContent; }, seletor);
  const caixaAberta = () => ver(() => window.document.querySelector('#falas')?.hidden === false);
  /** Aperta com o dedo no fundo por 150 ms, entre quadros (CLAUDE.md §8). */
  async function apertar(seletor) {
    const p = await pontoParaApertar(page, seletor);
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await espera(150); await page.mouse.up(); await espera(150);
  }
  const CONTINUAR = '#falas [data-acao="continuar"]';

  // 0. a dica espera a fala: em Santa Rita ela ja nasce com a fase, e so aparece depois da abertura
  await page.goto(`${origem}/sertao.html?campanha=fase-08-santa-rita`);
  await pronta();
  await page.waitForFunction(() => window.document.querySelector('#dica')?.hidden === false, null, { timeout: ESPERA });
  const mostraDica = () => ver(() => window.getComputedStyle(window.document.querySelector('#dica')).display !== 'none');
  afirmar(await caixaAberta() && !(await mostraDica()), 'com a fala aberta a dica nao aparece por baixo');
  await page.keyboard.press('Escape');
  afirmar(!(await caixaAberta()) && await mostraDica(), 'fechada a fala, a dica volta');

  // 1. a abertura: o jogo espera, e nem tecla nem clique passam dela
  await page.goto(`${origem}/sertao.html?campanha=fase-10-cabedelo`);
  await pronta();
  afirmar(await caixaAberta(), 'a fase nova abre com as falas');
  afirmar((await texto('#falas .conteudo')).includes(roteiro10.abertura[0].texto), 'a primeira fala e a da abertura');
  await page.keyboard.press('p');
  await page.keyboard.press('+');
  await page.mouse.click(900, 300);
  await espera(600);
  afirmar(await tick() === 0, `o jogo nao anda atras da caixa: passo ${await tick()}`);
  afirmar((await ver(() => window.__cangaco.selecaoMilitar.length)) === 0, 'o clique nao chega ao mapa');
  await apertar(CONTINUAR);
  const retrato = await ver(() => { const i = window.document.querySelector('#falas .retrato'); return i === null ? null : { url: i.getAttribute('src'), largura: i.naturalWidth }; });
  afirmar(retrato !== null && retrato.url.includes('retratos-da-campanha/antonio') && retrato.largura > 0, `Antonio fala com o retrato dele: ${JSON.stringify(retrato)}`);
  await capturar('abertura');
  await apertar(CONTINUAR);
  await apertar(CONTINUAR);
  afirmar(!(await caixaAberta()), 'a ultima fala fecha a caixa');
  await espera(500);
  const andou = await tick();
  afirmar(andou > 0, `o jogo comeca a andar depois da abertura: passo ${andou}`);
  await page.keyboard.press('p');

  // 2. a fala do marco, no canto, sem pegar clique; parado o jogo, ela espera
  for (let i = 0; i < 200 && await texto('#fala-no-canto') === null; i += 5) { await ver(() => { window.__cangaco.avancar(5); }); await espera(40); }
  afirmar((await texto('#fala-no-canto'))?.includes(roteiro10.marcos['embarque-comeca'][0].texto) === true, 'o embarque comeca com a fala de Antonio no canto');
  const porBaixo = await ver(() => { const r = window.document.querySelector('#fala-no-canto').getBoundingClientRect(); return window.document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.tagName; });
  afirmar(porBaixo === 'CANVAS', `a fala do canto deixa o clique passar para o mapa: ${porBaixo}`);
  await capturar('fala-no-canto');
  await espera(9000);
  afirmar(await texto('#fala-no-canto') !== null, 'com o jogo parado a fala nao some');

  // 3. os objetivos, os lugares e reler
  const objetivos = await texto('#objetivos-da-fase');
  for (const t of [...roteiro10.objetivos, 'O navio larga em']) afirmar(objetivos.includes(t), `o cartao diz "${t}": ${objetivos}`);
  const ancoradouro = roteiro10.lugares.find((l) => l.nome === 'Ancoradouro');
  await apertar('#objetivos-da-fase [title*="Ancoradouro"]');
  const naTela = await ver((l) => window.__sertao.palco.telaDaCelula(l), ancoradouro);
  // o meio do mapa como ele esta na pagina, e o lugar a vista, sem painel por cima
  const meio = await ver((p) => { const c = window.__sertao.palco.desenhista.domElement; const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, livre: window.document.elementFromPoint(p.x, p.y) === c }; }, naTela);
  afirmar(Math.abs(naTela.x - meio.x) < 60 && Math.abs(naTela.y - meio.y) < 60 && meio.livre, `o botao leva a camera ao ancoradouro: ${JSON.stringify(naTela)} com o meio do mapa em ${JSON.stringify(meio)}`);
  // aceite 11: a placa do lugar, por cima da nevoa, com o jogo parado; troca de lugar e some sozinha
  const placa = () => ver(() => { const p = window.document.querySelector('[data-placa-do-lugar]'); if (p === null || p.hidden) return null; const r = p.getBoundingClientRect(); return { nome: p.textContent, x: r.left + r.width / 2, pe: r.bottom }; });
  const fincada = await placa();
  afirmar(fincada?.nome === 'Ancoradouro' && Math.abs(fincada.x - naTela.x) < 4 && Math.abs(fincada.pe - naTela.y) < 4, `a placa do ancoradouro finca no ponto dele: ${JSON.stringify(fincada)} em ${JSON.stringify(naTela)}`);
  await capturar('ancoradouro');
  await apertar('#objetivos-da-fase [title*="Forte"]');
  await espera(100);
  afirmar((await placa())?.nome === 'Forte', 'outro lugar troca a placa');
  await espera(6500);
  afirmar(await placa() === null, 'a placa some sozinha');
  await apertar('#objetivos-da-fase [title*="Ancoradouro"]');
  await apertar('#objetivos-da-fase [data-acao="reler"]');
  const ditas = await ver(() => window.document.querySelectorAll('#falas .fala').length);
  afirmar(ditas === roteiro10.abertura.length + 1, `reler mostra a abertura e a fala do embarque: ${ditas}`);
  await capturar('reler');
  await page.keyboard.press('Escape');
  afirmar(!(await caixaAberta()) && await ver(() => window.__sertao.laco.pausado), 'Esc fecha, e o jogo que estava parado continua parado');

  // 4. o ancoradouro caido marca so o objetivo dele
  const derrubar = (tipos) => ver((q) => {
    const e = window.__sertao.estado();
    const ordem = e.predios.ordem.filter((id) => !(e.predios.porId[id].lado === 1 && q.includes(e.predios.porId[id].tipo)));
    window.__sertao.substituir({ ...e, predios: { porId: Object.fromEntries(ordem.map((id) => [id, e.predios.porId[id]])), ordem } });
    window.__cangaco.avancar(1);
  }, tipos);
  await derrubar(['storehouse']);
  const feitos = await ver(() => [...window.document.querySelectorAll('#objetivos-da-fase li[data-feito]')].map((l) => l.dataset.feito));
  afirmar(JSON.stringify(feitos) === '["false","true"]', `o ancoradouro cumprido nao cumpre o forte: ${feitos}`);
  const guardado = await ver(() => JSON.stringify(window.__sertao.estado()));

  // 5. o prazo: aperta, vence, e o fim diz por que
  const limite = await ver(async () => { const { gameData } = await import('/src/sim/data/index.ts'); return gameData.campanha.fases.find((f) => f.id === 'fase-10-cabedelo').objetivos.derrota.find((o) => o.tipo === 'prazo').ticks; });
  await ver((t) => { window.__sertao.substituir({ ...window.__sertao.estado(), tick: t }); window.__cangaco.avancar(1); }, limite - 40);
  afirmar(await ver(() => window.document.querySelector('#objetivos-da-fase .prazo').classList.contains('aperta')), 'perto do fim o prazo muda de forma');
  await capturar('prazo-aperta');
  await ver(() => { window.__cangaco.avancar(45); });
  await espera(200);
  const derrota = await texto('#fim-de-partida');
  afirmar(await texto('#fala-no-canto') === null, 'aceite 12: com a partida acabada, a fala do canto some');
  afirmar(derrota.includes('O navio partiu'), `a derrota diz o motivo: ${derrota}`);
  await capturar('derrota-com-motivo');
  await Promise.all([page.waitForNavigation({ timeout: ESPERA }), apertar('#fim-de-partida [data-acao="tentar-de-novo"]')]);
  await pronta();
  afirmar(await caixaAberta() && await tick() === 0, 'tentar de novo recomeca a fase, com a abertura');
  await page.keyboard.press('Escape');
  await espera(400);
  afirmar(await tick() > 0, 'pular a abertura poe o jogo para andar');
  await page.keyboard.press('p');

  // 6. a vitoria: o fecho, o botao e a volta a Pianco
  await ver((t) => { window.__sertao.substituir(JSON.parse(t)); }, guardado);
  afirmar(!(await caixaAberta()), 'partida carregada no meio nao repete a abertura');
  await derrubar(['barracks', 'watchtower']);
  await espera(200);
  afirmar(await caixaAberta(), 'a vitoria traz o fecho');
  await apertar(CONTINUAR);
  afirmar((await texto('#falas .conteudo')).includes('Tudo isso aqui foi o quê?'), 'Januaria faz a pergunta dela');
  await capturar('fecho');
  await apertar(CONTINUAR);
  await apertar(CONTINUAR);
  afirmar((await texto('#fim-de-partida')).includes('Vitória em Cabedelo'), 'depois do fecho vem o aviso do fim');
  await Promise.all([page.waitForNavigation({ timeout: ESPERA }), apertar('#fim-de-partida [data-acao="proxima"]')]);
  await pronta();
  afirmar(page.url().includes('?desfecho'), `a volta a Pianco: ${page.url()}`);
  await espera(1500);
  afirmar((await texto('#falas .conteudo')).includes('Chove em Piancó'), 'a ultima cena diz que chove');
  const cena = await ver(() => ({ chuva: window.__sertao.palco.mundo.ambiente.uChuva.value, predios: window.__sertao.estado().predios.ordem.length, barra: window.getComputedStyle(window.document.querySelector('#barra')).display, tick: window.__sertao.estado().tick }));
  afirmar(cena.chuva > 0.9 && cena.predios === 7 && cena.barra === 'none' && cena.tick > 0, `a vila de pe, sob chuva, sem interface: ${JSON.stringify(cena)}`);
  await capturar('desfecho');
  await apertar(CONTINUAR);
  await apertar(CONTINUAR);
  await capturar('ultima-fala');
  await Promise.all([page.waitForNavigation({ timeout: ESPERA }), apertar(CONTINUAR)]);
  await page.waitForSelector('#menu-inicial', { timeout: ESPERA });
  // o que cada passo leu na tela; chega aqui so quem passou por todos
  mkdirSync('test-output', { recursive: true });
  writeFileSync('test-output/K-TELA-ROTEIRO-DA-CAMPANHA.json', `${JSON.stringify({ aberturaParou: true, retrato, andouDepoisDaAbertura: andou, cliquePorBaixoDaFala: porBaixo, relidas: ditas, objetivosFeitos: feitos, motivoDaDerrota: derrota, desfecho: cena, ateOFim: true }, null, 2)}\n`);
}

module.exports = { roteiro };
