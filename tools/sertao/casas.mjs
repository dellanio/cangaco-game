// K-ARTE-TRINTA-PREDIOS, K-OBRA-ESTADOS-DO-PREDIO e K-TRANSPORTE-CADEIAS-FILMADAS (as 28 mercadorias) — as pranchas do B5, no jogo:
//   trinta       as 30 casas prontas, em contorno preto e na luz do jogo, na chuva e na seca, em tres zooms;
//   estados      as 30 em cada um dos sete estados; a ruina vem da regra (a ordem de demolir), e nao de um estado montado;
//   mercadorias  cada mercadoria na mao, na pilha e no icone, e o painel do armazem com as 28.
//   chao         K-TELA-CHAO-NA-PLACA: a feira e o acude na mesma camera, com a conta antiga do retalho reposta na pagina e com a de agora.
//   node tools/trava-de-testes.js node tools/sertao/casas.mjs [--so trinta|estados|mercadorias|chao] [--saida docs/propostas/evidencias/casas] [--placa rtx]
// Precisa do build (`npm run build:sertao`).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, andar, caderno, contorno, doCommit, fotografar, nomear, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/casas'));
const so = opcao('--so', null);
const ler = (...nome) => JSON.parse(readFileSync(path.join(RAIZ, ...nome), 'utf8'));
const tema = ler('data', 'theme-sertao.json');
const manifesto = ler('public', 'sertao-novo', 'manifesto.json');

const sim = await abrirSim();
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { completarObra } = await sim.carregar('/src/sim/state.ts');
const { alvoDeNivelamento, custoDoPredio } = await sim.carregar('/src/sim/obra.ts');
await sim.fechar();

/** O canto de um retangulo de capim sem agua, serra nem recurso no mapa da partida comum: 44 x 40 celulas. */
const CANTO = { gx: 31, gy: 39 };
const [COLUNAS, PASSO] = [6, 6];
/** Onde comeca cada fileira, e quantas celulas as cinco ocupam: o quartel, na terceira, e uma celula mais fundo. */
const FILEIRAS = [0, 5, 10, 16, 21]; const ALTURA = 25;
const TIPOS = gameData.predios.map((p) => p.id);
const def = (tipo) => gameData.predios.find((p) => p.id === tipo);
const lugar = (i) => ({ gx: CANTO.gx + (i % COLUNAS) * PASSO, gy: CANTO.gy + FILEIRAS[Math.floor(i / COLUNAS)] });

