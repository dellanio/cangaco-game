// K-TELA-GOLPE-A-GOLPE — a mesma batalha na pagina, a 1x e a 3x, com a camera andando, no perfil leve e com o som mudo. A cada quadro se
// anota o passo da partida e o que o desenho ja contou; depois a batalha e refeita so pela simulacao, no Node, e as duas contas tem de
// ser iguais em todos os quadros. No fim, as tiras: preparacao, disparo, voo, impacto ou erro, e recuperacao, em quadros parados.
//   node tools/trava-de-testes.js node tools/sertao/golpes.mjs [--saida docs/propostas/evidencias/golpes] [--placa rtx] [--segundos 25]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, andar, caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/golpes'));
const segundos = Number(opcao('--segundos', '25'));
const RODADAS = [
  { nome: '1x-alto', velocidade: 1, imagem: 'alto', camera: false, mudo: false },
  { nome: '3x-alto-camera-andando', velocidade: 3, imagem: 'alto', camera: true, mudo: false },
  { nome: '1x-leve-mudo', velocidade: 1, imagem: 'leve', camera: false, mudo: true },
  { nome: '3x-leve-mudo-camera-andando', velocidade: 3, imagem: 'leve', camera: true, mudo: true },
];
const TIPOS = ['disparo', 'acerto', 'erro', 'chao', 'casa', 'conversao', 'amigo'];

const sim = await abrirSim();
const { step } = await sim.carregar('/src/sim/tick.ts');
const { hashDoEstado } = await sim.carregar('/src/sim/hash-do-estado.ts');
const { tropasFrenteAFrente, MISTURADA } = await sim.carregar('/tests/helpers/batalha-ate-o-fim.ts');

