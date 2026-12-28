// K-TELA-SIGILO-DA-PREVIA e K-TELA-ALIADO-NAO-E-ALVO — no build, com o mouse. (1) Duas abas no mesmo estado conhecido, uma delas com uma
// casa que ninguem do lado viu: os mesmos gestos tem de dar a mesma placa, texto, marca, cursor, minimapa e som. (2) Dois aliados e um
// inimigo, com a vista junta e com a separada: quem se ve, o que o clique manda e o que a regra responde.
//   node tools/sertao/aliados.mjs [--saida docs/propostas/evidencias/mundo/aliados] [--placa rtx]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { apertar } = createRequire(import.meta.url)('../shots/_sala.js');
const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mundo/aliados'));
/** Onde a casa oculta fica: chao ja descoberto, longe de qualquer olho do lado. */
const LONGE = { gx: 60, gy: 38 };

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const falhas = []; const fotos = []; const maquina = { placa: null };
const afirmar = (certo, texto) => { if (!certo) falhas.push(texto); console.log(`${certo ? 'ok  ' : 'NAO '} ${texto}`); };
const sossegar = async (aba) => { await aba.keyboard.press('Escape'); await aba.evaluate(() => { for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; } }); };
const tela = (aba, gx, gy) => aba.evaluate((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
const camera = async (aba, gx, gy, px = 44) => { await aba.evaluate((c) => { window.__sertao.palco.definirZoom(c.px); window.__sertao.palco.centrarEm(c); }, { gx, gy, px }); await aba.waitForTimeout(150); };
const clicar = async (aba, p, botao = 'left') => { await aba.mouse.move(p.x, p.y); await aba.waitForTimeout(60); await aba.mouse.down({ button: botao }); await aba.waitForTimeout(150); await aba.mouse.up({ button: botao }); };
const comandos = (aba) => aba.evaluate(() => JSON.parse(window.__cangaco.gravacao()).entradas.flatMap((e) => e.comandos ?? [e.comando]).map(({ type, alvo, destino, unidades }) => ({ type, alvo, destino, unidades: unidades?.length })));
const andar = (aba, n) => aba.evaluate((k) => {
  const j = window.__sertao; const recusas = [];
  for (let i = 0; i < k; i += 1) { j.laco.avancar(1); for (const e of j.estado().events) if (e.type === 'command-rejected') recusas.push({ comando: e.command, motivo: e.motivo, tick: j.estado().tick }); }
  return recusas;
}, n);
const fotografar = async (aba, nome) => {
  const arquivo = `${nome}.jpg`;
  const estado = await aba.evaluate(() => { const j = window.__sertao; return { camera: { pxPorCelula: j.palco.vista.pxPorCelula, centro: [j.palco.vista.x, j.palco.vista.z] }, lado: j.lado, semente: j.estado().rng.seed, tick: j.estado().tick, clima: document.querySelector('#relogio-do-sol').textContent }; });
  const foto = await aba.screenshot({ path: path.join(pasta, arquivo), type: 'jpeg', quality: 88 });
  writeFileSync(path.join(pasta, `${arquivo}.json`), `${JSON.stringify({ ...estado, resolucao: [1920, 1080] }, null, 2)}\n`);
  fotos.push({ arquivo, sha256: createHash('sha256').update(foto).digest('hex') });
};
/** Monta a cena na aba, a partir do recorte: `casa` poe a casa do outro bando; `espia` leva um dos nossos ate ela. */
const montar = (aba, o) => aba.evaluate(({ longe, casa, espia }) => {
  const j = window.__sertao; const s = j.estado();
  const unidades = { ...s.unidades.porId }; const predios = { ...s.predios.porId }; const ordem = [...s.predios.ordem];
  const nossos = s.unidades.ordem.filter((id) => unidades[id].lado === j.lado);
  if (espia) unidades[nossos.find((id) => unidades[id].tipo === 'militia')] = { ...unidades[nossos.find((id) => unidades[id].tipo === 'militia')], gx: longe.gx + 1, gy: longe.gy + 4 };
  if (casa) { const molde = ordem.map((id) => predios[id]).find((p) => p.tipo === 'bakery'); predios.oculta = { ...molde, id: 'oculta', lado: 1 - j.lado, ...longe, ocupante: null }; ordem.push('oculta'); }
  const tudo = s.descoberto[j.lado].map(() => -1);
  const novo = { ...s, predios: { porId: predios, ordem }, unidades: { ...s.unidades, porId: unidades }, descoberto: { ...s.descoberto, [j.lado]: tudo } };
  j.substituir(novo); j.laco.avancar(1);
  return { lado: j.lado, vejo: j.autorizadas().predios.includes('oculta'), hash: j.hash() };
}, { longe: LONGE, ...o });

/** Onde o relogio das abas comparadas para: as duas desenham o mesmo instante. */
const PARADO = 60_000;
/** Tudo o que a pessoa ve ou ouve agora, com a foto inteira da janela. */
const perceber = async (aba) => {
  await aba.clock.runFor(80);
  const lido = await aba.evaluate(ler);
  return { ...lido, foto: (await aba.screenshot({ type: 'png' })).toString('base64') };
};
/** Os pixels em que duas fotos do mesmo instante diferem. A placa arredonda um ou outro pixel em 1/255 entre duas aberturas iguais (o par de
 *  controle mede isso): conta a partir de 3/255. `perto` sao pontos da janela em volta dos quais a diferenca e esperada. */
const TOLERA = 2;
const olho = await jogo.navegador.newPage();
const compararFotos = (a, b, perto = []) => olho.evaluate(async ({ fotos: duas, tolera, perto: pontos, raio }) => {
  const [x, y] = await Promise.all(duas.map(async (f) => {
    const i = await window.createImageBitmap(await (await fetch(`data:image/png;base64,${f}`)).blob());
    const c = new window.OffscreenCanvas(i.width, i.height); const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, i.width, i.height);
  }));
  let maior = 0; let fora = 0; let dentro = 0;
  for (let i = 0; i < x.data.length; i += 4) {
    const d = Math.max(Math.abs(x.data[i] - y.data[i]), Math.abs(x.data[i + 1] - y.data[i + 1]), Math.abs(x.data[i + 2] - y.data[i + 2]));
    if (d > maior) maior = d;
    if (d <= tolera) continue;
    const px = (i / 4) % x.width; const py = Math.floor(i / 4 / x.width);
    if (pontos.some((p) => Math.abs(p.x - px) <= raio && Math.abs(p.y - py) <= raio)) dentro += 1; else fora += 1;
  }
  return { maior, fora, dentro };
}, { fotos: [a, b], tolera: TOLERA, perto, raio: 70 });
const ler = () => {
  const j = window.__sertao; const { palco } = j;
  const mini = document.querySelector('canvas[data-campo="minimapa"]');
  const som = window.__cangacoSom.contadores();
  const p = palco.mundo.sinais.previa;
  const { desdeMs: _d, ...destino } = palco.destino ?? {}; const { desdeMs: _r, ...recibo } = palco.recibo ?? {};
  return {
    placa: palco.resumo(), minimapa: mini.toDataURL(), cursor: window.getComputedStyle(palco.desenhista.domElement).cursor, destino, recibo, aviso: palco.avisoNoChao,
    previa: p === null ? null : { cabe: p.cabe, motivo: p.motivo, incerto: p.incerto, custo: p.custo }, etiqueta: [...document.querySelectorAll('#jogo > div > div > *')].filter((e) => !e.hidden).map((e) => e.textContent),
    sons: { porId: som.porId, vozes: som.trabalho.vozes }, painel: document.querySelector('#painel-predio')?.hidden ?? null, sombras: palco.medidas.triangulos,
  };
};
/** O que mudou entre as duas abas. A foto entra pelos pixels, e so conta o que esta longe de `perto`. */
const diferencas = async (a, b, perto) => {
  const partes = Object.keys(a).filter((k) => k !== 'foto' && JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  const pixels = await compararFotos(a.foto, b.foto, perto);
  return { partes: pixels.fora > 0 ? [...partes, 'pixels'] : partes, pixels };
};

const sigilo = []; const partidas = [];
try {
  mkdirSync(pasta, { recursive: true });
  // ================================================================ 1. a casa que ninguem viu
  const abrirCena = async ({ lado = 0, recarregar = false, ...o }) => {
    const aba = await jogo.abrir(`?recorte&pausado&semente=1&lado=${lado}`, { relogio: PARADO });
    maquina.placa ??= await lerPlaca(aba);
    await sossegar(aba);
    const m = await montar(aba, o);
    // carregada: a memoria do lado nasce do save, e nao do que a aba ja tinha mostrado
    if (recarregar) await aba.evaluate(() => { const j = window.__sertao; j.substituir(JSON.parse(JSON.stringify(j.estado()))); });
    await camera(aba, LONGE.gx - 4, LONGE.gy + 1);
    return { aba, ...m };
  };
  const soldadosNaTela = (aba) => aba.evaluate(() => { const j = window.__sertao; const e = j.estado(); return window.__cangaco.selecaoMilitar.map((id) => j.palco.telaDaCelula(e.unidades.porId[id])); });
  /** Os gestos que poderiam denunciar a casa, um atras do outro, com o que se percebe depois de cada um. */
  const passar = async (aba) => {
    const lista = {};
    const meio = await tela(aba, LONGE.gx + 1, LONGE.gy + 1);
    await aba.mouse.move(meio.x, meio.y); await aba.waitForTimeout(100);
    lista['cursor em cima'] = await perceber(aba);
    await clicar(aba, meio); lista['clique esquerdo'] = await perceber(aba);
    await aba.keyboard.press('Escape'); await aba.clock.runFor(80);
    await apertar(aba, '.subaba[data-grupo="comida"]');
    await apertar(aba, '[data-predio="bakery"]');
    const canto = await tela(aba, LONGE.gx, LONGE.gy);
    await aba.mouse.move(canto.x, canto.y); await aba.waitForTimeout(120);
    lista['previa da planta'] = await perceber(aba);
    await aba.keyboard.press('Escape');
    await aba.keyboard.press('r'); await aba.mouse.move(meio.x, meio.y); await aba.waitForTimeout(120);
    lista['previa da rua'] = await perceber(aba);
    await aba.keyboard.press('Escape');
    const vila = await aba.evaluate(() => { const j = window.__sertao; const e = j.estado(); const u = e.unidades.ordem.map((id) => e.unidades.porId[id]).find((q) => q.lado === j.lado && q.tipo === 'militia' && q.gx < 50); return { gx: u.gx, gy: u.gy }; });
    await camera(aba, vila.gx + 11, vila.gy);
    await clicar(aba, await tela(aba, vila.gx, vila.gy));
    await clicar(aba, await tela(aba, LONGE.gx + 1, LONGE.gy + 1), 'right');
    lista['marchar para la'] = await perceber(aba);
    // antes de alguem chegar perto: um passo de regra e nada mais
    await andar(aba, 1);
    lista['um passo depois'] = await perceber(aba);
    lista.ordens = await comandos(aba);
    return lista;
  };
  // o controle: a mesma cena aberta duas vezes diz quanto a placa varia sozinha
  const gemeas = [await abrirCena({ casa: false, espia: false }), await abrirCena({ casa: false, espia: false })];
  const controle = await diferencas(await perceber(gemeas[0].aba), await perceber(gemeas[1].aba));
  afirmar(controle.partes.length === 0, `controle: a mesma cena aberta duas vezes e igual (maior diferenca ${controle.pixels.maior}/255)`);
  for (const g of gemeas) await g.aba.close();
  for (const [nome, extra] of [['partida nova', {}], ['depois de carregar', { recarregar: true }], ['do outro lado', { lado: 1 }], ['do outro lado, depois de carregar', { lado: 1, recarregar: true }]]) {
    const sem = await abrirCena({ casa: false, espia: false, ...extra }); const com = await abrirCena({ casa: true, espia: false, ...extra });
    afirmar(com.lado === (extra.lado ?? 0) && !com.vejo && com.hash !== sem.hash, `${nome}: a casa existe na regra e o lado nao a ve`);
    const [a, b] = [await passar(sem.aba), await passar(com.aba)];
    for (const gesto of Object.keys(a)) {
      // a ordem que sai pode desviar para a porta: e da regra, e a tela nao mostra. As outras partes tem de bater
      if (gesto === 'ordens') { sigilo.push({ caso: nome, gesto, iguais: JSON.stringify(a.ordens) === JSON.stringify(b.ordens) }); continue; }
      // dado o passo, a tropa segue a navegacao da regra, e o pe dela pode apontar para outro lado: o corpo, a sombra e a poeira do
      // passo mudam em cima dela, e em nenhum outro lugar da janela
      const andou = gesto === 'um passo depois';
      const { partes, pixels } = await diferencas(a[gesto], b[gesto], andou ? await soldadosNaTela(sem.aba) : []);
      sigilo.push({ caso: nome, gesto, diferencas: partes, pixels });
      const denuncia = andou ? partes.filter((p) => p !== 'placa') : partes;
      afirmar(denuncia.length === 0, `${nome}, ${gesto}: nada denuncia a casa (${partes.join() || 'igual'}; ${pixels.fora} pixels fora da tropa, ${pixels.dentro} nela)`);
    }
    await sem.aba.close(); await com.aba.close();
  }
  const semVista = await abrirCena({ casa: false, espia: true }); const comVista = await abrirCena({ casa: true, espia: true });
  afirmar(comVista.vejo, 'com um olho nosso ao lado, a casa e vista');
  const [a, b] = [await passar(semVista.aba), await passar(comVista.aba)];
  for (const [gesto, parte] of [['cursor em cima', 'placa'], ['cursor em cima', 'minimapa'], ['previa da planta', 'previa'], ['marchar para la', 'recibo']]) {
    const { partes: d, pixels } = await diferencas(a[gesto], b[gesto]);
    sigilo.push({ caso: 'casa a vista', gesto, diferencas: d, pixels });
    afirmar(d.includes(parte), `a vista, ${gesto}: a mesma casa muda ${parte} (${d.join() || 'nada'})`);
  }
  await fotografar(comVista.aba, 'casa-a-vista');
  await semVista.aba.close(); await comVista.aba.close();

  // ================================================================ 2. dois aliados e um inimigo
  for (const separada of [false, true]) {
    const nome = separada ? 'separada' : 'junta';
    const aba = await jogo.abrir('?recorte&pausado&semente=1');
    await sossegar(aba);
    const cena = await aba.evaluate((sep) => {
      const j = window.__sertao; const s = j.estado(); const porId = { ...s.unidades.porId };
      const deles = s.unidades.ordem.filter((id) => porId[id].lado === 1); const cabras = s.unidades.ordem.filter((id) => porId[id].lado === 0 && porId[id].tipo === 'militia');
      // o aliado (lado 1) entre nos e o inimigo (lado 2); o Vaqueiro sai, porque enxerga o dobro
      const lugares = [[54, 39, 1], [55, 39, 1], [61, 39, 2], [61, 40, 2], [62, 39, 2]];
      deles.forEach((id, i) => { const [gx, gy, lado] = lugares[i]; porId[id] = { ...porId[id], gx, gy, lado, direcao: lado === 1 ? 2 : 6 }; });
      const fora = s.unidades.ordem.filter((id) => porId[id].tipo === 'knight'); for (const id of fora) delete porId[id];
      const padre = cabras[5]; porId[padre] = { ...porId[padre], tipo: 'priest' };
      const molde = s.predios.ordem.map((id) => s.predios.porId[id]).find((p) => p.tipo === 'bakery');
      const casa = { ...molde, id: 'aliada', lado: 1, gx: 50, gy: 41, ocupante: null };
      const novo = { ...s, unidades: { porId, ordem: s.unidades.ordem.filter((id) => !fora.includes(id)) }, predios: { porId: { ...s.predios.porId, aliada: casa }, ordem: [...s.predios.ordem, 'aliada'] }, times: { 0: 0, 1: 0, 2: 1 }, descoberto: { ...s.descoberto, 2: s.descoberto['1'] } };
      if (sep) novo.nevoaSeparada = true; delete novo.grupos;
      j.substituir(novo); j.laco.avancar(1);
      return { aliado: deles[0], inimigo: deles[2], padre };
    }, separada);
    await camera(aba, 48, 40);
    const vista = () => aba.evaluate((c) => { const u = window.__sertao.autorizadas(); return { aliado: u.unidades.includes(c.aliado), inimigo: u.unidades.includes(c.inimigo), casa: u.predios.includes('aliada') }; }, cena);
    const deLonge = await vista();
    afirmar(separada ? !deLonge.aliado && !deLonge.inimigo : deLonge.aliado && deLonge.inimigo && deLonge.casa, `vista ${nome}: ${separada ? 'nem o aliado nem o inimigo aparecem de longe' : 'o olho do aliado mostra o inimigo'} (${JSON.stringify(deLonge)})`);
    await fotografar(aba, `vista-${nome}-de-longe`);
    const lugar = (id) => aba.evaluate((i) => { const u = window.__sertao.estado().unidades.porId[i]; return u === undefined ? null : { gx: u.gx, gy: u.gy }; }, id);
    const naTela = async (id) => { const u = await lugar(id); const p = await tela(aba, u.gx, u.gy); return { x: p.x, y: p.y - 12 }; };
    const escolher = async () => { const [p, q] = [await tela(aba, 32, 37), await tela(aba, 40, 40)]; await aba.mouse.move(p.x, p.y); await aba.mouse.down(); await aba.mouse.move(q.x, q.y, { steps: 8 }); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(80); };
    await camera(aba, 44, 40);
    await escolher();
    const naMao = await aba.evaluate(() => window.__cangaco.selecaoMilitar.length);
    afirmar(naMao === 12, `vista ${nome}: a tropa inteira na mao (${naMao})`);
    const mandar = async (alvo) => { const antes = (await comandos(aba)).length; await clicar(aba, alvo, 'right'); const recusas = await andar(aba, 1); return { ordens: (await comandos(aba)).slice(antes), recusas }; };
    const cliques = {};
    if (separada) {
      // quem nao ve so pode marchar ate la; a tropa chega perto e passa a ver
      cliques['no lugar do inimigo que nao vejo'] = await mandar(await tela(aba, 61, 39));
      afirmar(cliques['no lugar do inimigo que nao vejo'].ordens.every((c) => c.type === 'MoveUnits'), `vista ${nome}: sem ver o inimigo, o clique so marcha`);
      let passos = 0;
      while (!(await vista()).inimigo && passos < 200) { await andar(aba, 5); passos += 5; }
      afirmar((await vista()).inimigo, `vista ${nome}: ao chegar perto o inimigo aparece (${passos} passos)`);
    }
    cliques['no aliado'] = await mandar(await naTela(cena.aliado));
    afirmar(cliques['no aliado'].ordens.length > 0 && cliques['no aliado'].ordens.every((c) => c.type === 'MoveUnits') && cliques['no aliado'].recusas.length === 0, `vista ${nome}: clicar no aliado marcha (${cliques['no aliado'].ordens.map((c) => c.type).join()})`);
    cliques['na casa do aliado'] = await mandar(await tela(aba, 51, 42));
    afirmar(cliques['na casa do aliado'].ordens.every((c) => c.type === 'MoveUnits') && cliques['na casa do aliado'].recusas.length === 0, `vista ${nome}: clicar na casa do aliado marcha (${cliques['na casa do aliado'].ordens.map((c) => c.type).join()})`);
    cliques['no inimigo'] = await mandar(await naTela(cena.inimigo));
    afirmar(cliques['no inimigo'].ordens.some((c) => c.type === 'AttackUnit') && cliques['no inimigo'].recusas.length === 0, `vista ${nome}: clicar no inimigo ataca (${cliques['no inimigo'].ordens.map((c) => c.type).join()}; recusas ${cliques['no inimigo'].recusas.length})`);
    // a conversao: mira armada pelo botao, clique no aliado e depois no inimigo
    await camera(aba, 50, 40);
    await clicar(aba, await naTela(cena.padre));
    for (const [quem, id, previsto] of [['aliado', cena.aliado, 0], ['inimigo', cena.inimigo, 1]]) {
      if ((await lugar(id)) === null) { falhas.push(`vista ${nome}: ${quem} sumiu antes da conversao`); continue; }
      if (await aba.evaluate((p) => !window.__cangaco.selecaoMilitar.includes(p), cena.padre)) await clicar(aba, await naTela(cena.padre));
      await apertar(aba, '#barra-da-tropa [data-espelha="converter"]');
      const antes = (await comandos(aba)).length;
      await clicar(aba, await naTela(id));
      const recusas = await andar(aba, 1);
      const saiu = (await comandos(aba)).slice(antes).filter((c) => c.type === 'ConvertUnit');
      cliques[`converter o ${quem}`] = { ordens: saiu, recusas };
      afirmar(saiu.length === previsto && recusas.length === 0, `vista ${nome}: converter o ${quem} manda ${previsto} ordem (${saiu.length}; recusas ${recusas.length})`);
    }
    await fotografar(aba, `vista-${nome}-de-perto`);
    partidas.push({ vista: nome, cena, deLonge, dePerto: await vista(), cliques });
    await aba.close();
  }
} finally { await jogo.fechar(); }
falhas.push(...jogo.erros.slice(0, 5));
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' }).trim();
writeFileSync(path.join(pasta, 'aliados.json'), `${JSON.stringify({ commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short', '--', 'src', 'data', 'public') === '', ...maquina, gestosComparados: sigilo.length, partidas: partidas.length, passou: falhas.length === 0, falhas, sigilo, dois_aliados: partidas, fotos }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
