// K-TELA-RESPOSTA-AOS-CONTROLES — cada gesto no build de producao, com a partida andando: a entrada, o primeiro quadro que mudou, quantos
// quadros passaram, o passo em que a regra decidiu e o que ela respondeu. Afirma contagem de quadros e de comandos, nunca tempo.
//   node tools/sertao/resposta.mjs [--saida docs/propostas/evidencias/recorte/resposta] [--placa rtx]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/recorte/resposta'));
const QUADROS_ACEITOS = 2;

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const falhas = [];
const gestos = [];
const afirmar = (certo, texto) => { if (!certo) falhas.push(texto); console.log(`${certo ? 'ok  ' : 'NAO '} ${texto}`); };
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado&semente=1');
  await aba.keyboard.press('Escape');
  const ver = (f, a) => aba.evaluate(f, a);
  const espera = (ms) => aba.waitForTimeout(ms);

  // O olheiro corre depois do quadro do jogo, no mesmo desenho: compara o que a tela mostra com o que mostrava antes do gesto.
  await ver(() => {
    const w = window; const j = w.__sertao; const { palco } = j;
    const o = { armado: false, entrada: null, antes: '', quadros: 0, quadro: null, mudou: [] };
    const partes = () => {
      const s = palco.mundo.sinais;
      const texto = (q) => { const e = w.document.querySelector(q); return e === null || e.hidden ? null : e.textContent; };
      const caixa = w.document.querySelector('#jogo > [hidden=""], #jogo .caixa-de-selecao');
      return {
        previa: s.previa && [s.previa.tipo, s.previa.cabe, s.previa.motivo, s.previa.celulas.length, s.previa.celulas[0]],
        fileira: palco.fileira && [palco.fileira.direcao, palco.fileira.lugares.length], recibo: palco.recibo && [palco.recibo.tipo, palco.recibo.desdeMs],
        escolhidos: w.__cangaco.selecaoMilitar.length, destino: palco.destino && palco.destino.desdeMs, ferramenta: w.__cangaco.ferramentaAtiva,
        painel: w.document.querySelector('#painel-predio')?.hidden ?? null, pausa: j.laco.pausado, aviso: texto('[data-campo="aviso-tempo"]'), marcas: null, caixa: caixa === null,
      };
    };
    const olhar = () => {
      if (o.armado && o.entrada !== null) {
        o.quadros += 1;
        const [a, b] = [JSON.parse(o.antes), partes()];
        const mudou = Object.keys(b).filter((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null));
        if (mudou.length > 0) { o.armado = false; o.quadro = palco.medidas.quadros; o.mudou = mudou; o.marcas = palco.mundo.sinais.marcas; }
      }
      w.requestAnimationFrame(olhar);
    };
    w.requestAnimationFrame(olhar);
    // so o evento que fecha o gesto conta: quem arma diz qual e
    for (const tipo of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) {
      w.addEventListener(tipo, (e) => { if (o.armado && o.entrada === null && o.tipos.includes(tipo)) o.entrada = { tipo, tecla: e.key ?? null, botao: e.button ?? null, tick: j.estado().tick, quadro: palco.medidas.quadros }; }, true);
    }
    w.__olheiro = {
      armar(tipos) { Object.assign(o, { armado: true, tipos, entrada: null, antes: JSON.stringify(partes()), quadros: 0, quadro: null, mudou: [], marcas: null }); },
      ler: () => ({ entrada: o.entrada, quadros: o.quadro === null ? null : o.quadros, quadro: o.quadro, mudou: o.mudou, marcas: o.marcas }),
    };
    // cada passo guarda o que a regra respondeu: a ordem que entrou e a recusada
    w.__decisoes = [];
    let visto = j.estado().tick;
    const seguir = () => {
      const e = j.estado();
      if (e.tick !== visto) { visto = e.tick; for (const x of e.events) if (x.type === 'command-rejected') w.__decisoes.push({ tick: e.tick, comando: x.command, motivo: x.motivo }); }
      w.requestAnimationFrame(seguir);
    };
    seguir();
  });
  const comandos = () => ver(() => JSON.parse(window.__cangaco.gravacao()).entradas.flatMap((e) => (e.comandos ?? [e.comando ?? e]).map((c) => ({ ...c, tickDaOrdem: e.tick ?? null }))));
  const tela = (gx, gy) => ver((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
  const camera = async (gx, gy, px) => { await ver((c) => { window.__sertao.palco.definirZoom(c.px); window.__sertao.palco.centrarEm(c); }, { gx, gy, px }); await espera(120); };
  const andando = (sim) => ver((s) => { const { laco } = window.__sertao; if (s && laco.pausado) laco.retomar(); if (!s && !laco.pausado) laco.pausar(); }, sim);
  const tropa = (lado, ...tipos) => ver((q) => { const e = window.__sertao.estado(); return e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.lado === q.lado && q.tipos.includes(u.tipo)).map((u) => ({ id: u.id, tipo: u.tipo, gx: u.gx, gy: u.gy, fsm: u.fsm, direcao: u.direcao })); }, { lado, tipos });

  /** Um gesto: prepara, arma o olheiro, faz e confere os quadros e as ordens. `espera` diz as ordens previstas; `mudo` marca o gesto que
   *  de proposito nao muda a tela. */
  async function gesto(nome, tipos, fazer, previstos, { mudo = false, deve = null } = {}) {
    const antes = (await comandos()).length;
    const recusasAntes = await ver(() => window.__decisoes.length);
    await ver((t) => window.__olheiro.armar(t), tipos);
    await fazer();
    await espera(350);
    const olhado = await ver(() => window.__olheiro.ler());
    const lista = (await comandos()).slice(antes);
    const recusas = (await ver((n) => window.__decisoes.slice(n), recusasAntes)).filter((r) => lista.some((c) => c.type === r.comando));
    const r = {
      gesto: nome, entrada: olhado.entrada, primeiroQuadro: olhado.quadro, quadros: olhado.quadros, mudou: olhado.mudou, marcasNoChao: olhado.marcas,
      comandos: lista.map((c) => c.type), tickDaDecisao: lista.length === 0 ? null : lista.at(-1).tickDaOrdem, resultado: lista.length === 0 ? 'nenhuma ordem' : recusas.length === 0 ? 'aceito' : `recusado: ${recusas.map((x) => x.motivo).join()}`,
    };
    gestos.push(r);
    const ok = r.entrada !== null && (mudo ? r.quadros === null : r.quadros !== null && r.quadros <= QUADROS_ACEITOS);
    afirmar(ok, `${nome}: ${mudo ? 'nao muda a tela' : `a tela responde em ate ${QUADROS_ACEITOS} quadros`} (${r.quadros}, mudou ${r.mudou.join()})`);
    afirmar(r.comandos.join() === previstos.join(), `${nome}: so as ordens previstas (${previstos.join() || 'nenhuma'}; saiu ${r.comandos.join() || 'nenhuma'})`);
    if (deve !== null) afirmar(r.mudou.includes(deve), `${nome}: o que muda e ${deve} (${r.mudou.join()})`);
    return { ...r, lista };
  }
  const clicar = async (p, botao = 'left') => { await aba.mouse.move(p.x, p.y); await aba.mouse.down({ button: botao }); await espera(70); await aba.mouse.up({ button: botao }); };
  const largarTudo = async () => { await aba.keyboard.press('Escape'); await espera(80); };

  // ---------------------------------------------------------------- a obra e a rua
  await camera(33, 36, 56);
  await andando(true);
  await gesto('pegar a rua (R)', ['keydown'], () => aba.keyboard.press('r'), [], { deve: 'ferramenta' });
  const [ruaA, ruaB] = [await tela(33, 35), await tela(33, 37)];
  await aba.mouse.move(ruaA.x, ruaA.y); await espera(60); await aba.mouse.down();
  await gesto('previa da rua', ['pointermove'], () => aba.mouse.move(ruaB.x, ruaB.y), [], { deve: 'previa' });
  await gesto('Esc no meio da rua', ['keydown'], () => aba.keyboard.press('Escape'), [], { deve: 'ferramenta' });
  await gesto('soltar depois do Esc', ['pointerup'], () => aba.mouse.up(), [], { mudo: true });
  await aba.keyboard.press('r');
  await aba.mouse.move(ruaA.x, ruaA.y); await aba.mouse.down(); await aba.mouse.move(ruaB.x, ruaB.y, { steps: 5 }); await espera(80);
  await gesto('soltar a rua', ['pointerup'], () => aba.mouse.up(), ['PlaceRoad'], { deve: 'previa' });
  await largarTudo();
  const apertar = async (seletor) => {
    const p = await ver((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, largo: r.width }; }, seletor);
    if (p.largo === 0) throw new Error(`resposta: ${seletor} esta escondido`);
    await aba.mouse.move(p.x, p.y); await aba.mouse.down(); await espera(150); await aba.mouse.up(); await espera(60);
  };
  await apertar('.subaba[data-grupo="comida"]');
  const pegarPadaria = () => apertar('[data-predio="bakery"]');
  await pegarPadaria();
  const [naRoca, livre] = [await tela(25, 35), await tela(29, 36)];
  await aba.mouse.move(livre.x, livre.y); await espera(80);
  await gesto('previa da obra na roca', ['pointermove'], () => aba.mouse.move(naRoca.x, naRoca.y), [], { deve: 'previa' });
  const recusada = await gesto('clicar onde nao cabe', ['pointerdown'], () => clicar(naRoca), ['PlaceBlueprint'], { deve: 'recibo' });
  afirmar(recusada.resultado.startsWith('recusado'), `clicar onde nao cabe: a regra recusa (${recusada.resultado})`);
  await gesto('previa da obra no chao limpo', ['pointermove'], () => aba.mouse.move(livre.x, livre.y), [], { deve: 'previa' });
  await gesto('botao direito com a planta na mao', ['pointerdown'], () => clicar(livre, 'right'), [], { deve: 'ferramenta' });
  await pegarPadaria();
  await aba.mouse.move(livre.x, livre.y); await espera(80);
  const plantada = await gesto('plantar a obra', ['pointerdown'], () => clicar(livre), ['PlaceBlueprint'], { deve: 'recibo' });
  afirmar(plantada.resultado === 'aceito', `plantar a obra: a regra aceita (${plantada.resultado})`);
  await largarTudo();
  await gesto('botao direito sem nada na mao', ['pointerdown'], async () => clicar(await tela(32, 40), 'right'), [], { mudo: true });

  // ---------------------------------------------------------------- a tropa
  await camera(42, 41, 44);
  const [a, b] = [await tela(32, 37), await tela(42, 40)];
  await aba.mouse.move(a.x, a.y);
  await gesto('caixa da tropa', ['pointerup'], async () => { await aba.mouse.down(); await aba.mouse.move(b.x, b.y, { steps: 8 }); await aba.mouse.up(); }, [], { deve: 'escolhidos' });
  const [de, leste] = [await tela(46, 41), await tela(49, 41)];
  await aba.mouse.move(de.x, de.y); await aba.mouse.down({ button: 'right' }); await espera(60);
  await gesto('arrastar a formacao', ['pointermove'], () => aba.mouse.move(leste.x, leste.y), [], { deve: 'fileira' });
  await aba.screenshot({ path: path.join(pasta, 'formacao-arrastada.jpg'), type: 'jpeg', quality: 88 });
  await gesto('Esc no meio da formacao', ['keydown'], () => aba.keyboard.press('Escape'), [], { deve: 'fileira' });
  await gesto('soltar a formacao depois do Esc', ['pointerup'], () => aba.mouse.up({ button: 'right' }), [], { mudo: true });
  await aba.mouse.move(de.x, de.y); await aba.mouse.down({ button: 'right' }); await aba.mouse.move(leste.x, leste.y, { steps: 5 }); await espera(80);
  const marcha = await gesto('soltar a formacao', ['pointerup'], () => aba.mouse.up({ button: 'right' }), ['MoveUnits'], { deve: 'recibo' });
  afirmar(marcha.lista[0]?.direcao === 2 && marcha.lista[0]?.unidades.length === 13, `soltar a formacao: os treze olhando para o leste (${marcha.lista[0]?.direcao}, ${marcha.lista[0]?.unidades.length})`);
  await gesto('marchar com um clique', ['pointerup'], () => clicar(de, 'right'), ['MoveUnits'], { deve: 'recibo' });
  await espera(900);
  const bandos = await ver(() => window.__sertao.estado().grupos.lista.filter((g) => g.lado === 0).length);
  await gesto('parar (Q)', ['keydown'], () => aba.keyboard.press('q'), new Array(bandos).fill('HaltGroup'), { deve: 'recibo' });
  await largarTudo();
  await espera(300);
  const [cabra] = await tropa(0, 'militia');
  await camera(cabra.gx, cabra.gy, 56);
  await andando(false);
  const [mesma] = (await tropa(0, 'militia')).filter((u) => u.id === cabra.id);
  await aba.mouse.move(...Object.values(await tela(mesma.gx + 6, mesma.gy + 5)));
  await andando(true);
  await gesto('clique num soldado', ['pointerdown'], () => tela(mesma.gx, mesma.gy).then((p) => clicar(p)), [], {});
  const escolhidos = await ver(() => window.__cangaco.selecaoMilitar.length);
  afirmar(escolhidos === 6, `clique num soldado: o bando inteiro vem para a mao (${escolhidos})`);
  // os cabras saem do meio dos bodoqueiros: assim a caixa pega so eles
  const alvo = { gx: mesma.gx - 5, gy: mesma.gy + 5 };
  await camera(alvo.gx, alvo.gy, 56);
  await clicar(await tela(alvo.gx, alvo.gy), 'right');
  for (let i = 0; i < 60; i += 1) { await espera(200); if (i > 2 && (await tropa(0, 'militia')).every((u) => u.fsm === 'ocioso')) break; }
  await gesto('dividir (X)', ['keydown'], () => aba.keyboard.press('x'), ['SplitGroup'], { deve: 'recibo' });
  const metades = await ver(() => { const e = window.__sertao.estado(); return e.grupos.lista.filter((g) => g.lado === 0 && e.unidades.porId[g.membros[0]].tipo === 'militia').map((g) => g.membros.length); });
  afirmar(metades.length === 2, `dividir: dois bandos (${metades.join(' e ')})`);
  const parados = await tropa(0, 'militia');
  const canto = (f, soma) => tela(f(...parados.map((u) => u.gx)) + soma, f(...parados.map((u) => u.gy)) + soma);
  const [c0, c1] = [await canto(Math.min, -1), await canto(Math.max, 1)];
  await aba.keyboard.down('Shift');
  await aba.mouse.move(c0.x, c0.y);
  await gesto('caixa com Shift', ['pointerup'], async () => { await aba.mouse.down(); await aba.mouse.move(c1.x, c1.y, { steps: 8 }); await aba.mouse.up(); }, [], { deve: 'escolhidos' });
  await aba.keyboard.up('Shift');
  await gesto('juntar (J)', ['keydown'], () => aba.keyboard.press('j'), ['LinkGroups'], { deve: 'recibo' });
  await largarTudo();
  await andando(false);
  const [atirador] = await tropa(0, 'bowman');
  await camera(atirador.gx, atirador.gy, 40);
  await clicar(await tela(atirador.gx, atirador.gy));
  const inimigo = (await tropa(1, 'militia'))[0];
  await camera(Math.round((atirador.gx + inimigo.gx) / 2), Math.round((atirador.gy + inimigo.gy) / 2), 40);
  await andando(true);
  const mira = await tela(inimigo.gx, inimigo.gy);
  const vista = await ver((id) => window.__sertao.autorizadas().unidades.includes(id), inimigo.id);
  await gesto(vista ? 'atirar no inimigo' : 'marchar para o inimigo ainda na nevoa', ['pointerup'], () => clicar(mira, 'right'), [vista ? 'AttackUnit' : 'MoveUnits'], { deve: 'recibo' });
  await aba.screenshot({ path: path.join(pasta, 'ordem-de-tiro.jpg'), type: 'jpeg', quality: 88 });

  // ---------------------------------------------------------------- a pausa e a volta para a aba
  await gesto('pausar (P)', ['keydown'], () => aba.keyboard.press('p'), [], { deve: 'pausa' });
  const paradoEm = await ver(() => window.__sertao.estado().tick);
  await espera(700);
  afirmar(await ver(() => window.__sertao.estado().tick) === paradoEm, 'pausar: a partida nao anda parada');
  await gesto('retomar (P)', ['keydown'], () => aba.keyboard.press('p'), [], { deve: 'pausa' });
  // outra aba na frente: o navegador para os quadros desta. Se ele nao esconder a pagina, o registro diz por qual meio ela foi escondida
  const outra = await jogo.navegador.newPage();
  await outra.bringToFront();
  await espera(400);
  let meio = 'outra aba na frente';
  if (await ver(() => document.visibilityState) !== 'hidden') {
    meio = 'evento de aba oculta disparado pelo roteiro';
    await ver(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  }
  const saiu = await ver(() => ({ tick: window.__sertao.estado().tick, pausado: window.__sertao.laco.pausado, sons: window.__cangacoSom.contadores() }));
  await espera(4000);
  await outra.close();
  await aba.bringToFront();
  await ver(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await espera(500);
  const voltou = await ver(() => ({ tick: window.__sertao.estado().tick, pausado: window.__sertao.laco.pausado, sons: window.__cangacoSom.contadores() }));
  afirmar(saiu.pausado && voltou.pausado && saiu.tick === voltou.tick, `sair da aba pausa, e voltar nao anda sozinho (passo ${saiu.tick} -> ${voltou.tick})`);
  const somDe = (s) => JSON.stringify(Object.fromEntries(Object.entries(s.sons).filter(([k]) => k !== 'fundo' && k !== 'trabalho')));
  afirmar(somDe(saiu) === somDe(voltou), 'voltar para a aba nao repete som de evento');
  await ver(() => {
    const { palco, laco, estado } = window.__sertao; const saltos = []; let antes = estado().tick;
    window.__saltos = saltos;
    const olhar = () => { const t = estado().tick; saltos.push(t - antes); antes = t; if (saltos.length < 60) window.requestAnimationFrame(olhar); };
    void palco; void laco; window.requestAnimationFrame(olhar);
  });
  await gesto('retomar depois de voltar (P)', ['keydown'], () => aba.keyboard.press('p'), [], { deve: 'pausa' });
  await espera(900);
  const saltos = await ver(() => window.__saltos);
  afirmar(Math.max(...saltos) <= 1, `retomar nao dispara passos acumulados: no maximo ${Math.max(...saltos)} por quadro`);

  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim();
  const limpa = execFileSync('git', ['status', '--short', '--', 'src', 'data', 'public'], { cwd: RAIZ, encoding: 'utf8' }).trim() === '';
  const placa = await lerPlaca(aba);
  const resumo = {
    commit, arvoreLimpa: limpa, navegador: jogo.versao, placa, janela: [1920, 1080], semente: 1, quadrosAceitos: QUADROS_ACEITOS, gestos: gestos.length,
    piorEmQuadros: Math.max(...gestos.map((g) => g.quadros ?? 0)), foraDaConta: gestos.filter((g) => (g.quadros ?? 0) > QUADROS_ACEITOS).length,
    volta: { meio, passoAoSair: saiu.tick, passoAoVoltar: voltou.tick, maiorSaltoPorQuadro: Math.max(...saltos) }, registro: gestos, erros: jogo.erros, falhas,
  };
  writeFileSync(path.join(pasta, 'resposta.json'), `${JSON.stringify(resumo, null, 2)}\n`);
  console.log(`resposta: ${gestos.length} gestos, pior ${resumo.piorEmQuadros} quadros, falhas ${falhas.length}, erros ${jogo.erros.length}, placa ${placa}`);
  if (falhas.length + jogo.erros.length > 0) { console.log([...falhas, ...jogo.erros.slice(0, 5)].join('\n')); process.exitCode = 1; }
} finally {
  await jogo.fechar();
}
