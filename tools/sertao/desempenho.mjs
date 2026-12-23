// K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS — a matriz do §6: quatro cenas, duas placas, o perfil que a pagina escolhe para cada uma,
// build de producao em 1920 x 1080. Tempo e evidencia; o que reprova aqui e cena que nao cumpre o nome, placa errada e numero fora da meta.
//   node tools/sertao/desempenho.mjs [--saida docs/propostas/evidencias/desempenho] [--placas rtx,radeon] [--casos vila-120,combate-300]
//                                    [--segundos 60] [--corridas 5] [--velocidade 1] [--perfil automatico]
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus, release, totalmem } from 'node:os';
import path from 'node:path';
import { BRIGA_MINIMA, CENAS, montarCenas, NA_BRIGA, passosDaCorrida } from './cenas-da-medida.mjs';
import { FASE } from './cenarios-sim.mjs';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { instrumentar, mediana, memoriaDeTextura, quantis } from './medida.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const segundos = Number(opcao('--segundos', '60'));
const corridas = Number(opcao('--corridas', '5'));
const velocidade = Number(opcao('--velocidade', '1'));
const perfilPedido = opcao('--perfil', 'automatico');
const casos = opcao('--casos', Object.keys(CENAS).join(',')).split(',');
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/desempenho'));
const AQUECIMENTO = 6;
const { falhas, afirmar } = caderno();

/** As placas da meta, pelo nome que o WebGL da. Outra placa nao comprova a meta desta. */
const PLACAS = { rtx: { nome: /rtx 3060/i, perfil: 'alto' }, radeon: { nome: /radeon/i, perfil: 'leve' } };
/** §6: o que e obrigatorio. `esforco` se registra e nao reprova. */
const METAS = {
  'rtx/vila-viva-120': { fps: 60 }, 'rtx/vila-120': { fps: 60 }, 'rtx/combate-300': { fps: 60, cpuP95: 12 }, 'rtx/combate-600': { fps: 45, esforco: true }, 'rtx/desenho-1000': { fps: 60 },
  'radeon/vila-viva-120': { fps: 45 }, 'radeon/vila-120': { fps: 45 }, 'radeon/combate-300': { fps: 30 },
};
/** O monitor da 60 quadros por segundo: 59,x ao fim de 60 s e o teto dele, e nao quadro perdido. */
const FOLGA_DO_MONITOR = 0.5;
const TETOS = { chamadas: 150, triangulos: 1_200_000, texturaMiB: 256 };

const passos = passosDaCorrida(segundos, AQUECIMENTO, velocidade);
const cenas = await montarCenas(RAIZ, casos, passos);
const linhas = []; const orcamento = [];

/** Quem existe, quem briga e quem esta na tela: contado no comeco, no meio e no fim da janela, pela mesma funcao na pagina. */
const instalarContagem = (aba, militares) => aba.evaluate(({ briga, tipos }) => {
  const daTropa = new Set(tipos);
  window.__contar = () => {
    const { palco, estado } = window.__sertao; const s = estado();
    const tropa = s.unidades.ordem.filter((id) => daTropa.has(s.unidades.porId[id].tipo));
    return { tick: s.tick, gente: s.unidades.ordem.length, tropa: tropa.length, briga: tropa.filter((id) => briga.includes(s.unidades.porId[id].fsm)).length, naTela: palco.mundo.gente.vivos.size, voando: s.projeteis?.length ?? 0 };
  };
}, { briga: NA_BRIGA, tipos: militares });
const contar = (aba) => aba.evaluate(() => window.__contar());

