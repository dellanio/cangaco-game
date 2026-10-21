'use strict';

// F18c-1a — o oraculo do literal absoluto: translada o MUNDO inteiro (+K) e roda
// a suite. Mapa, recursos e vila andam juntos num mapa de N+K, com faixa de grama
// a oeste e ao norte; toda distancia relativa fica igual, e so reprova quem
// escreveu coordenada absoluta. Dar a volta dentro do mesmo mapa inventaria falso
// positivo (a serra e as minas dando a volta), por isso o mapa cresce.
//
// Escreve os tres JSON, roda o vitest e REVERTE sempre — no `finally` e no
// Ctrl+C. Esta linha de comando e instrumento de medida (lista quem reprova);
// a regra permanente e `vitest.transladado.config.mts` (F18c-1c), que usa a
// mesma `transladarTextos` sem escrever em `data/`.
//
//   node tools/transladar-mundo.js [--k 32] [--saida arquivo.json] [--detalhe] [-- <filtro do vitest>]
//
// A saida lista os arquivos que reprovam, com a primeira mensagem, e separa os
// que caem por `fixture: '<id>' nao ficou ligado` (o helper de cenario). Com
// `--detalhe`, cada arquivo traz tambem o nome e a mensagem de cada teste que caiu.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { escreverFase } = require('./fase-formato.mjs');
const { exportar } = require('./mapa-tiled.mjs');

const RAIZ = path.resolve(__dirname, '..');
const ARQ = {
  serraOeste: path.join(RAIZ, 'data', 'serra-oeste-pintada-piloto.json'),
  apoioSerra: path.join(RAIZ, 'data', 'apoio-geologico-serra-pintada.json'),
  previaMinerais: path.join(RAIZ, 'data', 'previa-correcoes-pintadas.json'),
  economia: path.join(RAIZ, 'data', 'economy.json'),
  mapa: path.join(RAIZ, 'data', 'maps', 'sertao-128.json'),
  terreno: path.join(RAIZ, 'data', 'terrain.json'),
  // C-COMBATE-02: a escaramuca tem coordenada de mapa (vila da IA, tropa, posicoes). Fora da
  // translacao, a vila do jogador andava +K e caia em cima da vila da IA.
  escaramuca: path.join(RAIZ, 'data', 'escaramuca.json'),
};
// I-TERRENO-DEZ-MAPAS-DA-CAMPANHA (emenda de 2026-10-11): as fases tem mapa do tamanho do `mapaPadrao`
// e coordenada de missao. Fora da translacao, eram recusadas pelo tamanho no mundo de N+K.
const PASTA_DA_CAMPANHA = path.join(RAIZ, 'data', 'campanha');
if (fs.existsSync(PASTA_DA_CAMPANHA)) {
  for (const nome of fs.readdirSync(PASTA_DA_CAMPANHA).filter((n) => n.endsWith('.json')).sort()) {
    ARQ[`campanha:${nome}`] = path.join(PASTA_DA_CAMPANHA, nome);
    // e o .tmj publicado de cada fase, que o teste compara com o `exportar` da fase
    const tmj = path.join(RAIZ, 'tools', 'tiled', 'fases', nome.replace(/.json$/, '.tmj'));
    if (fs.existsSync(tmj)) ARQ[`tiled:${nome}`] = tmj;
  }
}

function argumentos(argv) {
  const sep = argv.indexOf('--');
  const proprios = sep < 0 ? argv : argv.slice(0, sep);
  const filtro = sep < 0 ? [] : argv.slice(sep + 1);
  const valor = (nome, padrao) => {
    const i = proprios.indexOf(nome);
    return i < 0 ? padrao : proprios[i + 1];
  };
  return { k: Number(valor('--k', '32')), saida: valor('--saida', null), detalhe: proprios.includes('--detalhe'), filtro };
}