const obra = (tipo, i, { nivelado = 0, hp = 0, entregue = false } = {}) => ({
  id: `c${i}`, lado: 0, tipo, ...lugar(i), estado: 'obra', hp,
  obra: { faltam: entregue ? { timber: 0, stone: 0 } : { ...custoDoPredio(def(tipo)) }, nivelamento: Math.round(nivelado * alvoDeNivelamento(tipo)) },
});
const pronta = (tipo, i, vida = 1) => ({ ...completarObra({ ...obra(tipo, i), hp: def(tipo).hp }), hp: Math.max(1, Math.round(def(tipo).hp * vida)) });
const ESTADOS = [
  ['planta', (t, i) => obra(t, i)], ['nivelando', (t, i) => obra(t, i, { nivelado: 0.6 })],
  ['obra', (t, i) => obra(t, i, { nivelado: 1, hp: Math.round(def(t).hp * 0.5), entregue: true })],
  ['pronto', (t, i) => pronta(t, i)], ['avariado', (t, i) => pronta(t, i, 0.62)], ['em-chamas', (t, i) => pronta(t, i, 0.2)],
];

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const fotos = [];
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado&semente=1');
  await sossegar(aba);
  const placa = await lerPlaca(aba);

  /** So estas casas e esta gente em cena, sem rua, sem roca e sem nevoa. */
  const montar = (predios, unidades = [], pagina = aba) => pagina.evaluate(({ casas, gente }) => {
    const j = window.__sertao; const { grupos: _g, descoberto: _d, projeteis: _p, ...s } = j.estado();
    j.substituir({
      ...s, estradas: {}, estradasPlanejadas: {}, camposPlanejados: {}, recursos: {},
      predios: { porId: Object.fromEntries(casas.map((p) => [p.id, p])), ordem: casas.map((p) => p.id) },
      unidades: { porId: Object.fromEntries(gente.map((u) => [u.id, u])), ordem: gente.map((u) => u.id) },
    });
  }, { casas: predios, gente: unidades });
  const naTela = () => aba.evaluate(() => {
    const { predios } = window.__sertao.palco.mundo;
    return { casas: Object.fromEntries([...predios.naTela.values()].map((v) => [v.id, v.estado])), ruinas: predios.ruinas.map((r) => r.tipo), nivel: predios.nivel };
  });
  // a prancha e catalogo: o clima dela e fixado so no desenho, e o mostrador e o balcao contariam o da partida
  await aba.evaluate(() => { for (const id of ['barra-rapida', 'relogio-do-sol', 'dica']) { const no = document.getElementById(id); if (no !== null) no.style.visibility = 'hidden'; } });
  /** O retangulo da prancha na pagina, e o ponto do nome de cada casa: o meio da beira sul do lote. */
  async function enquadrar(px, larguraEmCelulas, alturaEmCelulas) {
    const janela = px > 60 ? { width: Math.ceil(larguraEmCelulas * px + 340), height: Math.ceil(alturaEmCelulas * px * 0.79 + 260) } : { width: 1920, height: 1080 };
    await aba.setViewportSize(janela);
    const meio = { gx: CANTO.gx + larguraEmCelulas / 2 - 1, gy: CANTO.gy + alturaEmCelulas / 2 - 1.5, px };
    await olhar(aba, { gx: 5, gy: 5, px });
    await olhar(aba, meio);
    await aba.waitForTimeout(500);
    return aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  }
  const pontos = (celulas) => aba.evaluate((l) => l.map((c) => window.__sertao.palco.telaDaCelula(c)), celulas);
  const recorteDe = (mapa, ps, px, sobra = {}) => {
    const { cima = 3.0, baixo = 0.5, lado = 1.2 } = sobra;
    const x0 = Math.max(mapa.x, Math.min(...ps.map((p) => p.x)) - lado * px); const y0 = Math.max(mapa.y, Math.min(...ps.map((p) => p.y)) - cima * px);
    const x1 = Math.min(mapa.x + mapa.w, Math.max(...ps.map((p) => p.x)) + lado * px); const y1 = Math.min(mapa.y + mapa.h, Math.max(...ps.map((p) => p.y)) + baixo * px + 26);
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  };

  async function fotografarAsTrinta(nome, px, extras) {
    const mapa = await enquadrar(px, COLUNAS * PASSO, ALTURA);
    const cantos = await pontos(TIPOS.flatMap((t, i) => { const [w, h] = def(t).tamanho; const l = lugar(i); return [{ gx: l.gx, gy: l.gy }, { gx: l.gx + w - 1, gy: l.gy + h - 1 }]; }));
    const nomes = TIPOS.map((t, i) => { const [a, b] = [cantos[i * 2], cantos[i * 2 + 1]]; return { texto: `${i + 1}. ${tema.predios[t].nome}`, x: (a.x + b.x) / 2, y: b.y + px * 0.5 }; });
    await nomear(aba, nomes);
    const clip = recorteDe(mapa, cantos, px);
    const onde = Object.fromEntries(TIPOS.map((t, i) => [t, [Math.round(nomes[i].x - clip.x), Math.round(nomes[i].y - clip.y)]]));
    const f = await fotografar(aba, path.join(pasta, `${nome}.jpg`), { clip, onde, nivelDeDetalhe: (await naTela()).nivel, ...extras });
    await nomear(aba);
    fotos.push(f);
    const errados = await aba.evaluate(() => window.__sertao.palco.chaoErradoNaPlaca());
    if (errados.some((n) => n !== 0)) afirmar(false, `${nome}: o chao da placa difere do nosso em ${errados.join(' e ')} pontos`);
    afirmar(f.semModelo.length === 0 && Math.abs(f.camera.pxPorCelula - px) < 0.01, `${nome}: ${f.camera.pxPorCelula} px, nivel ${f.nivelDeDetalhe}, sem modelo ${f.semModelo.length}`);
    return f;
  }

  if (so === null || so === 'trinta') {
    await montar(TIPOS.map((t, i) => pronta(t, i)));
    const { casas } = await naTela();
    afirmar(Object.keys(casas).length === 30 && Object.values(casas).every((e) => e === 'pronto'), `${Object.keys(casas).length} casas prontas na prancha`);
    for (const px of [80, 44, 22]) {
      await contorno(aba, true);
      await fotografarAsTrinta(`trinta-contorno-${px}px`, px, { desenho: 'contorno' });
      await contorno(aba, false);
      for (const [clima, peso] of [['chuva', 1], ['seca', 0]]) {
        await aba.evaluate((p) => { window.__sertao.palco.mundo.fixarClima(p); }, peso);
        const f = await fotografarAsTrinta(`trinta-${clima}-${px}px`, px, { desenho: 'luz do jogo' });
        afirmar(f.clima === clima, `trinta-${clima}-${px}px: o jogo diz ${f.clima}`);
      }
    }
  }

  if (so === null || so === 'estados') {
    await aba.evaluate(() => { window.__sertao.palco.mundo.fixarClima(0); });
    for (const [estado, fazer] of ESTADOS) {
      await montar(TIPOS.map((t, i) => fazer(t, i)));
      await enquadrar(44, COLUNAS * PASSO, ALTURA);
      // o fogo precisa de tempo para a fumaca subir
      await andar(aba, estado === 'em-chamas' ? 30 : 2);
      const { casas } = await naTela();
      const outros = Object.values(casas).filter((e) => e !== estado).length;
      afirmar(Object.keys(casas).length === 30 && outros === 0, `${estado}: ${Object.keys(casas).length} casas, ${outros} em outro estado`);
      await fotografarAsTrinta(`estado-${estado}-44px`, 44, { estado });
    }
    // a ruina: as trinta de pe, e a ordem de demolir de verdade
    await montar(TIPOS.map((t, i) => pronta(t, i)));
    await enquadrar(44, COLUNAS * PASSO, ALTURA);
    await andar(aba, 1);
    await aba.evaluate((n) => { for (let i = 0; i < n; i += 1) window.__sertao.enviar({ type: 'DemolishBuilding', predio: `c${i}` }); }, TIPOS.length);
    await andar(aba, 14);
    const depois = await naTela();
    afirmar(Object.keys(depois.casas).length === 0 && [...depois.ruinas].sort().join() === [...TIPOS].sort().join(), `ruina: ${depois.ruinas.length} entulhos, ${Object.keys(depois.casas).length} casas de pe`);
    await fotografarAsTrinta('estado-ruina-44px', 44, { estado: 'ruina' });
  }

  if (so === null || so === 'mercadorias') {
    await aba.evaluate(() => { window.__sertao.palco.mundo.fixarClima(0); });
    const MERCADORIAS = gameData.economia.mercadorias;
    afirmar(MERCADORIAS.length === 28, `${MERCADORIAS.length} mercadorias no dado`);
    const icone = (m) => { const r = manifesto.recursos.find((x) => x.grupo === 'icones-mercadorias' && x.nome === m); if (r === undefined) throw new Error(`casas: sem icone de ${m}`); return `/sertao-novo/${r.arquivo}`; };
    // cada armazem mostra as quatro maiores, na ordem da conta: quatro mercadorias por casa, quem as leva logo abaixo de cada pilha
    const [POR_FILA, LARGO, FUNDO, NA_CASA] = [3, 6, 8, 4];
    const canto = (k) => ({ gx: CANTO.gx + (k % POR_FILA) * LARGO, gy: CANTO.gy + Math.floor(k / POR_FILA) * FUNDO });
    const armazens = Array.from({ length: Math.ceil(MERCADORIAS.length / NA_CASA) }, (_, k) => {
      const p = { ...pronta('storehouse', 0), id: `a${k}`, ...canto(k) };
      return { ...p, estoque: { ...p.estoque, saida: Object.fromEntries(MERCADORIAS.slice(k * NA_CASA, (k + 1) * NA_CASA).map((m, j) => [m, 9 - j])) } };
    });
    const quem = MERCADORIAS.map((m, i) => { const c = canto(Math.floor(i / NA_CASA)); return { id: `m${i}`, lado: 0, tipo: 'serf', gx: c.gx + (i % NA_CASA), gy: c.gy + 4, fsm: 'ocioso', fsmData: { carga: m }, condicao: 12000 }; });
    await montar(armazens, quem);
    // o carregador guarda o rumo de nascenca: aqui todos ficam de lado, com a carga a vista
    await aba.evaluate((n) => { const { vivos } = window.__sertao.palco.mundo.gente; for (let i = 0; i < n; i += 1) { const c = vivos.get(`m${i}`); c.g0 = Math.PI / 4; c.g1 = c.g0; } }, MERCADORIAS.length);
    for (const px of [80, 44]) {
      const mapa = await enquadrar(px, POR_FILA * LARGO, 3 * FUNDO);
      const pes = await pontos(quem);
      await nomear(aba, quem.map((u, i) => ({ texto: px > 60 ? tema.mercadorias[u.fsmData.carga] : String(i + 1), imagem: icone(u.fsmData.carga), x: pes[i].x, y: pes[i].y + px * 0.3, largo: px - 4 })));
      const lido = await aba.evaluate(() => {
        const { mundo } = window.__sertao.palco;
        return { cargas: [...mundo.gente.vivos.values()].map((c) => c.carga), semModelo: [...mundo.gente.semModelo] };
      });
      afirmar(new Set(lido.cargas).size === 28 && lido.semModelo.length === 0, `mercadorias ${px}px: ${new Set(lido.cargas).size} cargas diferentes na mao, sem modelo: ${lido.semModelo.join() || 'nenhuma'}`);
      const clip = recorteDe(mapa, pes, px, { cima: 4.2, baixo: 1.2 });
      const onde = Object.fromEntries(quem.map((u, i) => [u.fsmData.carga, [Math.round(pes[i].x - clip.x), Math.round(pes[i].y - clip.y)]]));
      fotos.push(await fotografar(aba, path.join(pasta, `mercadorias-${px}px.jpg`), { clip, onde }));
      await nomear(aba);
    }
    // o painel: um armazem com as 28, aberto com o dedo
    const cheio = { ...pronta('storehouse', 0), id: 'cheio', ...CANTO };
    await montar([{ ...cheio, estoque: { ...cheio.estoque, saida: Object.fromEntries(MERCADORIAS.map((m, i) => [m, i + 1])) } }]);
    await aba.setViewportSize({ width: 1920, height: 1080 });
    await olhar(aba, { ...CANTO, px: 80 });
    const [alvo] = await pontos([{ gx: CANTO.gx + 1, gy: CANTO.gy + 1 }]);
    await aba.mouse.move(alvo.x, alvo.y); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up();
    await aba.waitForSelector('#painel-predio[data-predio-aberto="cheio"]', { timeout: 5000 });
    await aba.waitForTimeout(300);
    const painel = await aba.evaluate(() => {
      const e = document.querySelector('#painel-predio'); const r = e.getBoundingClientRect();
      return { linhas: [...e.querySelectorAll('[data-mercadoria]')].map((x) => { const c = x.getBoundingClientRect(); const i = x.querySelector('img'); return { m: x.dataset.mercadoria, icone: i !== null && i.complete && i.naturalWidth > 0, dentro: c.top >= r.top - 1 && c.bottom <= Math.min(r.bottom, window.innerHeight) + 1 }; }), recebe: [...e.querySelectorAll('[data-aceite]')].map((x) => { const n = x.querySelector('.nome'); const i = x.querySelector('img'); return { m: x.dataset.aceite, icone: i !== null && i.complete && i.naturalWidth > 0, inteiro: n.scrollWidth <= n.clientWidth + 1 && x.scrollWidth <= x.clientWidth + 1 }; }), clip: { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, window.innerHeight - r.y) } };
    });
    afirmar(MERCADORIAS.every((m) => painel.linhas.some((l) => l.m === m)), `painel do armazem: ${new Set(painel.linhas.map((l) => l.m)).size} mercadorias`);
    const ruins = [...painel.linhas.filter((l) => !l.icone), ...painel.recebe.filter((l) => !l.icone || !l.inteiro)];
    afirmar(painel.recebe.length === 28 && ruins.length === 0, `painel do armazem: ${ruins.length} mercadorias sem icone ou com o nome cortado${ruins.length > 0 ? ` (${ruins.map((l) => l.m).join()})` : ''}`);
    afirmar(painel.linhas.every((l) => l.dentro), `painel do armazem: ${painel.linhas.filter((l) => !l.dentro).length} linhas cortadas`);
    fotos.push(await fotografar(aba, path.join(pasta, 'mercadorias-painel.jpg'), { clip: painel.clip, onde: 'painel do armazem' }));
  }

  if (so === null || so === 'chao') {
    // o Three conta o retalho de quatro em quatro numeros, e as alturas tem dois por ponto: dividir por dois refaz a conta de antes
    for (const [nome, antiga] of [['chao-antes', true], ['chao-depois', false]]) {
      const outra = await jogo.abrir('?recorte&pausado&semente=1');
      await sossegar(outra);
      await outra.evaluate((velha) => {
        const { mundo } = window.__sertao.palco; mundo.fixarClima(0);
        const alturas = mundo.chaoPintado()[1]; const certo = alturas.addUpdateRange.bind(alturas);
        if (velha) alturas.addUpdateRange = (de, n) => { certo(de / 2, n / 2); };
        for (const id of ['barra-rapida', 'relogio-do-sol', 'dica']) { const no = document.getElementById(id); if (no !== null) no.style.visibility = 'hidden'; }
      }, antiga);
      await montar(['marketplace', 'reservoir'].map((t, i) => pronta(t, i)), [], outra);
      await olhar(outra, { gx: CANTO.gx + 4.5, gy: CANTO.gy + 1, px: 80 });
      await outra.waitForTimeout(500);
      const meio = await outra.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      fotos.push(await fotografar(outra, path.join(pasta, `${nome}.jpg`), { clip: { x: Math.round(meio.x - 480), y: Math.round(meio.y - 210), width: 960, height: 420 }, estado: antiga ? 'conta antiga' : 'conta de agora' }));
      const errados = await outra.evaluate(() => window.__sertao.palco.chaoErradoNaPlaca());
      afirmar(antiga ? errados[1] > 0 : errados.every((n) => n === 0), `${nome}: pontos da placa diferentes dos nossos: ${errados.join(' e ')}`);
      await outra.close();
    }
  }

  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, so === null ? 'casas.json' : `casas-${so}.json`), `${JSON.stringify({
    ...doCommit(), navegador: jogo.versao, placa, casas: TIPOS.length, mercadorias: gameData.economia.mercadorias.length, falhas, erros: jogo.erros,
    grade: Object.fromEntries(TIPOS.map((t, i) => [t, { numero: i + 1, linha: Math.floor(i / COLUNAS) + 1, coluna: (i % COLUNAS) + 1, nome: tema.predios[t].nome }])),
    fotos: fotos.map(({ arquivo, clima, camera, estado, desenho, nivelDeDetalhe, sha256 }) => ({ arquivo, clima, pxPorCelula: camera.pxPorCelula, estado, desenho, nivelDeDetalhe, sha256 })),
  }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); }