async function correr(jogo, placa, caso, corrida) {
  const { cena, estado } = cenas[caso];
  const aba = await jogo.abrir(cena.salvo === undefined ? `?campanha=${FASE}&pausado` : '?pausado');
  const gpu = await lerPlaca(aba);
  await aba.keyboard.press('Escape');
  const consulta = await instrumentar(aba);
  await instalarContagem(aba, cenas[caso].militares);
  await aba.evaluate(async ({ estado: s, camera, parada, vezes, perfil }) => {
    const { palco, laco, substituir } = window.__sertao;
    palco.usarPerfil(perfil);
    substituir(s);
    palco.definirZoom(44); palco.centrarEm(camera);
    while (laco.velocidade < vezes) { const antes = laco.velocidade; laco.acelerar(); if (laco.velocidade === antes) throw new Error(`o jogo nao chega a ${vezes}x`); }
    if (!parada) { laco.retomar(); return; }
    // so o desenho: cada pessoa entre dois passos, com o tempo de jogo correndo, sem passo nenhum da simulacao
    laco.alfa = () => (performance.now() % 100) / 100;
    const soma = () => { palco.tempoDeFoto(16); window.requestAnimationFrame(soma); };
    window.requestAnimationFrame(soma);
  }, { estado, camera: cena.camera, parada: cena.parada === true, vezes: velocidade, perfil: perfilPedido });
  await aba.waitForTimeout(AQUECIMENTO * 1000);
  const comeco = await contar(aba);
  const medido = await aba.evaluate(async (seg) => {
    const m = window.__medida; const { palco, estado: ler, laco } = window.__sertao;
    m.passos.length = 0; m.quadros.length = 0; m.gpuMs.length = 0; palco.medidas.cpuMs.length = 0;
    const tick0 = ler().tick; const quadros = []; let meio = null;
    const inicio = performance.now(); let antes = inicio; let chamadas = 0; let triangulos = 0; let fila = 0;
    await new Promise((fim) => {
      const olhar = (t) => {
        quadros.push(t - antes); antes = t;
        chamadas = Math.max(chamadas, palco.medidas.chamadas); triangulos = Math.max(triangulos, palco.medidas.triangulos);
        if (!laco.pausado) fila = Math.max(fila, Math.round(((t - inicio) / 1000) * 10 * laco.velocidade) - (ler().tick - tick0));
        if (meio === null && t - inicio > seg * 500) meio = window.__contar();
        if (t - inicio < seg * 1000) window.requestAnimationFrame(olhar); else fim();
      };
      window.requestAnimationFrame((t) => { antes = t; window.requestAnimationFrame(olhar); });
    });
    const canvas = palco.desenhista.domElement;
    return {
      meio, quadros, passo: [...m.passos], cpu: [...m.quadros], desenho: [...palco.medidas.cpuMs], gpu: [...m.gpuMs], duracao: (performance.now() - inicio) / 1000, passosDados: ler().tick - tick0,
      filaMaior: fila, chamadas, triangulos, perfil: palco.perfil, resolucao: [canvas.width, canvas.height], dpr: window.devicePixelRatio, zoom: palco.vista.pxPorCelula, velocidade: laco.velocidade,
    };
  }, segundos);
  const fim = await contar(aba);
  const textura = await memoriaDeTextura(aba);
  const { meio, quadros, passo, cpu, desenho, gpu: daPlaca, ...resto } = medido;
  const linha = {
    placaPedida: placa, gpu, caso, corrida, fps: Number((quadros.length / medido.duracao).toFixed(1)), quadroMs: quantis(quadros), cpuPorQuadroMs: quantis(cpu), cpuPorPassoMs: quantis(passo),
    desenhoMs: quantis(desenho), gpuMs: daPlaca.length > 0 ? quantis(daPlaca) : consulta, ...resto, duracao: Number(medido.duracao.toFixed(1)),
    passosEsperados: cena.parada === true ? 0 : Math.round(medido.duracao * 10 * velocidade), texturaMiB: textura.MiB, comeco, meio, fim, soDesenho: cena.parada === true, golpesDeVidaNoComeco: cena.folego ?? null,
  };
  const nome = `${placa}/${caso}, corrida ${corrida}`;
  afirmar(PLACAS[placa].nome.test(gpu), `${nome}: placa ${gpu}`);
  if (perfilPedido === 'automatico') afirmar(linha.perfil === PLACAS[placa].perfil, `${nome}: perfil ${linha.perfil}`);
  for (const [quando, c] of [['comeco', comeco], ['meio', meio], ['fim', fim]]) {
    afirmar(c.gente >= cena.gente, `${nome}: ${c.gente} pessoas no ${quando}`);
    if (cena.briga) afirmar(c.briga >= c.tropa * BRIGA_MINIMA, `${nome}: ${c.briga} de ${c.tropa} na briga no ${quando}`);
  }
  if (cena.parada === true) afirmar(linha.passosDados === 0, `${nome}: so o desenho, ${linha.passosDados} passos dados`);
  if (!orcamento.some((o) => o.placa === placa && o.caso === caso)) {
    orcamento.push({ placa, caso, chamadas: linha.chamadas, triangulos: linha.triangulos, texturaMiB: textura.MiB, telaMiB: textura.telaMiB, texturasNaPlaca: textura.naPlaca, texturasContadas: textura.contadas, texturas: textura.texturas });
    afirmar(linha.chamadas <= TETOS.chamadas && linha.triangulos <= TETOS.triangulos && textura.MiB <= TETOS.texturaMiB, `${nome}: ${linha.chamadas} chamadas, ${linha.triangulos} triangulos, ${textura.MiB} MiB de textura`);
    afirmar(textura.contadas >= textura.naPlaca, `${nome}: ${textura.contadas} texturas contadas de ${textura.naPlaca} na placa`);
  }
  await aba.close();
  return linha;
}