/** Mapa publicado deslocado, sem regerar terreno ou alterar o argumento. */
function transladarMapa(original, k) {
  const m = JSON.parse(JSON.stringify(original));
  const grama = Object.keys(m.legenda).find((c) => m.legenda[c] === 'grama');
  if (grama === undefined) throw new Error('transladar: a legenda do mapa nao tem grama');
  const n = m.largura;
  if (m.altura !== n) throw new Error('transladar: o instrumento assume mapa quadrado');
  const novo = n + k;
  m.linhas = [
    ...Array.from({ length: k }, () => grama.repeat(novo)),
    ...m.linhas.map((l) => grama.repeat(k) + l),
  ];
  for (const r of Object.keys(m.recursos)) m.recursos[r] = m.recursos[r].map(([x, y]) => [x + k, y + k]);
  if (k !== 0) m.origemProcedural = { gx: (original.origemProcedural?.gx ?? 0) + k, gy: (original.origemProcedural?.gy ?? 0) + k };
  m.largura = novo;
  m.altura = novo;
  return m;
}

/** Configurações geográficas acompanham o terreno; UV, hashes e tamanhos de arte ficam intactos. */
function transladarRegiao(original, k) {
  const deslocar = (v) => {
    if (Array.isArray(v)) return v.map(deslocar);
    if (v === null || typeof v !== 'object') return v;
    return Object.fromEntries(Object.entries(v).map(([chave, valor]) => {
      if ((chave === 'gx' || chave === 'gy') && typeof valor === 'number') return [chave, valor + k];
      if ((chave === 'worldX' || chave === 'worldY') && typeof valor === 'number') return [chave, valor + k * original.referenceTilePx];
      return [chave, deslocar(valor)];
    }));
  };
  const result = deslocar(original);
  if (original.mapWidth !== undefined) result.mapWidth = original.mapWidth + k;
  if (original.mapHeight !== undefined) result.mapHeight = original.mapHeight + k;
  if (result.baseline?.variantesSolo) result.baseline.variantesSolo = Object.fromEntries(
    Object.entries(result.baseline.variantesSolo).map(([tile, valor]) => {
      const [gx, gy] = tile.split(',').map(Number); return [`${gx + k},${gy + k}`, valor];
    }));
  return result;
}

/** Os tres textos transladados de +K. Pura: nao le nem escreve arquivo. */
function transladarTextos(originais, k) {
  const e =JSON.parse(originais.economia);
  for (const p of e.estadoInicial.predios) { p.gx += k; p.gy += k; }
  e.estadoInicial.spawnDeUnidades.gx += k;
  e.estadoInicial.spawnDeUnidades.gy += k;

  const m = transladarMapa(JSON.parse(originais.mapa), k);
  const novo = m.largura;
  const n = novo - k;

  const de = `"mapaPadrao": { "largura": ${n}, "altura": ${n} }`;
  if (!originais.terreno.includes(de)) throw new Error(`transladar: terrain.json nao tem ${de}`);
  const terreno = originais.terreno.replace(de, `"mapaPadrao": { "largura": ${novo}, "altura": ${novo} }`);

  const esc = JSON.parse(originais.escaramuca);
  for (const p of esc.predios) { p.gx += k; p.gy += k; }
  esc.tropaDoJogador.spawn.gx += k;
  esc.tropaDoJogador.spawn.gy += k;
  for (const pos of esc.posicoes) { pos.ponto.gx += k; pos.ponto.gy += k; }
  esc.atacantes.ponto.gx += k;
  esc.atacantes.ponto.gy += k;
  // C-IA-02a — os civis da vila da IA
  esc.producao.civis.ponto.gx += k;
  esc.producao.civis.ponto.gy += k;

  const fases = {};
  for (const id of Object.keys(originais).filter((i) => i.startsWith('campanha:'))) {
    // o formato canonico da fase (cada par [gx,gy] numa linha), o mesmo do gerador e do Tiled
    const fase = transladarFase(JSON.parse(originais[id]), k);
    fases[id] = escreverFase(fase);
    const tiled = id.replace(/^campanha:/, 'tiled:');
    if (originais[tiled] !== undefined) fases[tiled] = JSON.stringify(exportar(fase));
  }
  const regioes = {};
  for (const id of ['serraOeste', 'apoioSerra']) if (originais[id] !== undefined) {
    regioes[id] = JSON.stringify(transladarRegiao(JSON.parse(originais[id]), k));
  }
  if (originais.previaMinerais !== undefined) {
    const cfg = transladarRegiao(JSON.parse(originais.previaMinerais), k);
    const tilePx = JSON.parse(originais.terreno).tilePx;
    const tile = (t) => { const [x, y] = t.split(',').map(Number); return `${x+k},${y+k}`; };
    cfg.objects = cfg.objects.map(o => ({ ...o, x: o.x + k*tilePx, y: o.y + k*tilePx, depth: o.depth + k*tilePx,
      ...(o.tile ? { tile: tile(o.tile) } : {}) }));
    cfg.regions = Object.fromEntries(Object.entries(cfg.regions).map(([nome, tiles]) => [nome, tiles.map(tile)]));
    regioes.previaMinerais = JSON.stringify(cfg);
  }
  return {
    ...regioes,
    economia: `${JSON.stringify(e, null, 2)}\n`, mapa: JSON.stringify(m), terreno,
    escaramuca: `${JSON.stringify(esc, null, 2)}\n`, ...fases,
  };
}
/** Uma fase da campanha deslocada de +K: o mapa (com a faixa de grama), os predios, as unidades e as ondas. */
function transladarFase(original, k) {
  const f = JSON.parse(JSON.stringify(original));
  f.mapa = transladarMapa(f.mapa, k);
  for (const lado of f.lados ?? []) {
    for (const p of lado.predios ?? []) { p.gx += k; p.gy += k; }
    for (const u of lado.unidades ?? []) { u.gx += k; u.gy += k; }
  }
  for (const o of f.ondas ?? []) { o.de.gx += k; o.de.gy += k; }
  return f;
}

