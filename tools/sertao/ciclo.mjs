// K-PRODUCAO-CICLO-VISIVEL — a estrada cortada: o moinho continua ate encher a saida e so entao para; religada a rua, volta sozinho.
// Cada passo da partida entra na linha do tempo (tick, estoque, placa, quanto a roda andou), e quatro momentos viram foto.
//   node tools/trava-de-testes.js node tools/sertao/ciclo.mjs [--saida docs/propostas/evidencias/ciclo] [--placa rtx]
// Precisa do build (`npm run build:sertao`).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/ciclo'));
/** A gaveta de saida cheia (`production.json: estoqueInternoPorPredio`). */
const CHEIA = 5;

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const fotos = {}; const linha = [];
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado&semente=1');
  await sossegar(aba);
  // o armazem comeca com milho: sem isto o moinho esperaria a roca, e a prova seria outra
  const casa = await aba.evaluate(() => {
    const j = window.__sertao; const s = j.estado();
    const de = (tipo) => s.predios.ordem.map((id) => s.predios.porId[id]).find((p) => p.tipo === tipo && p.estado === 'completo');
    const a = de('storehouse'); const m = de('mill');
    j.substituir({ ...s, predios: { ...s.predios, porId: { ...s.predios.porId, [a.id]: { ...a, estoque: { ...a.estoque, saida: { ...a.estoque.saida, corn: 30 } } } } } });
    j.palco.mundo.fixarClima(0);
    return { id: m.id, gx: m.gx, gy: m.gy };
  });

  /** Anda passo a passo, com um quadro por passo, ate `quando` valer; cada mudanca do moinho entra na linha do tempo. */
  const ate = async (quando, teto, fase) => {
    const r = await aba.evaluate(async ({ id, corpo, limite }) => {
      const j = window.__sertao; const teste = new Function('m', corpo); const mudou = [];
      let antes = null; let fim = null;
      for (let i = 0; i <= limite && fim === null; i += 1) {
        const s = j.estado(); const p = s.predios.porId[id]; const v = j.palco.mundo.predios.naTela.get(id);
        const m = {
          tick: s.tick, milho: p.estoque.entrada.corn ?? 0, fuba: p.estoque.saida.flour ?? 0, progresso: p.producao.progresso, causa: v.causa, anda: v.anda,
          placa: j.palco.mundo.placas.noAlto.get(id) ?? null, giro: Number(v.giro.toFixed(4)), ruas: [0, 1, 2].map((k) => s.estradas[`${p.gx + k},${p.gy + 3}`] === true).filter(Boolean).length,
        };
        if (antes === null || ['milho', 'fuba', 'causa', 'anda', 'placa', 'ruas'].some((k) => antes[k] !== m[k])) mudou.push(m);
        antes = m;
        if (teste(m)) { fim = m; break; }
        j.laco.avancar(1); j.palco.tempoDeFoto(100);
        await new Promise((q) => { window.requestAnimationFrame(q); });
      }
      return { mudou, fim };
    }, { id: casa.id, corpo: `return ${quando};`, limite: teto });
    for (const m of r.mudou) linha.push({ fase, ...m });
    if (r.fim === null) throw new Error(`ciclo: ${fase} nao chegou em ${teto} passos; ultimo ${JSON.stringify(r.mudou.at(-1))}`);
    return r.fim;
  };
  const foto = async (momento, visto) => {
    await olhar(aba, { gx: casa.gx + 1.5, gy: casa.gy + 2, px: 80 });
    const area = await aba.evaluate((c) => { const p = window.__sertao.palco.telaDaCelula({ gx: c.gx + 1.5, gy: c.gy + 2 }); return { x: Math.round(p.x) - 420, y: Math.round(p.y) - 330, width: 840, height: 560 }; }, casa);
    const f = await fotografar(aba, path.join(pasta, `${momento}.jpg`), { clip: area, momento, visto });
    fotos[momento] = f;
    return f;
  };

  // antes: a rua inteira, o moinho com milho para encher a saida e mais um ciclo no meio
  const antes = await ate('m.milho >= 5 && m.progresso > 20 && m.anda', 6000, 'com rua');
  await foto('1-com-rua', antes);

  // o corte: as celulas de rua coladas na porta saem pela ordem de desfazer estrada
  const cortadas = await aba.evaluate(({ id }) => {
    const j = window.__sertao; const s = j.estado(); const p = s.predios.porId[id];
    const tiles = [0, 1, 2].map((k) => ({ gx: p.gx + k, gy: p.gy + 3 })).filter((t) => s.estradas[`${t.gx},${t.gy}`] === true);
    j.enviar({ type: 'DemolishRoad', tiles });
    return tiles;
  }, casa);
  afirmar(cortadas.length > 0, `${cortadas.length} celulas de rua cortadas na porta do moinho`);
  const produzindo = await ate(`m.ruas === 0 && m.anda && m.fuba >= ${CHEIA - 2}`, 4000, 'cortada');
  await foto('2-cortada-produzindo', produzindo);
  const parou = await ate("m.placa === 'cheia:flour'", 4000, 'cortada');
  await aba.evaluate(async () => { for (let i = 0; i < 40; i += 1) { window.__sertao.palco.tempoDeFoto(100); await new Promise((r) => { window.requestAnimationFrame(r); }); } });
  await foto('3-cheia-e-parada', parou);

  const cortada = linha.filter((m) => m.fase === 'cortada' && m.ruas === 0);
  afirmar(cortada.some((m) => m.anda) && parou.fuba === CHEIA && !parou.anda && parou.causa === 'saida-cheia', `sem rua, produziu ate ${parou.fuba} de ${CHEIA} sacas e parou no tick ${parou.tick}`);
  afirmar(cortada.filter((m) => m.fuba < CHEIA).every((m) => m.causa !== 'saida-cheia'), 'a placa de saida cheia so subiu com a saida cheia');
  // a roda parada nao anda
  const girou = await aba.evaluate(async (id) => {
    const j = window.__sertao; const v = j.palco.mundo.predios.naTela.get(id); const de = v.giro;
    for (let i = 0; i < 20; i += 1) { j.laco.avancar(1); j.palco.tempoDeFoto(100); await new Promise((r) => { window.requestAnimationFrame(r); }); }
    return v.giro - de;
  }, casa.id);
  afirmar(girou === 0, `com a saida cheia a roda andou ${girou}`);

  // a volta: a mesma rua, tracada de novo; o obreiro a refaz, a saca sai e o moinho anda sem ninguem mandar
  await aba.evaluate((tiles) => { window.__sertao.enviar({ type: 'PlaceRoad', tiles }); }, cortadas);
  const voltou = await ate(`m.ruas > 0 && m.anda && m.fuba < ${CHEIA}`, 6000, 'religada');
  await foto('4-religada', voltou);
  afirmar(voltou.causa === null && voltou.placa === null, `religada no tick ${voltou.tick}, sem placa, com ${voltou.fuba} sacas na porta`);

  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'ciclo.json'), `${JSON.stringify({
    ...doCommit(), navegador: jogo.versao, placa: await lerPlaca(aba), semente: 1, moinho: casa, cortadas, cheia: CHEIA, antes, produzindo, parou, voltou, linha, falhas, erros: jogo.erros,
    fotos: Object.values(fotos).map(({ arquivo, tick, hash, momento, visto, sha256 }) => ({ arquivo, tick, hash, momento, visto, sha256 })),
  }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); }
