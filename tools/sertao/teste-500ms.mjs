// K-ENTREGA-TESTE-COM-PESSOAS — prepara o teste de reconhecimento de meio segundo da proposta tecnica: fotografa cenas do jogo sem texto, sem
// icone e sem aro no pe, e monta a pasta com a pagina que o operador aplica. O script nao responde nada por ninguem: so prepara.
//   node tools/trava-de-testes.js node tools/sertao/teste-500ms.mjs [--saida docs/propostas/teste-500ms] [--placa rtx]
// Precisa do build (`npm run build:sertao`).
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/teste-500ms'));
const tema = JSON.parse(readFileSync(path.join(RAIZ, 'data/theme-sertao.json'), 'utf8'));
const sim = await abrirSim();
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { completarObra } = await sim.carregar('/src/sim/state.ts');
await sim.fechar();

/** Os cinco predios do recorte e as quatro familias de luta que a proposta chama de prioritarias. */
const PREDIOS = ['storehouse', 'mill', 'bakery', 'sawmill', 'barracks'];
const LUTA = {
  corpo: { nome: 'Faca ou facão, a pé', tipos: ['militia', 'sword_fighter'] }, haste: { nome: 'Aguilhada ou ferrão, a pé', tipos: ['lance_carrier', 'pikeman'] },
  tiro: { nome: 'Bodoque ou bacamarte', tipos: ['bowman', 'crossbowman'] }, montado: { nome: 'A cavalo', tipos: ['scout', 'knight'] },
};
const CARGA = {
  madeira: { nome: 'Madeira', bens: ['tree_trunk', 'timber'] }, pedra: { nome: 'Pedra ou minério', bens: ['stone', 'iron_ore'] },
  comida: { nome: 'Comida', bens: ['loaves', 'fish'] }, arma: { nome: 'Arma', bens: ['longbow', 'lance'] },
};
/** O lado do jogador e o do outro bando. Sem aro nem divisa no pe, sobra o pano. */
const BANDOS = [0, 1];
/** Capim limpo no mapa da partida comum. */
const ALVO = { gx: 50, gy: 52 };
const CLIMAS = ['chuva', 'seca'];
/** Os predios e as classes se reconhecem de longe; o lado e a carga, no zoom de jogo. Fonte: a prova perceptiva da proposta. */
const [MACRO, JOGO] = [22, 44];

const pessoa = (id, tipo, lado, gx, gy, direcao, carga = null) => ({ id, lado, tipo, gx, gy, fsm: 'ocioso', fsmData: carga === null ? {} : { carga }, condicao: 12000, direcao });
const casa = (tipo, gx, gy) => {
  const def = gameData.predios.find((p) => p.id === tipo);
  return completarObra({ id: 'alvo', lado: 0, tipo, gx, gy, estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } });
};