function transladar(originais, k) {
  const t = transladarTextos(originais, k);
  for (const [id, f] of Object.entries(ARQ)) fs.writeFileSync(f, t[id]);
}

function resumir(relatorio, detalhe) {
  const reprovados = {};
  for (const f of relatorio.testResults) {
    const falhas = f.assertionResults.filter((a) => a.status === 'failed');
    if (falhas.length === 0 && f.status !== 'failed') continue;
    const nome = path.relative(RAIZ, f.name).replace(/\\/g, '/');
    const msg = (falhas[0]?.failureMessages?.[0] ?? f.message ?? '').split('\n')[0].slice(0, 200);
    reprovados[nome] = { falhas: falhas.length, mensagem: msg };
    if (detalhe) {
      const primeira = (a) => (a.failureMessages?.[0] ?? '').split('\n')[0].slice(0, 200);
      reprovados[nome].testes = falhas.map((a) => `${a.fullName} :: ${primeira(a)}`);
    }
  }
  const nomes = Object.keys(reprovados).sort();
  return {
    reprovados: nomes.length,
    porFixtureNaoLigado: nomes.filter((n) => /nao ficou ligado/.test(reprovados[n].mensagem)),
    arquivos: reprovados,
  };
}

function main() {
  const { k, saida, detalhe, filtro } = argumentos(process.argv.slice(2));
  const originais = Object.fromEntries(Object.entries(ARQ).map(([id, f]) => [id, fs.readFileSync(f, 'utf8')]));
  const reverter = () => { for (const [id, f] of Object.entries(ARQ)) fs.writeFileSync(f, originais[id]); };
  const noSinal = () => { reverter(); process.exit(130); };
  process.on('SIGINT', noSinal);
  const json = path.join(RAIZ, 'test-output', '.transladar-mundo.vitest.json');
  let resumo;
  try {
    transladar(originais, k);
    spawnSync('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${json}`, ...filtro], {
      cwd: RAIZ, stdio: ['ignore', 'ignore', 'inherit'], shell: true,
    });
    resumo = { k, ...resumir(JSON.parse(fs.readFileSync(json, 'utf8')), detalhe) };
  } finally {
    reverter();
    process.off('SIGINT', noSinal);
    if (fs.existsSync(json)) fs.unlinkSync(json);
  }
  for (const [id, f] of Object.entries(ARQ)) {
    if (fs.readFileSync(f, 'utf8') !== originais[id]) throw new Error(`transladar: ${id} nao reverteu`);
  }
  const texto = JSON.stringify(resumo, null, 2);
  if (saida !== null) fs.writeFileSync(path.resolve(RAIZ, saida), `${texto}\n`);
  process.stdout.write(`${texto}\n`);
}

module.exports = { ARQ, transladarTextos, transladarMapa, transladarRegiao };

if (require.main === module) main();
