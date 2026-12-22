// K-ARTE-VINTE-E-NOVE-UNIDADES — a prancha das 29 unidades no jogo, de frente e de costas, em tres zooms, em cor e em cinza, com o nome
// fora da figura; e a folha dos oito rumos: um militar a pe, um montado e um civil com carga. Cada foto diz onde esta cada um.
//   node tools/trava-de-testes.js node tools/sertao/elenco.mjs [--saida docs/propostas/evidencias/elenco] [--placa rtx]
// Precisa do build (`npm run build:sertao`).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { caderno, doCommit, fotografar, nomear, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/elenco'));
const ler = (nome) => JSON.parse(readFileSync(path.join(RAIZ, 'data', nome), 'utf8'));
const unidades = ler('units.json'); const tema = ler('theme-sertao.json');
const TIPOS = ['civis', 'militares', 'mercenarios'].flatMap((g) => unidades[g].tipos.map((t) => t.id));
const nomeDe = (id) => ['civis', 'militares', 'mercenarios'].map((g) => tema[g]?.[id]?.nome).find((n) => n !== undefined) ?? id;
const ZOOMS = [80, 44, 22];
/** Celulas de um tipo ao outro; de frente e de costas ficam lado a lado, a uma celula. */
const [COLUNAS, LARGO, FUNDO] = [6, 3, 2];
const CANTO = { gx: 48, gy: 32 };
/** 0 = norte (de costas para quem olha), 4 = sul (de frente). */
const [FRENTE, COSTAS] = [4, 0];

