// K-TELA-BATALHA-60X60 — sessenta contra sessenta na pagina, com as regras de verdade e as ordens do jogador dadas com o mouse. Tres
// momentos (aproximacao, choque e fim) x tres zooms x cor e cinza; cada foto leva o que o estado e a tela diziam naquele passo.
//   node tools/trava-de-testes.js node tools/sertao/batalha.mjs [--saida docs/propostas/evidencias/batalha-60x60] [--placa rtx]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, andar, caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { criarMao } from './mao.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/batalha-60x60'));
const TETO = 2400;
const sim = await abrirSim();
const { step } = await sim.carregar('/src/sim/tick.ts');
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { caixaDeTipo } = await sim.carregar('/src/sim/footprint.ts');
const { posicaoDaUnidade } = await sim.carregar('/src/sim/selectors.ts');
const { classeDaUnidade } = await sim.carregar('/src/sim/condicao.ts');
const { tropasFrenteAFrente, MISTURADA } = await sim.carregar('/tests/helpers/batalha-ate-o-fim.ts');

// o outro bando ja vem marchando; o nosso so se mexe quando o mouse mandar
let comeco = step(tropasFrenteAFrente(60, MISTURADA), []);
const doLado = (s, lado) => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === lado);
comeco = step(comeco, [{ type: 'AttackUnit', unidades: doLado(comeco, 1).map((u) => u.id), alvo: doLado(comeco, 0)[0].id, lado: 1 }]);
const NOSSOS = doLado(comeco, 0).map((u) => u.id);
const media = (us) => ({ gx: us.reduce((n, u) => n + u.gx, 0) / us.length, gy: us.reduce((n, u) => n + u.gy, 0) / us.length });

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const fotos = []; const ordens = [];
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?pausado');
  const placa = await lerPlaca(aba);
  await sossegar(aba);
  await aba.evaluate((s) => { window.__sertao.substituir(s); }, comeco);
  const mao = criarMao(aba, { dados: gameData, caixaDeTipo, posicaoDaUnidade, ehMilitar: (t) => classeDaUnidade(t, gameData) === 'militar' });
  const ler = async () => JSON.parse(await aba.evaluate(() => JSON.stringify(window.__sertao.estado())));
  /** Um gesto do jogador, e a prova de que ele virou o comando: o laco esta parado, entao a gravacao so o mostra no passo seguinte. */
  async function mandar(comando) {
    await mao.executar(await ler(), comando);
    await andar(aba, 1);
    const saiu = await aba.evaluate(() => JSON.parse(window.__cangaco.gravacao()).entradas.at(-1));
    const tipos = (saiu?.comandos ?? []).map((c) => c.type);
    afirmar(tipos.includes(comando.type), `o mouse mandou ${comando.type} no passo ${saiu?.tick ?? '?'}: ${tipos.join(', ') || 'nada'}`);
    ordens.push({ tick: saiu?.tick ?? null, pedido: comando.type, saiu: tipos });
  }
  const contar = (s) => {
    const lutando = s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => ['lutando', 'atirando', 'atacando'].includes(u.fsm));
    return { nossos: doLado(s, 0).length, deles: doLado(s, 1).length, lutando: lutando.length, frente: lutando.length === 0 ? null : media(lutando), noAr: (s.projeteis ?? []).length };
  };

  const entreOsLados = (s) => {
    let par = null;
    for (const a of doLado(s, 0)) for (const b of doLado(s, 1)) { const d = Math.hypot(a.gx - b.gx, a.gy - b.gy); if (par === null || d < par.d) par = { d, a, b }; }
    return par === null ? media([...doLado(s, 0), ...doLado(s, 1)]) : media([par.a, par.b]);
  };

  async function momento(nome, porPonteiro) {
    const s = await ler();
    const n = contar(s);
    // sem ninguem lutando neste passo, o meio do caminho entre os dois mais proximos: a 80 px o quadro tem de pegar os dois lados
    const centro = n.frente !== null && nome !== 'fim' ? n.frente : entreOsLados(s);
    for (const px of [80, 44, 22]) {
      await olhar(aba, { ...centro, px });
      if (porPonteiro !== undefined) {
        const alvo = porPonteiro(s, centro);
        if (alvo !== null) {
          const p = await aba.evaluate((u) => { const { palco } = window.__sertao; const t = palco.telaDaCelula(u); return { x: t.x, y: t.y - palco.vista.pxPorCelula * 0.3 }; }, posicaoDaUnidade(s, alvo));
          await aba.mouse.move(p.x, p.y); await mao.quadro(); await mao.quadro();
        }
      }
      await aba.waitForTimeout(400);
      const tela = await aba.evaluate(() => {
        const { palco } = window.__sertao; const { mundo } = palco; const { luta, alcance, marcas } = mundo.sinais;
        return {
          ameacas: luta.ameacas.length, alvos: luta.alvos.length, celulasNoAlcance: alcance.celulas, marcas, mira: palco.mira, cursor: palco.desenhista.domElement.style.cursor,
          destino: palco.destino === null ? null : { gx: palco.destino.gx, gy: palco.destino.gy }, contas: { ...mundo.efeitos.contas }, noAr: mundo.projeteis.noAr, noChao: mundo.projeteis.caidos,
          destinos: luta.destinos.length, corpos: mundo.gente.vivos.size, caidos: mundo.gente.mortos.length, naMao: window.__cangaco.selecaoMilitar.length, chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos,
        };
      });
      for (const cinza of [false, true]) {
        const f = await fotografar(aba, path.join(pasta, `${nome}-${px}px-${cinza ? 'cinza' : 'cor'}.jpg`), { cinza, momento: nome, situacao: n, tela });
        fotos.push({ arquivo: f.arquivo, momento: nome, leitura: f.leitura, pxPorCelula: f.camera.pxPorCelula, tick: f.tick, hash: f.hash, sha256: f.sha256, situacao: n, tela });
      }
      afirmar(tela.corpos === n.nossos + n.deles, `${nome} ${px}px: ${tela.corpos} corpos na tela para ${n.nossos} + ${n.deles} vivos`);
    }
  }
  /** O inimigo mais perto de um ponto. */
  const inimigoPerto = (s, c) => doLado(s, 1).map((u) => ({ u, d: Math.hypot(u.gx - c.gx, u.gy - c.gy) })).sort((a, b) => a.d - b.d)[0]?.u ?? null;

  // ---------------------------------------------------------------- 1. a aproximacao: a tropa inteira na mao, com destino e frente
  let s = await ler();
  const [nos, eles] = [media(doLado(s, 0)), media(doLado(s, 1))];
  await mandar({ type: 'MoveUnits', unidades: NOSSOS, destino: { gx: Math.round((nos.gx + eles.gx) / 2), gy: Math.round(nos.gy + 3) }, direcao: 4 });
  await andar(aba, 8);
  await momento('aproximacao');
  const primeira = fotos.at(-1);
  afirmar(primeira.tela.destino !== null && primeira.tela.naMao === 60, `aproximacao: ${primeira.tela.naMao} na mao, destino ${JSON.stringify(primeira.tela.destino)}`);
  afirmar(fotos.every((f) => f.tela.destinos > 0), `aproximacao: ${primeira.tela.destinos} destinos marcados em toda foto`);
  afirmar(primeira.tela.celulasNoAlcance > 0, `aproximacao: ${primeira.tela.celulasNoAlcance} celulas no alcance dos atiradores`);

  // ---------------------------------------------------------------- 2. o choque
  for (let i = 0; i < 60; i += 1) { s = await ler(); if (contar(s).lutando >= 24) break; await andar(aba, 5); }
  await mandar({ type: 'AttackUnit', unidades: doLado(s, 0).map((u) => u.id), alvo: inimigoPerto(s, contar(s).frente ?? nos).id });
  await andar(aba, 14);
  await momento('choque', inimigoPerto);
  const choque = fotos.at(-1);
  afirmar(choque.situacao.lutando >= 24, `choque: ${choque.situacao.lutando} lutando`);
  afirmar(choque.tela.ameacas > 0 && choque.tela.alvos > 0, `choque: ${choque.tela.ameacas} ameacas e ${choque.tela.alvos} alvos marcados`);
  afirmar(choque.tela.mira !== null && choque.tela.cursor === 'crosshair', `choque: o ponteiro sobre o inimigo mostra a mira (${choque.tela.mira}, ${choque.tela.cursor})`);

  // ---------------------------------------------------------------- 3. ate um lado ficar com poucos: o jogador manda quem ficou a toa
  const comecoDoFim = (await ler()).tick;
  for (;;) {
    s = await ler(); const n = contar(s);
    if (Math.min(n.nossos, n.deles) <= 10 || s.tick - comecoDoFim > TETO) break;
    const ocioso = s.grupos.lista.find((g) => g.lado === 0 && g.ordem === undefined && g.agressores === undefined);
    const homem = s.unidades.porId[ocioso?.membros[0] ?? ''];
    if (homem !== undefined) {
      try { await mandar({ type: 'AttackUnit', unidades: ocioso.membros, alvo: inimigoPerto(s, homem).id }); } catch (e) { console.log(`     gesto perdido no passo ${s.tick}: ${e.message}`); }
    }
    await andar(aba, 30);
  }
  const n = contar(s);
  afirmar(Math.min(n.nossos, n.deles) <= 10, `fim: sobraram ${n.nossos} nossos e ${n.deles} deles no passo ${s.tick}`);
  if (n.nossos > 0) await mao.escolher(s, doLado(s, 0).map((u) => u.id)).catch((e) => { console.log(`     nao escolhi os que sobraram: ${e.message}`); });
  await momento('fim');

  // a partida das fotos se refaz so pela simulacao, com os comandos que o mouse deu
  const gravacao = await aba.evaluate(() => ({ g: JSON.parse(window.__cangaco.gravacao()), hash: window.__sertao.hash(), tick: window.__sertao.estado().tick }));
  const { reproduzir } = await sim.carregar('/src/gravacao.ts');
  const { hashDoEstado } = await sim.carregar('/src/sim/hash-do-estado.ts');
  const refeita = hashDoEstado(reproduzir(gravacao.g, { ateTick: gravacao.tick, aCadaTicks: gravacao.tick + 1, aoCheckpoint: () => undefined }, gameData));
  afirmar(refeita === gravacao.hash, `a gravacao refeita no Node da o mesmo hash no passo ${gravacao.tick}`);
  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'batalha.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, semente: comeco.rng.seed, ordens, fotos, hashRefeito: refeita === gravacao.hash, falhas, erros: jogo.erros }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); await sim.fechar(); }