/** As duas tropas ja mandadas uma contra a outra, a poucos passos do choque. */
function inicio() {
  let s = step(tropasFrenteAFrente(60, MISTURADA), []);
  const doLado = (lado) => s.unidades.ordem.filter((id) => s.unidades.porId[id].lado === lado);
  s = step(s, [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(lado), alvo: doLado(1 - lado)[0], lado })));
  for (let i = 0; i < 12; i += 1) s = step(s, []);
  return s;
}
/** O que a regra diz que aconteceu num passo, contado pelos eventos dela: nada aqui passa pelo codigo da tela. */
function doPasso(antes, depois) {
  const chegam = (antes.projeteis ?? []).filter((p) => p.restantes <= 1);
  const batidas = depois.events.filter((e) => e.type === 'unit-struck');
  const ladoDe = (id) => antes.unidades.porId[id]?.lado ?? chegam.find((p) => p.de.id === id)?.de.lado;
  // quem atira nao da golpe de mao: toda batida de um atirador e um projetil que chegou
  const atiradores = new Set(chegam.map((p) => p.de.id));
  return {
    disparo: depois.events.filter((e) => e.type === 'projectile-fired').length,
    acerto: batidas.filter((e) => e.acertou).length, erro: batidas.filter((e) => !e.acertou).length,
    chao: chegam.length - batidas.filter((e) => atiradores.has(e.atacante)).length,
    casa: depois.events.filter((e) => e.type === 'building-attacked').length,
    conversao: depois.events.filter((e) => e.type === 'unit-converted').length,
    amigo: batidas.filter((e) => ladoDe(e.atacante) === antes.unidades.porId[e.alvo]?.lado).length,
  };
}
const comeco = inicio();
/** A batalha inteira no Node: conta acumulada e hash de cada passo. So cresce quando uma rodada pede mais. */
const historia = [{ estado: comeco, conta: Object.fromEntries(TIPOS.map((t) => [t, 0])) }];
function ate(tick) {
  while (comeco.tick + historia.length - 1 < tick) {
    const h = historia.at(-1); const s = step(h.estado, []); const p = doPasso(h.estado, s);
    historia.push({ estado: s, conta: Object.fromEntries(TIPOS.map((t) => [t, h.conta[t] + p[t]])) });
  }
  return historia[tick - comeco.tick];
}
const meio = (() => { const us = comeco.unidades.ordem.map((id) => comeco.unidades.porId[id]); return { gx: us.reduce((n, u) => n + u.gx, 0) / us.length, gy: us.reduce((n, u) => n + u.gy, 0) / us.length }; })();

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const rodadas = []; const tiras = [];
let placa = null;
try {
  mkdirSync(pasta, { recursive: true });
  for (const r of RODADAS) {
    const contexto = await jogo.navegador.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await contexto.addInitScript((imagem) => { window.localStorage.setItem('cangaco:imagem', imagem); }, r.imagem);
    const aba = await jogo.abrir('?pausado', { contexto });
    placa ??= await lerPlaca(aba);
    await sossegar(aba);
    await aba.evaluate((s) => { window.__sertao.substituir(s); }, comeco);
    await olhar(aba, { ...meio, px: 44 });
    // o som so existe depois de um gesto; mudo e a tecla do proprio jogo, na caixa de opcoes
    await aba.mouse.move(900, 500);
    if (r.mudo) await aba.evaluate(() => { const e = document.querySelector('[data-volume="mudo"]'); if (!e.checked) e.click(); });
    const lido = await aba.evaluate(async ({ velocidade, camera, seg, c }) => {
      const j = window.__sertao; const { palco, laco } = j;
      while (laco.velocidade < velocidade) laco.acelerar();
      while (laco.velocidade > velocidade) laco.desacelerar();
      const quadros = [];
      const inicio = performance.now();
      laco.retomar();
      await new Promise((fim) => {
        const um = (agora) => {
          const t = (agora - inicio) / 1000;
          quadros.push([j.estado().tick, Number(t.toFixed(3)), { ...palco.mundo.efeitos.contas }, palco.mundo.projeteis.noAr, palco.mundo.projeteis.caidos]);
          if (camera) { palco.definirZoom(33 + 11 * Math.cos(t)); palco.centrarEm({ gx: c.gx + 6 * Math.sin(t * 0.9), gy: c.gy + 4 * Math.sin(t * 1.3) }); }
          if (t < seg) window.requestAnimationFrame(um); else fim();
        };
        window.requestAnimationFrame(um);
      });
      laco.pausar();
      const no = j.estado();
      const antes = palco.mundo.projeteis.noAr;
      for (let i = 0; i < 20; i += 1) await new Promise((f) => { window.requestAnimationFrame(f); });
      return {
        quadros, tick: no.tick, hash: j.hash(), perfil: palco.perfil, noAr: antes, noArDepois: palco.mundo.projeteis.noAr, noEstado: (no.projeteis ?? []).length,
        contas: { ...palco.mundo.efeitos.contas }, som: window.__cangacoSom.contadores().porId ?? null, velocidade: laco.velocidade,
      };
    }, { velocidade: r.velocidade, camera: r.camera, seg: segundos, c: meio });
    const fim = ate(lido.tick);
    const tortos = lido.quadros.filter(([tick, , contas]) => TIPOS.some((t) => contas[t] !== ate(tick).conta[t]));
    const saltos = lido.quadros.slice(1).map((q, i) => q[0] - lido.quadros[i][0]);
    afirmar(hashDoEstado(fim.estado) === lido.hash, `${r.nome}: a partida da pagina e a do Node tem o mesmo hash no passo ${lido.tick}`);
    afirmar(tortos.length === 0, `${r.nome}: a conta do desenho e a da regra batem nos ${lido.quadros.length} quadros${tortos.length === 0 ? '' : ` (primeiro torto: ${JSON.stringify(tortos[0])} contra ${JSON.stringify(ate(tortos[0][0]).conta)})`}`);
    afirmar(TIPOS.slice(0, 4).every((t) => fim.conta[t] > 0), `${r.nome}: a rodada teve de tudo: ${JSON.stringify(fim.conta)}`);
    afirmar(lido.perfil === r.imagem && lido.velocidade === r.velocidade, `${r.nome}: perfil ${lido.perfil}, velocidade ${lido.velocidade}`);
    afirmar(lido.noAr === lido.noArDepois && lido.noAr === lido.noEstado, `${r.nome}: parado, ${lido.noAr} projeteis no ar ficam no ar (o estado tem ${lido.noEstado})`);
    rodadas.push({
      ...r, ticks: lido.tick - comeco.tick, quadros: lido.quadros.length, quadrosTortos: tortos.length, maiorSaltoDePassos: Math.max(0, ...saltos), hashIgual: hashDoEstado(fim.estado) === lido.hash,
      contas: lido.contas, eventos: fim.conta, noArParado: lido.noAr, som: lido.som,
    });
    // trocada a partida, nada voa nem fica cravado
    const limpo = await aba.evaluate((s) => { const j = window.__sertao; j.substituir(s); const { projeteis, efeitos } = j.palco.mundo; return [projeteis.noAr, projeteis.caidos, ...Object.values(efeitos.contas)]; }, comeco);
    afirmar(limpo.every((n) => n === 0), `${r.nome}: trocada a partida, sobra ${JSON.stringify(limpo)}`);
    await contexto.close();
  }

  // ---------------------------------------------------------------- as tiras
  /** O passo da batalha em que `quer` vale com menos gente em volta de quem apanhou, para a foto ler um golpe so; e longe das cenas ja
   *  fotografadas, para cada tira mostrar outra briga. */
  const usados = [];
  function cena(quer) {
    ate(comeco.tick + 420);
    let melhor = null;
    for (let i = 12; i < historia.length - 12; i += 1) {
      const [antes, agora] = [historia[i - 1].estado, historia[i].estado];
      const c = quer(antes, agora);
      if (c === null) continue;
      const perto = agora.unidades.ordem.filter((id) => { const u = agora.unidades.porId[id]; return Math.abs(u.gx - c.gx) < 3 && Math.abs(u.gy - c.gy) < 3; }).length;
      const nota = perto + (usados.some((t) => Math.abs(t - agora.tick) < 20) ? 100 : 0);
      if (melhor === null || nota < melhor.nota) melhor = { ...c, tick: agora.tick, perto, nota };
    }
    if (melhor !== null) usados.push(melhor.tick);
    return melhor;
  }
  const batida = (antes, agora, f) => { const e = agora.events.find((x) => x.type === 'unit-struck' && f(x, antes)); const u = e === undefined ? undefined : antes.unidades.porId[e.alvo]; return u === undefined ? null : { gx: u.gx, gy: u.gy, quem: e }; };
  const deLonge = (antes, id) => (antes.projeteis ?? []).some((p) => p.de.id === id && p.restantes <= 1);
  const CENAS = {
    'flecha-que-acerta': (a, b) => batida(a, b, (e) => e.acertou && deLonge(a, e.atacante)),
    'flecha-no-chao': (a, b) => { const p = (a.projeteis ?? []).find((q) => q.restantes <= 1 && !b.events.some((e) => e.type === 'unit-struck' && e.atacante === q.de.id)); return p === undefined ? null : { ...p.alvoTile, quem: { atacante: p.de.id } }; },
    'golpe-que-acerta': (a, b) => batida(a, b, (e) => e.acertou && !deLonge(a, e.atacante) && !b.events.some((m) => m.type === 'unit-killed' && m.unidade === e.alvo)),
    'golpe-que-erra': (a, b) => batida(a, b, (e) => !e.acertou && !deLonge(a, e.atacante)),
    'golpe-que-mata': (a, b) => batida(a, b, (e) => b.events.some((m) => m.type === 'unit-killed' && m.unidade === e.alvo)),
    'fogo-amigo': (a, b) => batida(a, b, (e) => deLonge(a, e.atacante) && a.unidades.porId[e.atacante]?.lado === a.unidades.porId[e.alvo]?.lado),
  };
  const aba = await jogo.abrir('?pausado');
  await sossegar(aba);
  for (const [nome, quer] of Object.entries(CENAS)) {
    const c = cena(quer);
    if (c === null) { afirmar(false, `tira ${nome}: a batalha nao teve um caso`); continue; }
    const longe = nome.startsWith('flecha') || nome === 'fogo-amigo';
    /** Passos em volta do golpe: preparacao, vespera, o golpe, logo depois e a recuperacao. */
    const momentos = longe ? [['preparacao', -10], ['voo', -3], ['chegada', 0], ['logo depois', 2], ['recuperacao', 7]] : [['preparacao', -5], ['vespera', -1], ['golpe', 0], ['logo depois', 2], ['recuperacao', 7]];
    const de = Math.max(comeco.tick, c.tick - 14);
    await aba.evaluate((s) => { window.__sertao.substituir(s); }, ate(de).estado);
    await olhar(aba, { gx: c.gx, gy: c.gy, px: 80 });
    let agora = de;
    for (const [momento, dt] of momentos) {
      await andar(aba, c.tick + dt - agora); agora = c.tick + dt;
      const t = await aba.evaluate((q) => window.__sertao.palco.telaDaCelula(q), { gx: c.gx, gy: c.gy });
      const arquivo = `${nome}-${momentos.findIndex((m) => m[0] === momento) + 1}-${momento.replaceAll(' ', '-')}.jpg`;
      const f = await fotografar(aba, path.join(pasta, arquivo), { clip: { x: t.x - 260, y: t.y - 200, width: 520, height: 320 }, cena: nome, momento, passosDoGolpe: dt, atacante: c.quem.atacante, alvo: c.quem.alvo ?? null });
      tiras.push({ arquivo: f.arquivo, cena: nome, momento, tick: f.tick, passosDoGolpe: dt, sha256: f.sha256 });
    }
    afirmar(true, `tira ${nome}: passo ${c.tick}, ${c.perto} pessoas em volta`);
  }
  // ---------------------------------------------------------------- a opcao, com a partida aberta
  const antes = await aba.evaluate(() => ({ hash: window.__sertao.hash(), perfil: window.__sertao.palco.perfil, marca: (window.__naoRecarregou = true) }));
  await aba.locator('#abas [data-aba="opcoes"]').click({ delay: 150 });
  await aba.locator('#opcoes [data-acao="opcoes-de-som"]').click({ delay: 150 });
  const outro = antes.perfil === 'alto' ? 'leve' : 'alto';
  await aba.locator('select[data-opcao="imagem"]').first().selectOption(outro);
  const depois = await aba.evaluate(() => ({ hash: window.__sertao.hash(), perfil: window.__sertao.palco.perfil, marca: window.__naoRecarregou === true, guardado: window.localStorage.getItem('cangaco:imagem') }));
  afirmar(depois.perfil === outro && depois.marca && depois.hash === antes.hash && depois.guardado === outro, `a opcao troca ${antes.perfil} por ${depois.perfil} sem recarregar e sem mexer na partida`);

  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'golpes.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, semente: comeco.rng.seed, doPasso: comeco.tick, rodadas, tiras, opcao: { antes, depois }, falhas, erros: jogo.erros }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); await sim.fechar(); }