const elenco = TIPOS.flatMap((tipo, i) => [['frente', FRENTE, 0], ['costas', COSTAS, 1]].map(([lado, direcao, dx]) => ({
  id: `p${i}${lado}`, tipo, vista: lado, direcao, bando: i % 4 === 3 ? 1 : 0, carga: null,
  gx: CANTO.gx + (i % COLUNAS) * LARGO + dx, gy: CANTO.gy + Math.floor(i / COLUNAS) * FUNDO,
})));
const RUMOS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
const rumos = [['militia', null], ['knight', null], ['serf', 'loaves']].flatMap(([tipo, carga], linha) => RUMOS.map((vista, d) => ({
  id: `r${linha}${d}`, tipo, vista, direcao: d, bando: linha === 1 ? 1 : 0, carga, gx: CANTO.gx + d * 2, gy: CANTO.gy + linha * 2,
})));

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const fotos = [];
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado&semente=1');
  await sossegar(aba);
  const placa = await lerPlaca(aba);

  /** Poe so estas pessoas em cena. O militar olha para onde a regra diz; o civil nao tem rumo na regra, e aqui o corpo dele e virado a mao. */
  const montar = (pecas) => aba.evaluate((lista) => {
    const j = window.__sertao; const s = j.estado();
    const porId = {}; const ordem = [];
    for (const p of lista) {
      porId[p.id] = { id: p.id, lado: p.bando, tipo: p.tipo, gx: p.gx, gy: p.gy, fsm: 'ocioso', fsmData: p.carga === null ? {} : { carga: p.carga }, condicao: 12000, direcao: p.direcao };
      ordem.push(p.id);
    }
    const [x0, x1, y0, y1] = [Math.min(...lista.map((p) => p.gx)) - 3, Math.max(...lista.map((p) => p.gx)) + 3, Math.min(...lista.map((p) => p.gy)) - 3, Math.max(...lista.map((p) => p.gy)) + 3];
    const longe = (k) => { const [x, y] = k.split(',').map(Number); return x < x0 || x > x1 || y < y0 || y > y1; };
    const { grupos: _g, descoberto: _d, ...resto } = s;
    j.substituir({ ...resto, recursos: Object.fromEntries(Object.entries(s.recursos).filter(([k]) => longe(k))), unidades: { porId, ordem } });
    const { vivos } = j.palco.mundo.gente;
    for (const p of lista) { const c = vivos.get(p.id); if (c !== undefined) { c.g0 = Math.PI - (p.direcao * Math.PI) / 4; c.g1 = c.g0; } }
    return lista.map((p) => ({ id: p.id, tipo: vivos.get(p.id)?.tipo ?? null, carga: vivos.get(p.id)?.carga ?? null }));
  }, pecas);

  async function prancha(nome, pecas, zooms, rotulo) {
    const montadas = await montar(pecas);
    for (const p of pecas) {
      const m = montadas.find((x) => x.id === p.id);
      if (m.tipo !== p.tipo || m.carga !== p.carga) afirmar(false, `${nome}: ${p.tipo} ${p.vista} nao apareceu como pedido (${JSON.stringify(m)})`);
    }
    const [x0, x1, y0, y1] = [Math.min(...pecas.map((p) => p.gx)), Math.max(...pecas.map((p) => p.gx)), Math.min(...pecas.map((p) => p.gy)), Math.max(...pecas.map((p) => p.gy))];
    for (const px of zooms) {
      await olhar(aba, { gx: 5, gy: 5, px });
      await olhar(aba, { gx: (x0 + x1) / 2, gy: (y0 + y1) / 2, px });
      await aba.waitForTimeout(500);
      const pes = await aba.evaluate((l) => l.map((p) => ({ id: p.id, ...window.__sertao.palco.telaDaCelula(p) })), pecas);
      const em = (id) => pes.find((p) => p.id === id);
      const nivel = await aba.evaluate(() => window.__sertao.palco.mundo.gente.nivel);
      const mapa = await aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      const legenda = px < 40;
      const [cx0, cy0] = [Math.max(mapa.x, Math.min(...pes.map((p) => p.x)) - px * 1.1), Math.max(mapa.y, Math.min(...pes.map((p) => p.y)) - px * 1.6)];
      const [cx1, cy1] = [Math.min(mapa.x + mapa.w, Math.max(...pes.map((p) => p.x)) + px * 1.3), Math.min(mapa.y + mapa.h, Math.max(...pes.map((p) => p.y)) + px * 1.0 + 12)];
      const lista = legenda ? { x: cx1 + 6, y: cy0, w: 330, linhas: rotulo.linhas } : null;
      const clip = { x: cx0, y: cy0, width: cx1 - cx0 + (legenda ? 342 : 0), height: Math.max(cy1 - cy0, legenda ? 270 : 0) };
      await nomear(aba, rotulo.pontos.map((r) => { const [a, b] = [em(r.de), em(r.ate)]; return { texto: legenda ? r.numero : r.texto, x: (a.x + b.x) / 2, y: a.y + Math.max(6, px * 0.32) }; }), lista);
      const onde = {};
      for (const p of pecas) { const q = em(p.id); (onde[p.tipo] ??= {})[p.vista] = [Math.round(q.x - clip.x), Math.round(q.y - clip.y)]; }
      for (const cinza of [false, true]) {
        const arquivo = `${nome}-${px}px-${cinza ? 'cinza' : 'cor'}.jpg`;
        const f = await fotografar(aba, path.join(pasta, arquivo), { clip, cinza, nivelDeDetalhe: nivel, onde });
        fotos.push(f);
        afirmar(Math.abs(f.camera.pxPorCelula - px) < 0.01 && f.semModelo.length === 0, `${arquivo}: ${f.camera.pxPorCelula} px por celula, nivel ${nivel}, sem modelo: ${f.semModelo.length}`);
      }
    }
    await nomear(aba);
  }

  await prancha('elenco', elenco, ZOOMS, {
    linhas: TIPOS.map((t, i) => `${i + 1}. ${nomeDe(t)}`),
    pontos: TIPOS.map((t, i) => ({ de: `p${i}frente`, ate: `p${i}costas`, texto: nomeDe(t), numero: String(i + 1) })),
  });
  await prancha('rumos', rumos, [80, 44], { linhas: RUMOS, pontos: RUMOS.map((r, d) => ({ de: `r2${d}`, ate: `r2${d}`, texto: r, numero: String(d) })) });
  afirmar(new Set(elenco.map((p) => p.tipo)).size === 29, `${new Set(elenco.map((p) => p.tipo)).size} unidades na prancha`);
  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'elenco.json'), `${JSON.stringify({
    ...doCommit(), navegador: jogo.versao, placa, unidades: TIPOS.length, falhas, erros: jogo.erros,
    grade: Object.fromEntries(TIPOS.map((t, i) => [t, { numero: i + 1, linha: Math.floor(i / COLUNAS) + 1, coluna: (i % COLUNAS) + 1, nome: nomeDe(t) }])),
    fotos: fotos.map(({ arquivo, leitura, camera, sha256, nivelDeDetalhe }) => ({ arquivo, leitura, pxPorCelula: camera.pxPorCelula, nivelDeDetalhe, sha256 })),
  }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); }
