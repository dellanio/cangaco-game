// K-ARTE-PAISAGEM-DAS-DEZ-FASES (aceites 3, 4, 7 e 8) — cada fase na abertura e no lugar da decisao, no build: o que se ve, quanto custa,
// o portao de Joao Pessoa nos dois estados e as sacas de Cabedelo em tres horas do prazo.
//   node tools/sertao/paisagens.mjs [--saida docs/propostas/evidencias/paisagens] [--placa rtx] [--fases fase-09-joao-pessoa,...]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';
import { ateOPassoNaPagina } from './espera.mjs';
import { caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/paisagens'));
const { falhas, afirmar } = caderno();
/** Onde a decisao da fase acontece (`docs/planos/2026-12-22-K-decisoes-por-fase.md`), e o que se tem de reconhecer ali. */
const LUGARES = {
  'fase-01-pianco': [{ nome: 'acampamento', gx: 80, gy: 56, sinal: 'caatinga aberta em volta do acampamento' }],
  'fase-02-patos': [{ nome: 'vau', gx: 40, gy: 67, sinal: 'leito de areia, pocos e carnauba; o vau com o caminho pisado' }, { nome: 'segundo-vau', gx: 98, gy: 65, sinal: 'o outro vau, mais perto do entreposto' }],
  'fase-03-soledade': [{ nome: 'atalho', gx: 96, gy: 40, sinal: 'a boca do atalho entre as serras' }, { nome: 'postos', gx: 62, gy: 60, sinal: 'os postos no vale, com a torre' }],
  'fase-04-boqueirao': [{ nome: 'acude', gx: 62, gy: 62, sinal: 'o espelho d agua cheio, a margem molhada e a vila encostada nele' }],
  'fase-05-campina-grande': [{ nome: 'feira', gx: 64, gy: 63, sinal: 'a feira de chao e os caminhos que chegam' }],
  'fase-06-areia': [{ nome: 'fundicao', gx: 110, gy: 60, sinal: 'o verde fechado, bananeira e embauba, a fundicao' }],
  'fase-07-itabaiana': [{ nome: 'corredor', gx: 104, gy: 60, sinal: 'a estrada da fuga entre as duas serras' }],
  'fase-08-santa-rita': [{ nome: 'canavial', gx: 62, gy: 122, sinal: 'o canavial cortado, em leira, com a palha no chao e a bananeira na beira' }],
  'fase-09-joao-pessoa': [{ nome: 'casa-grande', gx: 85, gy: 62, sinal: 'a casa grande com o cordao, no meio do casario' }, { nome: 'cidade', gx: 76, gy: 84, px: 22, sinal: 'os quarteiroes e a muralha' }],
  'fase-10-cabedelo': [{ nome: 'forte', gx: 104, gy: 52, sinal: 'o forte murado entre o mar e a barra' }],
};
const pedidas = opcao('--fases', Object.keys(LUGARES).join(',')).split(',');

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const linhas = []; let placa = null;
/** Tira a nevoa so do desenho: a partida nao muda. */
const abrirNevoa = (aba) => aba.evaluate(() => {
  const { palco } = window.__sertao; const antes = palco.atualizar;
  palco.atualizar = (s) => { const { descoberto: _nevoa, ...aberto } = s; antes(aberto); };
  palco.reiniciar(); palco.atualizar(window.__sertao.estado());
});
const ateOTick = async (aba, alvo) => {
  await aba.evaluate(ateOPassoNaPagina, alvo);
  // a folha do portao gira por quadro: espera-se ela parar, e nao um tempo de relogio, que numa maquina lenta acaba no meio do giro
  await aba.evaluate(async () => {
    const quadro = () => new Promise((r) => { window.requestAnimationFrame(r); });
    const folha = () => window.__sertao.palco.mundo.cenario.portao;
    await quadro();
    for (let i = 0, antes = NaN; i < 240 && folha() !== antes; i += 1) { antes = folha(); await quadro(); }
  });
};
const medir = (aba) => aba.evaluate(() => {
  const { palco, hash } = window.__sertao; const c = palco.mundo.cenario;
  return { chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos, pecas: c.pecas, desenhadas: c.desenhadas, portao: c.portao, sacas: c.sacas, hash: hash() };
});
try {
  mkdirSync(pasta, { recursive: true });
  for (const fase of pedidas) {
    const errosAntes = jogo.erros.length;
    const aba = await jogo.abrir(`?campanha=${fase}&pausado`);
    placa ??= await lerPlaca(aba);
    await sossegar(aba);
    await aba.evaluate(() => { window.__sertao.laco.avancar(3); });
    const fotos = [];
    const tirar = async (nome, resto) => {
      const foto = await fotografar(aba, path.join(pasta, `${fase}-${nome}.jpg`), resto);
      const custo = await medir(aba);
      afirmar(custo.chamadas <= 150 && custo.triangulos <= 1_200_000, `${fase}, ${nome}: ${custo.chamadas} chamadas, ${custo.triangulos} triangulos`);
      fotos.push({ ...foto, custo });
      return custo;
    };
    const limpo = await medir(aba);
    await tirar('abertura', { nevoa: true });
    await abrirNevoa(aba);
    afirmar((await medir(aba)).hash === limpo.hash, `${fase}: a paisagem aberta nao mexe na partida`);
    for (const l of LUGARES[fase]) {
      await olhar(aba, { gx: l.gx, gy: l.gy, px: l.px ?? 44 });
      await tirar(l.nome, { nevoa: false, sinal: l.sinal });
    }
    if (fase === 'fase-09-joao-pessoa') {
      await olhar(aba, { gx: 58, gy: 64, px: 80 });
      const fechado = await tirar('portao-fechado', { nevoa: false });
      await ateOTick(aba, 520);
      const aberto = await tirar('portao-aberto', { nevoa: false });
      await ateOTick(aba, 1120);
      const defeso = await tirar('portao-fechado-de-novo', { nevoa: false });
      afirmar(fechado.portao === 0 && aberto.portao === 1 && defeso.portao === 0, `${fase}: portao ${fechado.portao}, ${aberto.portao}, ${defeso.portao}`);
    }
    if (fase === 'fase-10-cabedelo') {
      await olhar(aba, { gx: 103, gy: 85, px: 80 });
      const sacas = [];
      for (const [nome, tick] of [['embarque-comeco', 10], ['embarque-metade', 2700], ['embarque-fim', 5200]]) { await ateOTick(aba, tick); sacas.push((await tirar(nome, { nevoa: false })).sacas); }
      afirmar(sacas[0] > sacas[1] && sacas[1] > sacas[2] && sacas[2] > 0, `${fase}: sacas ${sacas.join(', ')}`);
    }
    const erros = jogo.erros.slice(errosAntes);
    afirmar(erros.length === 0, `${fase}: ${erros.length} erros no console ${erros[0] ?? ''}`);
    linhas.push({ fase, fotos, erros });
    await aba.close();
  }
} finally { await jogo.fechar(); }
writeFileSync(path.join(pasta, 'paisagens.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, fases: linhas, falhas }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
