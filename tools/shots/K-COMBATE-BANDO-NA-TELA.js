'use strict';
// K-COMBATE-GRUPO-PERMANENTE, K-COMBATE-ATIRAR-POR-ORDEM, K-COMBATE-PARAR-DIVIDIR-JUNTAR, K-COMBATE-SOCORRO e K-COMBATE-RECOMPOSICAO pela tela
// nova: o clique que escolhe o bando, a ordem de tiro, os botoes e as teclas do bando, o socorro sem ordem e a fileira refeita.
// Toda ordem do jogador nasce de mouse e teclado. So a ameaca (os cinco do outro lado) e mandada pelo roteiro.
const fs = require('node:fs');
const { URL } = require('node:url');
const { pontoParaApertar } = require('./_canvas');

async function roteiro({ page, capturar, afirmar }) {
  const relato = {};
  await page.goto(`${new URL(page.url()).origin}/sertao.html?recorte&pausado`);
  await page.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__sertao), null, { timeout: 60_000 });
  await page.keyboard.press('Escape');

  const ver = (f, a) => page.evaluate(f, a);
  const espera = (ms) => page.waitForTimeout(ms);
  const passo = (n) => ver((k) => { window.__cangaco.avancar(k); return window.__cangaco.tick; }, n);
  const tela = (gx, gy) => ver((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
  const camera = async (gx, gy, px) => { await ver((c) => { window.__sertao.palco.definirZoom(c.px); window.__sertao.palco.centrarEm(c); }, { gx, gy, px }); await espera(120); };
  const comandos = () => ver(() => JSON.parse(window.__cangaco.gravacao()).entradas.flatMap((e) => e.comandos ?? [e.comando ?? e]).filter((c) => c.lado !== 1));
  const naMao = () => ver(() => { const e = window.__sertao.estado(); return window.__cangaco.selecaoMilitar.map((id) => e.unidades.porId[id]).filter(Boolean).map((u) => u.tipo); });
  const tropa = (tipo, lado = 0) => ver((q) => { const e = window.__sertao.estado(); return e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.lado === q.lado && u.tipo === q.tipo).map((u) => ({ id: u.id, gx: u.gx, gy: u.gy, fsm: u.fsm, direcao: u.direcao, hp: u.hp })); }, { tipo, lado });
  const bandos = () => ver(() => window.__sertao.estado().grupos.lista.filter((g) => g.lado === 0).map((g) => ({ id: g.id, classe: g.classe, homens: g.membros.length, colunas: g.colunas, direcao: g.direcao, lugar: g.lugar, ordem: g.ordem?.tipo ?? null, agressores: g.agressores?.length ?? 0, arrumando: g.arrumando ?? 0, membros: g.membros })));
  const clicar = async (p, botao = 'left') => { await page.mouse.move(p.x, p.y, { steps: 3 }); await page.mouse.down({ button: botao }); await espera(60); await page.mouse.up({ button: botao }); await espera(60); };
  /** Aperta um botao do painel ou da barra com o jogo andando, 150 ms no fundo. */
  async function apertarAndando(seletor) {
    const p = await pontoParaApertar(page, seletor);
    await page.keyboard.press('p');
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await espera(150); await page.mouse.up();
    await espera(150);
    await page.keyboard.press('p');
  }
  /** Os comandos que o gesto gerou; o passo a mais leva a ordem ao estado e a gravacao. */
  async function ordensDe(gesto) {
    const antes = (await comandos()).length;
    await gesto();
    await passo(1);
    return (await comandos()).slice(antes);
  }
  async function escolher(tipo) {
    const [u] = await tropa(tipo);
    await clicar(await tela(u.gx, u.gy));
  }
  async function marchar(gx, gy) {
    const [de, para] = [await tela(gx, gy), await tela(gx + 3, gy)];
    return ordensDe(async () => { await page.mouse.move(de.x, de.y); await page.mouse.down({ button: 'right' }); await page.mouse.move(para.x, para.y, { steps: 8 }); await page.mouse.up({ button: 'right' }); await espera(60); });
  }
  async function assentar(tipo, teto = 500) {
    for (let i = 0; i < teto; i += 5) { await passo(5); if ((await tropa(tipo)).every((u) => u.fsm === 'ocioso')) return i + 5; }
    return null;
  }

  // ---------------------------------------------------------------- 1. o clique escolhe o bando
  await camera(42, 40, 52);
  await escolher('bowman');
  const atiradores = await naMao();
  afirmar(atiradores.length === 6 && atiradores.every((t) => t === 'bowman'), `um clique num atirador poe o bando dele na mao: ${atiradores.join()}`);
  const [cabra] = await tropa('militia');
  await page.keyboard.down('Shift');
  await clicar(await tela(cabra.gx, cabra.gy));
  await page.keyboard.up('Shift');
  const somado = await naMao();
  afirmar(somado.length === 7 && somado.filter((t) => t === 'militia').length === 1, `com Shift entra um homem so: ${somado.join()}`);
  const caixa = await ver(() => {
    const barra = window.document.querySelector('#corpo-aba'); const r = barra.getBoundingClientRect(); const dica = window.document.querySelector('#dica');
    const d = dica === null || dica.hidden ? null : dica.getBoundingClientRect();
    const botoes = [...window.document.querySelectorAll('#painel-grupo button[data-acao]')].filter((b) => b.checkVisibility()).map((b) => { const q = b.getBoundingClientRect(); return { acao: b.dataset.acao, texto: b.textContent, apagado: b.disabled, motivo: b.title, x: q.left, y: q.top, l: q.width, a: q.height, cabe: b.scrollWidth <= b.clientWidth + 1 }; });
    const porCima = ['#minimapa', '#abas'].filter((q) => { const v = window.document.querySelector(q).getBoundingClientRect(); return r.left < v.right - 1 && v.left < r.right - 1 && r.top < v.bottom - 1 && v.top < r.bottom - 1; });
    return { alto: r.height, base: r.bottom, janela: window.innerHeight, porCima, dicaPorCima: d !== null && d.bottom > r.top + 1, botoes };
  });
  relato.barra = caixa;
  const sobrepostos = caixa.botoes.some((p, i) => caixa.botoes.some((q, j) => j > i && p.x < q.x + q.l - 1 && q.x < p.x + p.l - 1 && p.y < q.y + q.a - 1 && q.y < p.y + p.a - 1));
  // a barra fina de 126 px virou a mesa de couro da HUD de gibao (K-TELA-ORDENS-DA-TROPA-UMA-VEZ), entre o minimapa e o menu
  afirmar(caixa.base <= caixa.janela && caixa.alto <= caixa.janela / 3 && caixa.porCima.length === 0 && !caixa.dicaPorCima && !sobrepostos && caixa.botoes.every((b) => b.cabe), `a mesa cabe no pe da tela, sem botao por cima de outro nem texto cortado: ${JSON.stringify(caixa)}`);
  afirmar(['parar', 'dividir', 'juntar'].every((a) => caixa.botoes.some((b) => b.acao === a)), `as tres ordens do bando estao na barra: ${caixa.botoes.map((b) => b.acao).join()}`);
  await capturar('1-barra');

  // ---------------------------------------------------------------- 2. a linha de frente e os atiradores atras
  await escolher('militia');
  await camera(48, 42, 48);
  const ida = await marchar(49, 44);
  afirmar(ida.length === 1 && ida[0].type === 'MoveUnits' && ida[0].unidades.length === 6, `o bando inteiro marcha com uma ordem: ${JSON.stringify(ida)}`);
  await passo(20);

  // parar no caminho, pela tecla
  const parada = await ordensDe(() => page.keyboard.press('q'));
  await espera(60);
  await passo(12);
  const ondeParou = await tropa('militia');
  afirmar(parada.map((c) => c.type).join() === 'HaltGroup' && ondeParou.every((u) => u.gx < 49), `Q para o bando no caminho: ${JSON.stringify(parada)} ${JSON.stringify(ondeParou.map((u) => [u.gx, u.gy, u.fsm]))}`);
  await marchar(49, 44);
  relato.frenteEmPosicao = await assentar('militia');

  // dividir pelo botao da barra, com o jogo andando: a mao fica com a metade
  const antesDeDividir = (await comandos()).length;
  await apertarAndando('#painel-grupo [data-acao="dividir"]');
  await passo(2);
  await espera(80);
  const metade = await naMao();
  const emDois = (await bandos()).filter((b) => b.classe === 'corpoACorpo');
  afirmar((await comandos()).slice(antesDeDividir).map((c) => c.type).join() === 'SplitGroup' && emDois.length === 2 && emDois.every((b) => b.homens === 3) && metade.length === 3, `Dividir parte o bando em dois de tres, e a mao fica com um: ${JSON.stringify(emDois.map((b) => b.homens))}, na mao ${metade.length}`);
  await capturar('2-dividido');
  // juntar pela tecla, com os dois na mao (Shift soma homem a homem)
  const naoEscolhidos = emDois.find((b) => !b.membros.some((id) => metade.includes(id)) && b.id !== emDois[0].id) ?? emDois[1];
  const lugares = await tropa('militia');
  const escolhidos = await ver(() => [...window.__cangaco.selecaoMilitar]);
  await page.keyboard.down('Shift');
  for (const id of emDois.flatMap((b) => b.membros).filter((m) => !escolhidos.includes(m))) { const u = lugares.find((x) => x.id === id); await clicar(await tela(u.gx, u.gy)); }
  await page.keyboard.up('Shift');
  const juntas = await ordensDe(() => page.keyboard.press('j'));
  const deNovo = (await bandos()).filter((b) => b.classe === 'corpoACorpo');
  afirmar(naoEscolhidos !== undefined && juntas.map((c) => c.type).join() === 'LinkGroups' && deNovo.length === 1 && deNovo[0].homens === 6, `J junta os dois num bando so: ${JSON.stringify(juntas)} ${JSON.stringify(deNovo.map((b) => b.homens))}`);
  await assentar('militia');

  // ---------------------------------------------------------------- 3. atirar por ordem
  await camera(42, 41, 48);
  await escolher('bowman');
  await camera(50, 43, 48);
  await marchar(44, 44);
  relato.atiradoresEmPosicao = await assentar('bowman');
  const inimigos = await tropa('militia', 1);
  const alvo = inimigos[0];
  const longe = Math.min(...(await tropa('bowman')).map((u) => Math.hypot(u.gx - alvo.gx, u.gy - alvo.gy)));
  const mira = await tela(alvo.gx, alvo.gy);
  const tiro = await ordensDe(() => clicar(mira, 'right'));
  afirmar(tiro.length === 1 && tiro[0].type === 'AttackUnit' && tiro[0].unidades.length === 6 && tiro[0].alvo === alvo.id, `o botao direito no inimigo manda os seis atirarem: ${JSON.stringify(tiro)}`);
  const disparos = [];
  let viuVoo = false;
  for (let i = 0; i < 260 && disparos.length < 12; i += 1) {
    const r = await ver(() => {
      window.__cangaco.avancar(1);
      const e = window.__sertao.estado();
      return { tick: e.tick, tiros: e.events.filter((x) => x.type === 'projectile-fired').map((x) => { const u = e.unidades.porId[x.de]; return { de: x.de, lado: u?.lado, distancia: u === undefined ? null : Math.hypot(u.gx - x.alvo.gx, u.gy - x.alvo.gy) }; }) };
    });
    disparos.push(...r.tiros.filter((t) => t.lado === 0).map((t) => ({ ...t, tick: r.tick })));
    if (disparos.length > 0 && !viuVoo) { viuVoo = true; await espera(80); await capturar('3-tiro-por-ordem'); }
  }
  relato.tiro = { distanciaAntes: longe, disparos };
  afirmar(longe > 11, `a ordem veio de fora do alcance: ${longe}`);
  afirmar(disparos.length >= 6 && disparos.every((d) => d.distancia >= 3 && d.distancia <= 12), `atiram do alcance, sem encostar: ${JSON.stringify(disparos.map((d) => Math.round(d.distancia * 10) / 10))}`);

  // ---------------------------------------------------------------- 4. o socorro: um homem apanha, o bando acode sem ordem
  // os atiradores recuam: a briga fica entre a linha e a ameaca
  await escolher('bowman');
  await camera(44, 43, 48);
  await marchar(38, 44);
  await assentar('bowman');
  await camera(50, 43, 48);
  const linha = await tropa('militia');
  const sozinho = linha.at(-1);
  // a sessao so aceita ordem deste lado; a do outro entra pela propria regra, num passo a parte
  await ver(async (q) => {
    const [{ step }, { gameData }] = await Promise.all([import('/src/sim/tick.ts'), import('/src/sim/data/index.ts')]);
    window.__sertao.substituir(step(window.__sertao.estado(), [{ type: 'AttackUnit', unidades: q.quem, alvo: q.alvo, lado: 1 }], gameData));
  }, { quem: (await tropa('militia', 1)).map((u) => u.id), alvo: sozinho.id });
  const antesDoSocorro = (await comandos()).length;
  const socorro = { primeiroGolpe: null, acudiram: 0, tickDoSocorro: null };
  const baixas = { nossas: 0, deles: 0 };
  let arrumou = false;
  for (let i = 0; i < 700; i += 5) {
    const r = await ver(() => {
      const quadro = { tick: 0, lutando: 0, tickDoMaximo: 0, agrediu: null, arrumando: false, livre: false, nossos: 0, deles: 0 };
      for (let k = 0; k < 5; k += 1) {
        window.__cangaco.avancar(1);
        const e = window.__sertao.estado(); const u = e.unidades;
        const g = e.grupos.lista.filter((x) => x.lado === 0 && x.classe === 'corpoACorpo');
        const lutando = g.flatMap((x) => x.membros).filter((id) => ['indo_lutar', 'lutando'].includes(u.porId[id]?.fsm)).length;
        if (lutando > quadro.lutando) { quadro.lutando = lutando; quadro.tickDoMaximo = e.tick; }
        const agredido = g.some((x) => x.agressores !== undefined);
        if (agredido) quadro.agrediu ??= e.tick;
        quadro.arrumando ||= g.some((x) => x.arrumando !== undefined);
        Object.assign(quadro, {
          tick: e.tick, livre: !agredido && g.every((x) => x.arrumando === undefined),
          nossos: u.ordem.filter((id) => u.porId[id].lado === 0 && u.porId[id].tipo === 'militia').length, deles: u.ordem.filter((id) => u.porId[id].lado === 1).length,
        });
      }
      return quadro;
    });
    socorro.primeiroGolpe ??= r.agrediu;
    if (r.lutando > socorro.acudiram) { socorro.acudiram = r.lutando; socorro.tickDoSocorro = r.tickDoMaximo; }
    if (r.lutando >= 4 && relato.capturaDoSocorro === undefined && r.nossos + r.deles < 10) { relato.capturaDoSocorro = r.tick; await espera(80); await capturar('4-socorro'); }
    baixas.nossas = 6 - r.nossos; baixas.deles = 5 - r.deles;
    arrumou ||= r.arrumando;
    if (r.deles === 0 && r.livre) { relato.fimDaLuta = r.tick; break; }
  }
  const mandadas = (await comandos()).slice(antesDoSocorro);
  relato.socorro = { ...socorro, baixas, arrumou };
  afirmar(mandadas.length === 0 && socorro.acudiram >= 4, `sem ordem nenhuma, ${socorro.acudiram} do bando acudiram o companheiro: ${JSON.stringify(relato.socorro)}`);

  // ---------------------------------------------------------------- 5. a fileira refeita
  await assentar('militia');
  const depois = (await bandos()).filter((b) => b.classe === 'corpoACorpo');
  const homens = await tropa('militia');
  relato.fileira = { bandos: depois, homens };
  const [g] = depois;
  const colunas = [...new Set(homens.map((u) => u.gx))].length;
  const cheias = Math.ceil(homens.length / g.colunas);
  afirmar(relato.fimDaLuta !== undefined && depois.length === 1 && g.agressores === 0 && homens.every((u) => u.direcao === g.direcao) && colunas <= cheias + 1, `acabada a briga, ${homens.length} homens voltam a fileira olhando para o mesmo lado: ${JSON.stringify(relato.fileira)}`);
  await espera(120);
  await capturar('5-fileira-refeita');
  fs.writeFileSync('test-output/K-COMBATE-BANDO-NA-TELA.json', `${JSON.stringify({ ...relato, tickFinal: await ver(() => window.__sertao.estado().tick), hashFinal: await ver(() => window.__sertao.hash()) }, null, 2)}\n`);
  console.log(JSON.stringify({ tiros: disparos.length, socorro: relato.socorro, fim: relato.fimDaLuta }));
}

module.exports = { roteiro };