const cenas = [];
for (const clima of CLIMAS) {
  for (const tipo of PREDIOS) for (const giro of [0, 1]) cenas.push({ pergunta: 'predio', certo: tipo, clima, px: MACRO, predios: [casa(tipo, ALVO.gx - 1 + giro, ALVO.gy - 1)], gente: [pessoa('p1', 'serf', 0, ALVO.gx + 4 - giro * 8, ALVO.gy + 3, 4)] });
  for (const [familia, f] of Object.entries(LUTA)) f.tipos.forEach((tipo, i) => cenas.push({ pergunta: 'classe', certo: familia, clima, px: MACRO, predios: [], gente: [0, 1, 2, 3].map((k) => pessoa(`p${k}`, tipo, i, ALVO.gx - 2 + (k % 2) * 2, ALVO.gy + Math.floor(k / 2) * 2, i === 0 ? 4 : 2)) }));
  for (const lado of BANDOS) for (const tipo of ['militia', 'bowman']) cenas.push({ pergunta: 'lado', certo: String(lado), clima, px: JOGO, predios: [], gente: [0, 1, 2].map((k) => pessoa(`p${k}`, tipo, lado, ALVO.gx - 1 + k, ALVO.gy, lado === 0 ? 0 : 4)) });
  for (const [familia, f] of Object.entries(CARGA)) for (const bem of f.bens) cenas.push({ pergunta: 'carga', certo: familia, clima, px: JOGO, predios: [], gente: [pessoa('p0', 'serf', 0, ALVO.gx, ALVO.gy, 3, bem)] });
}

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const itens = [];
try {
  mkdirSync(path.join(pasta, 'cenas'), { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado&semente=1');
  await sossegar(aba);
  const placa = await lerPlaca(aba);
  const nomeDoClima = { chuva: 1, seca: 0 };
  // o aro, a divisa e as placas sao desenhados por cima do chao, em ordens proprias: some so o desenho deles
  await aba.evaluate(async () => {
    const { desenhista } = window.__sertao.palco; const { render } = desenhista;
    desenhista.render = function semSinais(cena, camera) {
      cena.traverse((o) => { if (o.isMesh === true && [3, 4, 20].includes(o.renderOrder)) o.layers.disableAll(); });
      return render.call(desenhista, cena, camera);
    };
  });
  for (const [i, c] of cenas.entries()) {
    const visto = await aba.evaluate(({ cena, verde }) => {
      const j = window.__sertao; const { grupos: _g, descoberto: _d, projeteis: _p, ...s } = j.estado();
      j.substituir({ ...s, estradas: {}, estradasPlanejadas: {}, camposPlanejados: {}, recursos: {}, predios: { porId: Object.fromEntries(cena.predios.map((p) => [p.id, p])), ordem: cena.predios.map((p) => p.id) },
        unidades: { porId: Object.fromEntries(cena.gente.map((p) => [p.id, p])), ordem: cena.gente.map((p) => p.id) } });
      j.palco.mundo.fixarClima(verde);
      const { vivos } = j.palco.mundo.gente;
      for (const p of cena.gente) { const v = vivos.get(p.id); if (v !== undefined) { v.g0 = Math.PI - (p.direcao * Math.PI) / 4; v.g1 = v.g0; } }
      return { gente: cena.gente.map((p) => vivos.get(p.id)?.tipo ?? null), carga: cena.gente.map((p) => vivos.get(p.id)?.carga ?? null) };
    }, { cena: c, verde: nomeDoClima[c.clima] });
    afirmar(c.gente.every((p, k) => visto.gente[k] === p.tipo && visto.carga[k] === (p.fsmData.carga ?? null)), `cena ${i + 1} (${c.pergunta} ${c.certo}, ${c.clima}): a gente pedida esta em cena`);
    await olhar(aba, { gx: ALVO.gx + 0.5, gy: ALVO.gy + 0.5, px: c.px });
    await aba.waitForTimeout(250);
    const meio = await aba.evaluate((a) => window.__sertao.palco.telaDaCelula(a), ALVO);
    const [w, h] = [480, 360];
    // o nome do arquivo nao conta a resposta: quem abre a pasta nao le o gabarito
    const arquivo = `cena-${String(i + 1).padStart(2, '0')}.jpg`;
    const f = await fotografar(aba, path.join(pasta, 'cenas', arquivo), { clip: { x: Math.round(meio.x - w / 2), y: Math.round(meio.y - h / 2), width: w, height: h } });
    afirmar(f.clima === c.clima && f.semModelo.length === 0 && Math.abs(f.camera.pxPorCelula - c.px) < 0.01, `${arquivo}: ${f.clima}, ${f.camera.pxPorCelula} px por celula`);
    itens.push({ arquivo, pergunta: c.pergunta, certo: c.certo, clima: c.clima, px: c.px, sha256: f.sha256 });
  }
  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  const nomesDe = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.nome]));
  const perguntas = {
    predio: { texto: 'Que casa era?', escolhas: Object.fromEntries(PREDIOS.map((p) => [p, tema.predios[p].nome])), meta: 0.9 },
    classe: { texto: 'Que tropa era?', escolhas: nomesDe(LUTA), meta: 0.9 },
    lado: { texto: 'De que bando era?', escolhas: { 0: 'Vermelho', 1: 'Azul' }, meta: 0.95 },
    carga: { texto: 'O que a pessoa levava?', escolhas: nomesDe(CARGA), meta: 0.85 },
  };
  // a pagina abre direto do disco: o dado vai como script, porque `fetch` de arquivo local e barrado
  writeFileSync(path.join(pasta, 'itens.js'), `window.TESTE = ${JSON.stringify({ ...doCommit(), placa, perguntas, itens }, null, 1)};\n`);
  copyFileSync(path.join(RAIZ, 'tools/sertao/teste-500ms.html'), path.join(pasta, 'index.html'));
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); }