for (const placa of opcao('--placas', 'rtx,radeon').split(',')) {
  const jogo = await abrirJogo({ placa });
  try {
    for (const caso of casos) for (let n = 1; n <= corridas; n += 1) {
      const linha = await correr(jogo, placa, caso, n);
      linhas.push(linha);
      console.log(`${placa}/${caso} ${n}: ${linha.fps} FPS, quadro p95 ${linha.quadroMs.p95} ms, CPU p95 ${linha.cpuPorQuadroMs.p95} ms, passo p95 ${linha.cpuPorPassoMs.p95} ms, ${linha.chamadas} chamadas, ${linha.passosDados}/${linha.passosEsperados} passos`);
    }
    afirmar(jogo.erros.length === 0, `${placa}: ${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
  } finally { await jogo.fechar(); }
}

const tabela = {};
for (const l of linhas) (tabela[`${l.placaPedida}/${l.caso}`] ??= []).push(l);
const resumo = Object.fromEntries(Object.entries(tabela).map(([chave, ls]) => {
  const meta = velocidade === 1 ? METAS[chave] : undefined;
  const r = {
    fpsMediana: mediana(ls.map((l) => l.fps)), fpsPior: Math.min(...ls.map((l) => l.fps)), quadroP95Mediana: mediana(ls.map((l) => l.quadroMs.p95)), quadroP99Pior: Math.max(...ls.map((l) => l.quadroMs.p99)),
    cpuP95Mediana: mediana(ls.map((l) => l.cpuPorQuadroMs.p95)), cpuP95Pior: Math.max(...ls.map((l) => l.cpuPorQuadroMs.p95)), passoP95Mediana: mediana(ls.map((l) => l.cpuPorPassoMs.p95)),
    gpuP95Mediana: ls.every((l) => typeof l.gpuMs === 'object') ? mediana(ls.map((l) => l.gpuMs.p95)) : null, filaMaior: Math.max(...ls.map((l) => l.filaMaior)), corridas: ls.length, meta: meta ?? null,
  };
  if (meta !== undefined) {
    r.cumpre = r.fpsMediana >= meta.fps - FOLGA_DO_MONITOR && (meta.cpuP95 === undefined || r.cpuP95Mediana <= meta.cpuP95);
    if (meta.esforco !== true) afirmar(r.cumpre, `${chave}: ${r.fpsMediana} FPS (meta ${meta.fps})${meta.cpuP95 === undefined ? '' : `, CPU p95 ${r.cpuP95Mediana} ms (meta ${meta.cpuP95})`}`);
  }
  return [chave.replace('/', '-'), r];
}));
mkdirSync(pasta, { recursive: true });
writeFileSync(path.join(pasta, velocidade === 1 ? 'desempenho.json' : `desempenho-${velocidade}x.json`), `${JSON.stringify({
  ...doCommit(), maquina: { processador: cpus()[0].model, nucleos: cpus().length, memoriaGiB: Math.round(totalmem() / 2 ** 30), sistema: `Windows ${release()}` }, segundos, corridas, velocidade, janela: [1920, 1080],
  cenas: Object.fromEntries(casos.map((c) => [c, { ...CENAS[c], comeco: cenas[c].comeco, noNode: { primeira: cenas[c].contas[0], ultima: cenas[c].contas.at(-1) } }])), resumo, orcamento, linhas, falhas,
}, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
