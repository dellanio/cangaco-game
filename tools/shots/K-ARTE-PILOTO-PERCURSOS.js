'use strict';
// K-ARTE-PILOTO-RECORTE — os tres percursos do piloto, com mouse e teclado de verdade: obra (previa, preco, recusa e
// cancelamento), economia (milho -> fuba -> cuscuz, parada e retomada) e tropa (caixa, formacao, mudanca de ordem, ameaca).
// Le o estado so para observar; toda ordem nasce de um gesto. Grava entrada, primeiro quadro de resposta, tick e resultado.
const fs = require('node:fs');
const { URL } = require('node:url');
const { pontoParaApertar } = require('./_canvas');

const MILITARES = ['militia', 'axe_fighter', 'sword_fighter', 'bowman', 'crossbowman', 'lance_carrier', 'pikeman', 'scout', 'knight'];

async function roteiro({ page, capturar, afirmar }) {
  const passos = [];
  /** O que cada percurso provou, para o placar: so entra aqui o que foi lido do jogo. */
  const percursos = { obra: {}, pao: {}, tropa: {} };
  await page.goto(`${new URL(page.url()).origin}/sertao.html?recorte&pausado`);
  await page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__sertao), null, { timeout: 60_000 });
  await page.keyboard.press('Escape');

  // o espiao dos quadros: a hora do ultimo movimento do gesto e a do primeiro quadro em que a tela mudou por causa dele
  await page.evaluate(() => {
    const w = window; const espiao = { gesto: 0, quadro: 0, chave: '' };
    const chaveDaTela = () => {
      const s = w.__sertao.palco; const p = s.mundo.sinais.previa;
      return JSON.stringify([p && [p.tipo, p.cabe, p.motivo, p.celulas.length, p.celulas[0]], w.__cangaco.selecaoMilitar.length, s.destino && s.destino.desdeMs, w.__cangaco.ferramentaAtiva, w.document.querySelector('#painel-predio')?.hidden]);
    };
    for (const tipo of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) w.addEventListener(tipo, (e) => { if (espiao.quadro === 0 && espiao.armado) { espiao.gesto = e.timeStamp; espiao.quadros = 0; } }, true);
    w.__espiao = { armar() { Object.assign(espiao, { armado: true, gesto: 0, quadro: 0, chave: chaveDaTela(), quadros: 0 }); }, ler: () => ({ ms: espiao.quadro === 0 ? null : espiao.quadro - espiao.gesto, quadros: espiao.quadros }) };
    const olhar = (t) => {
      if (espiao.armado && espiao.gesto > 0 && espiao.quadro === 0) { espiao.quadros += 1; if (chaveDaTela() !== espiao.chave) { espiao.quadro = t; espiao.armado = false; } }
      w.requestAnimationFrame(olhar);
    };
    w.requestAnimationFrame(olhar);
  });

  const ver = (f, a) => page.evaluate(f, a);
  const tela = (gx, gy) => ver((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
  const comandos = () => ver(() => JSON.parse(window.__cangaco.gravacao()).entradas.flatMap((e) => e.comandos ?? [e.comando ?? e]));
  const previa = () => ver(() => { const p = window.__sertao.palco.mundo.sinais.previa; return p && { ...p, celulas: p.celulas.length }; });
  const etiqueta = () => ver(() => { const e = window.document.querySelector('[data-etiqueta-da-planta]'); return e.hidden ? null : e.innerText; });
  const passo = (n) => ver((k) => { window.__cangaco.avancar(k); return window.__cangaco.tick; }, n);
  const predios = () => ver(() => { const e = window.__sertao.estado(); return e.predios.ordem.map((id) => { const p = e.predios.porId[id]; return { id, tipo: p.tipo, estado: p.estado, gx: p.gx, gy: p.gy }; }); });
  const espera = (ms) => page.waitForTimeout(ms);
  const camera = async (gx, gy, px) => { await ver((c) => { window.__sertao.palco.definirZoom(c.px); window.__sertao.palco.centrarEm(c); }, { gx, gy, px }); await espera(120); };
  async function apertar(seletor) {
    const p = await pontoParaApertar(page, seletor);
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await espera(150); await page.mouse.up();
  }
  /** Faz o gesto e anota em quantos quadros a tela respondeu. */
  async function medir(nome, gesto, resultado) {
    const antes = (await comandos()).length;
    await ver(() => window.__espiao.armar());
    await gesto();
    await espera(120);
    const r = await ver(() => window.__espiao.ler());
    // a gravacao so conhece a ordem no passo seguinte; parado, e este passo que a leva ao estado
    if (await ver(() => window.__sertao.laco.pausado)) await passo(1); else await espera(150);
    const lista = (await comandos()).slice(antes);
    const anotado = { nome, respostaMs: r.ms === null ? null : Math.round(r.ms * 10) / 10, quadros: r.quadros, tick: await ver(() => window.__sertao.estado().tick), comandos: lista.map((c) => c.type), ...(resultado === undefined ? {} : { resultado: await resultado() }) };
    passos.push(anotado);
    return { ...anotado, lista };
  }

  // ---------------------------------------------------------------- 1. a obra
  await camera(33, 35, 60);
  const inicio = await predios();
  await page.keyboard.press('r');
  const [ruaA, ruaB] = [await tela(33, 35), await tela(33, 37)];
  await page.mouse.move(ruaA.x, ruaA.y);
  await page.mouse.down();
  const rua = await medir('previa da rua', async () => { await page.mouse.move(ruaB.x, ruaB.y, { steps: 6 }); }, previa);
  afirmar(rua.resultado !== null && rua.resultado.tipo === 'estrada' && rua.resultado.cabe && rua.resultado.pedras === 3 && rua.lista.length === 0, `a rua se mostra antes de custar: ${JSON.stringify(rua.resultado)}, comandos ${rua.lista.length}`);
  afirmar(/Pedra 3/.test((await etiqueta()) ?? ''), `a etiqueta diz o preco da rua: ${JSON.stringify(await etiqueta())}`);
  await capturar('1-rua');
  const ruaSolta = await medir('rua solta', () => page.mouse.up());
  afirmar(ruaSolta.comandos.join() === 'PlaceRoad', `soltar a rua gera um comando so: ${ruaSolta.comandos.join()}`);
  await passo(1);

  await apertar('[data-predio="bakery"]');
  const naRoca = await tela(25, 35);
  const recusa = await medir('posicao invalida', () => page.mouse.move(naRoca.x, naRoca.y, { steps: 4 }), previa);
  afirmar(recusa.resultado !== null && !recusa.resultado.cabe && recusa.resultado.motivo === 'roca', `em cima da roca a tela recusa e diz por que: ${JSON.stringify(recusa.resultado)}`);
  const textoDaRecusa = await etiqueta();
  afirmar(/Tem roça no lugar/.test(textoDaRecusa ?? '') && /Tábua \d+ · Pedra \d+/.test(textoDaRecusa ?? ''), `a etiqueta traz preco e motivo: ${JSON.stringify(textoDaRecusa)}`);
  await capturar('2-recusa');
  await page.mouse.down(); await espera(150); await page.mouse.up();
  await passo(1);
  // quem recusa e a regra: a ordem vai, volta recusada, e o jornal da tela diz o motivo
  const recusada = await ver(() => window.__sertao.estado().events.find((e) => e.type === 'command-rejected') ?? null);
  await passo(1);
  afirmar(recusada !== null && (await predios()).length === inicio.length, `o clique recusado nao deixa obra nenhuma: ${JSON.stringify(recusada?.motivo)}`);
  const ateARecusa = (await comandos()).length;
  const livre = await tela(29, 36);
  const cabe = await medir('posicao valida', () => page.mouse.move(livre.x, livre.y, { steps: 4 }), previa);
  afirmar(cabe.resultado !== null && cabe.resultado.cabe, `no chao limpo cabe: ${JSON.stringify(cabe.resultado)}`);
  await capturar('3-cabe');

  // cancelar com a tropa escolhida: o botao direito so larga a planta, nunca vira marcha
  await page.keyboard.press('Escape');
  await espera(80);
  const [cantoA, cantoB] = [await tela(32, 37), await tela(40, 40)];
  await page.mouse.move(cantoA.x, cantoA.y); await page.mouse.down(); await page.mouse.move(cantoB.x, cantoB.y, { steps: 8 }); await page.mouse.up();
  await espera(80);
  const comTropa = await ver(() => window.__cangaco.selecaoMilitar.length);
  // com a tropa escolhida a barra e da tropa: a ferramenta entra pelo atalho. O botao direito larga a ferramenta, e so
  await page.keyboard.press('r');
  await page.mouse.move(livre.x, livre.y, { steps: 3 });
  const naMao = await ver(() => window.__cangaco.ferramentaAtiva);
  const cancelar = await medir('cancelar pelo botao direito', async () => { await page.mouse.down({ button: 'right' }); await espera(60); await page.mouse.up({ button: 'right' }); }, () => ver(() => window.__cangaco.ferramentaAtiva));
  afirmar(comTropa > 0 && naMao !== null && cancelar.resultado === null && cancelar.lista.length === 0, `com ${comTropa} soldados escolhidos, cancelar nao gera ordem: na mao ${JSON.stringify(naMao)}, depois ${JSON.stringify(cancelar.resultado)}, comandos ${JSON.stringify(cancelar.comandos)}`);
  await apertar('[data-aba="construir"]');
  await apertar('[data-predio="bakery"]');
  await page.mouse.move(livre.x, livre.y, { steps: 3 });
  const plantaCancelada = await medir('cancelar a planta pelo botao direito', async () => { await page.mouse.down({ button: 'right' }); await espera(60); await page.mouse.up({ button: 'right' }); }, () => ver(() => window.__cangaco.ferramentaAtiva));
  afirmar(plantaCancelada.resultado === null && plantaCancelada.lista.length === 0, `o botao direito larga a planta: ${JSON.stringify(plantaCancelada.comandos)}`);
  await apertar('[data-predio="bakery"]');
  await page.mouse.move(livre.x, livre.y, { steps: 3 });
  const esc = await medir('cancelar pelo Esc', () => page.keyboard.press('Escape'), () => ver(() => window.__cangaco.ferramentaAtiva));
  afirmar(esc.resultado === null && esc.lista.length === 0 && await previa() === null, 'Esc larga a planta e apaga a previa');
  await passo(2);
  // o estado so muda por comando: sem comando nenhum desde a recusa, nada foi cobrado
  const desdeARecusa = (await comandos()).slice(ateARecusa).map((c) => c.type);
  afirmar((await predios()).length === inicio.length && desdeARecusa.length === 0, `cancelar nao cobra nem deixa obra fantasma: comandos ${desdeARecusa.join()}`);
  await apertar('[data-predio="bakery"]');
  await page.mouse.move(livre.x, livre.y, { steps: 3 });
  const planta = await medir('plantar a obra', async () => { await page.mouse.down(); await espera(60); await page.mouse.up(); });
  await passo(1);
  const depois = await predios();
  afirmar(planta.comandos.join() === 'PlaceBlueprint' && depois.length === inicio.length + 1 && depois.at(-1).estado === 'obra', `a planta aceita vira obra: ${JSON.stringify(depois.at(-1))}`);
  await page.keyboard.press('Escape');
  percursos.obra = { pedrasDaRua: rua.resultado.pedras, motivoDaRecusa: recusa.resultado.motivo, etiquetaDaRecusa: textoDaRecusa, comandosAoCancelar: cancelar.lista.length + plantaCancelada.lista.length + esc.lista.length, obrasDepoisDeCancelar: depois.length - 1 - inicio.length, obraPlantada: depois.at(-1).tipo };

  // ---------------------------------------------------------------- 2. a economia
  await camera(37, 31, 62);
  const casa = (tipo) => ver((t) => {
    const e = window.__sertao.estado(); const p = e.predios.ordem.map((id) => e.predios.porId[id]).find((q) => q.tipo === t && q.estado === 'completo');
    const v = window.__sertao.palco.mundo.predios.naTela.get(p.id);
    return { id: p.id, entrada: p.estoque.entrada, saida: p.estoque.saida, pausado: p.pausado, anda: v.anda, causa: v.causa, falta: v.falta, placa: window.__sertao.palco.mundo.placas.noAlto.get(p.id) ?? null, gx: p.gx, gy: p.gy };
  }, tipo);
  const cargas = () => ver(() => [...window.__sertao.palco.mundo.gente.vivos.values()].filter((c) => c.carga !== null).map((c) => ({ id: c.id, carga: c.carga, x: c.x1, z: c.z1 })));
  /** Anda ate `quando`, em lotes de cinco passos dentro da pagina, guardando a cada passo o que vai nas costas de alguem. */
  async function ate(quando, teto, vistas) {
    for (let i = 0; i < teto; i += 5) {
      const vistos = await ver(() => {
        const w = window; const lote = [];
        for (let k = 0; k < 5; k += 1) {
          w.__cangaco.avancar(1);
          for (const c of w.__sertao.palco.mundo.gente.vivos.values()) if (c.carga !== null) lote.push({ id: c.id, carga: c.carga, x: c.x1, z: c.z1, tick: w.__cangaco.tick });
        }
        return lote;
      });
      vistas?.push(...vistos);
      if (await quando()) return true;
    }
    return false;
  }
  const vistas = [];
  // a via do jogador e o botao de pausa do moinho, no painel dele
  const moinho = await casa('mill');
  const noMoinho = await tela(moinho.gx + 1, moinho.gy + 1);
  await page.mouse.move(noMoinho.x, noMoinho.y);
  await medir('abrir o moinho', async () => { await page.mouse.down(); await espera(60); await page.mouse.up(); });
  await page.keyboard.press('p');
  const pausar = await medir('pausar o moinho', () => apertar('#painel-predio [data-pausar]'));
  await page.keyboard.press('p');
  await passo(1);
  afirmar((await casa('mill')).pausado && pausar.comandos.length === 1, `o painel pausa o moinho com o jogo andando: ${pausar.comandos.join()}`);
  const parou = await ate(async () => (await casa('bakery')).placa === 'falta:flour', 1500, vistas);
  const semFuba = await casa('bakery');
  await espera(200);
  await capturar('4-padaria-parada');
  afirmar(parou && !semFuba.anda && semFuba.causa === 'sem-insumo' && (semFuba.entrada.flour ?? 0) === 0, `sem fuba a padaria para e a placa diz de que: ${JSON.stringify(semFuba)}`);
  await page.keyboard.press('p');
  await medir('soltar o moinho', () => apertar('#painel-predio [data-pausar]'));
  await page.keyboard.press('p');
  const caminho = [];
  const voltou = await ate(async () => (await casa('bakery')).anda, 2500, caminho);
  await espera(150);
  await capturar('5-padaria-de-volta');
  const fuba = caminho.filter((c) => c.carga === 'flour');
  const padaria = await casa('bakery');
  afirmar(voltou && padaria.placa === null, `com o fuba entregue ela volta sozinha: ${JSON.stringify(padaria)}`);
  const naOrigem = fuba.some((c) => Math.hypot(c.x - (moinho.gx + 1.5), c.z - (moinho.gy + 3.5)) < 1.6);
  const noDestino = fuba.some((c) => Math.hypot(c.x - (padaria.gx + 1.5), c.z - (padaria.gy + 3.5)) < 1.6);
  afirmar(naOrigem && noDestino, `o saco de fuba saiu da porta do moinho e chegou na da padaria: ${fuba.length} vistas, ${JSON.stringify([fuba[0], fuba.at(-1)])}`);
  const pao = await ate(async () => (await cargas()).some((c) => c.carga === 'loaves'), 1500, []);
  afirmar(pao, 'o cuscuz sai nas costas de alguem');
  await espera(150);
  await capturar('6-cuscuz-sai');
  percursos.pao = { placaParada: semFuba.placa, causa: semFuba.causa, fubaNaParada: semFuba.entrada.flour ?? 0, sacoNaOrigem: naOrigem, sacoNoDestino: noDestino, vistasDoSaco: fuba.length, voltouSozinha: voltou && padaria.placa === null, cuscuzSaiu: pao };
  await page.keyboard.press('Escape');

  // ---------------------------------------------------------------- 3. a tropa
  await camera(42, 40, 48);
  const [a, b] = [await tela(32, 37), await tela(42, 40)];
  await page.mouse.move(a.x, a.y);
  const caixa = await medir('caixa da tropa', async () => { await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up(); }, () => ver(() => window.__cangaco.selecaoMilitar.length));
  afirmar(caixa.resultado === 13 && caixa.lista.length === 0, `a caixa pega as duas fileiras e o cavaleiro, sem ordem: ${caixa.resultado}`);
  await capturar('7-tropa-escolhida');
  const [alvo, leste] = [await tela(44, 41), await tela(47, 41)];
  await page.mouse.move(alvo.x, alvo.y);
  const marcha = await medir('marchar olhando para o leste', async () => { await page.mouse.down({ button: 'right' }); await page.mouse.move(leste.x, leste.y, { steps: 8 }); await page.mouse.up({ button: 'right' }); }, () => ver(() => window.__sertao.palco.destino));
  const ordem = marcha.lista.find((c) => c.type === 'MoveUnits');
  afirmar(marcha.lista.length === 1 && ordem.direcao === 2 && ordem.destino.gx === 44 && ordem.unidades.length === 13, `uma ordem so, com direcao leste: ${JSON.stringify(marcha.comandos)} direcao ${ordem?.direcao}`);
  await passo(20);
  await espera(120);
  await capturar('8-marcha');
  const outro = await tela(36, 40);
  await page.mouse.move(outro.x, outro.y);
  const troca = await medir('mudar a ordem no caminho', async () => { await page.mouse.down({ button: 'right' }); await espera(60); await page.mouse.up({ button: 'right' }); });
  afirmar(troca.comandos.join() === 'MoveUnits', `a segunda ordem substitui a primeira: ${troca.comandos.join()}`);
  await passo(30);
  await medir('de volta para o leste', async () => { await page.mouse.move(alvo.x, alvo.y); await page.mouse.down({ button: 'right' }); await page.mouse.move(leste.x, leste.y, { steps: 8 }); await page.mouse.up({ button: 'right' }); });
  // ate todos pararem; quem nao assenta em 40 s de jogo e defeito, e a conferencia de baixo diz quem
  const marchando = () => ver(() => { const e = window.__sertao.estado(); return window.__cangaco.selecaoMilitar.filter((id) => e.unidades.porId[id]?.fsm === 'marchando').length; });
  let assentou = 0;
  while (assentou < 400 && (assentou < 40 || await marchando() > 0)) { await passo(10); assentou += 10; }
  await passo(6);
  const frente = await ver((m) => { const e = window.__sertao.estado(); const g = window.__sertao.palco.mundo.gente.vivos; return e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.lado === 0 && m.includes(u.tipo)).map((u) => ({ id: u.id, tipo: u.tipo, gx: u.gx, gy: u.gy, fsm: u.fsm, g1: g.get(u.id).g1, regra: u.direcao, tela: Math.round(((Math.PI - g.get(u.id).g1) / (Math.PI / 4) % 8 + 8) % 8) % 8 })); }, MILITARES);
  const leste2 = frente.filter((f) => f.regra === 2).length;
  afirmar(leste2 === 13 && frente.every((f) => f.regra === f.tela), `parada, a tropa olha para o leste na regra e na tela: ${leste2} de ${frente.length}, em ${assentou} passos ${JSON.stringify(frente.filter((f) => f.regra !== 2 || f.regra !== f.tela))}`);
  await espera(120);
  await capturar('9-formada');

  // a ameaca vem do leste: a tropa avanca sobre ela
  await camera(53, 42, 48);
  const inimigos = () => ver(() => { const e = window.__sertao.estado(); return e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.lado === 1).map((u) => ({ id: u.id, gx: u.gx, gy: u.gy, tela: window.__sertao.palco.mundo.gente.vivos.has(u.id) })); });
  const antesDaLuta = await inimigos();
  const perto = await tela(56, 44);
  await page.mouse.move(perto.x, perto.y);
  await medir('avancar sobre a ameaca', async () => { await page.mouse.down({ button: 'right' }); await espera(60); await page.mouse.up({ button: 'right' }); });
  let golpes = 0; let viuInimigo = false;
  for (let i = 0; i < 400 && (golpes < 25 || i < 120); i += 4) {
    const r = await ver(() => {
      const w = window; let n = 0; let v = false;
      for (let k = 0; k < 4; k += 1) { w.__cangaco.avancar(1); n += w.__sertao.estado().events.filter((e) => e.type === 'unit-struck').length; v ||= [...w.__sertao.palco.mundo.gente.vivos.values()].some((c) => c.lado === 1); }
      return { n, v };
    });
    const eraPaz = golpes === 0;
    golpes += r.n; viuInimigo ||= r.v;
    if (golpes > 0 && eraPaz) { await espera(80); await capturar('10-luta-comeca'); }
  }
  await espera(120);
  await capturar('11-luta');
  const depoisDaLuta = await inimigos();
  afirmar(viuInimigo && golpes > 0, `a ameaca aparece e a luta acontece: ${golpes} golpes, inimigos ${antesDaLuta.length} -> ${depoisDaLuta.length}`);

  percursos.tropa = { escolhidos: caixa.resultado, ordensDaMarcha: marcha.lista.length, direcaoDaOrdem: ordem.direcao, trocaDeOrdem: troca.comandos.length, olhandoParaOLeste: leste2, regraIgualATela: frente.every((f) => f.regra === f.tela), golpes, inimigoAVista: viuInimigo };

  const lentos = passos.filter((p) => p.respostaMs !== null && p.quadros > 2);
  const mudos = passos.filter((p) => p.respostaMs === null && !['rua solta', 'plantar a obra', 'pausar o moinho', 'soltar o moinho'].includes(p.nome));
  afirmar(mudos.length === 0, `todo gesto muda a tela: ${JSON.stringify(mudos.map((p) => p.nome))}`);
  fs.writeFileSync('test-output/K-ARTE-PILOTO-PERCURSOS.json', `${JSON.stringify({ percursos, passos, maisDeDoisQuadros: lentos.map((p) => p.nome), hashFinal: await ver(() => window.__sertao.hash()), tickFinal: await ver(() => window.__sertao.estado().tick), golpes, inimigos: [antesDaLuta.length, depoisDaLuta.length] }, null, 2)}\n`);
  console.log(JSON.stringify(passos.map((p) => [p.nome, p.respostaMs, p.quadros])));
}

module.exports = { roteiro };
