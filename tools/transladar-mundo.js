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
  economia: path.join(RAIZ, 'data', 'economy.json'),
  mapa: path.join(RAIZ, 'data', 'maps', 'sertao-128.json'),
  terreno: path.join(RAIZ, 'data', 'terrain.json'),
  // C-COMBATE-02: a escaramuca tem coordenada de mapa (vila da IA, tropa, posicoes). Fora da
  // translacao, a vila do jogador andava +K e caia em cima da vila da IA.
  escaramuca: path.join(RAIZ, 'data', 'escaramuca.json'),
  // K-TERRENO-MUNDO-DESLOCADO: a especie e a seca de cada arvore saem de um sorteio por tile; a origem dele anda com o mundo
  recursos: path.join(RAIZ, 'data', 'resources.json'),
  // e a serra pintada do sertao-128, com o apoio dela: posicoes de tela de um pedaco do mapa publicado
  serraPintada: path.join(RAIZ, 'data', 'serra-oeste-pintada-piloto.json'),
  apoioDaSerra: path.join(RAIZ, 'data', 'apoio-geologico-serra-pintada.json'),
  // Fase K, bloco B7: os lugares do roteiro e a paisagem de cada fase apontam celulas do mapa dela
  roteiroDaCampanha: path.join(RAIZ, 'data', 'roteiro-da-campanha.json'),
  paisagemDaCampanha: path.join(RAIZ, 'data', 'paisagem-da-campanha.json'),
};
/** Os que so se trocam no `import`: o teste de autoria confere o sha256 do arquivo versionado, lido do disco. */
const SO_NO_IMPORT = ['serraPintada', 'apoioDaSerra'];
// K-TERRENO-MUNDO-DESLOCADO: a altura de render emitida para cada mapa (um vertice a mais que os tiles)
const PASTA_DOS_MAPAS = path.join(RAIZ, 'data', 'maps');
for (const nome of fs.readdirSync(PASTA_DOS_MAPAS).filter((n) => n.endsWith('.relevo.json')).sort()) {
  ARQ[`relevo:${nome}`] = path.join(PASTA_DOS_MAPAS, nome);
}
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
  m.largura = novo;
  m.altura = novo;
  return m;
}

/** O relevo deslocado: a faixa nova repete a altura da borda, e nenhum declive novo aparece. */
function transladarRelevo(original, k) {
  const linhas = original.linhas.map((l) => l[0].repeat(k) + l);
  return {
    ...original, largura: original.largura + k, altura: original.altura + k,
    linhas: [...Array.from({ length: k }, () => linhas[0]), ...linhas],
  };
}

/** A serra pintada: tiles, corpo e veios (`worldX`/`worldY` em px de mundo) andam com o mapa. */
function transladarSerra(original, k) {
  const px = k * original.referenceTilePx;
  const andar = (t) => ({ ...t, gx: t.gx + k, gy: t.gy + k });
  return {
    ...original, mapWidth: original.mapWidth + k, mapHeight: original.mapHeight + k,
    tiles: original.tiles.map(andar), body: andar(original.body),
    positions: original.positions.map((p) => ({ ...andar(p), worldX: p.worldX + px, worldY: p.worldY + px })),
  };
}

function transladarApoio(original, k) {
  const andar = (t) => ({ ...t, gx: t.gx + k, gy: t.gy + k });
  const chaves = (o) => Object.fromEntries(Object.entries(o).map(([c, v]) => {
    const [x, y] = c.split(',').map(Number);
    return [`${x + k},${y + k}`, v];
  }));
  const { variantesSolo, indicesOriginais } = original.baseline;
  return {
    ...original, geometria: andar(original.geometria), saia: andar(original.saia),
    baseline: { ...original.baseline, variantesSolo: chaves(variantesSolo), indicesOriginais: chaves(indicesOriginais) },
  };
}

/** Os textos transladados de +K. Pura: nao le nem escreve arquivo. */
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

  const rec = JSON.parse(originais.recursos);
  for (const tipo of Object.values(rec.tipos)) {
    if (tipo === null || typeof tipo !== 'object' || tipo.especies === undefined) continue;
    const { gx = 0, gy = 0 } = tipo.especies.origem ?? {};
    tipo.especies.origem = { gx: gx + k, gy: gy + k };
  }
  const relevos = {};
  for (const id of Object.keys(originais).filter((i) => i.startsWith('relevo:'))) {
    relevos[id] = JSON.stringify(transladarRelevo(JSON.parse(originais[id]), k));
  }

  const fases = {};
  for (const id of Object.keys(originais).filter((i) => i.startsWith('campanha:'))) {
    // o formato canonico da fase (cada par [gx,gy] numa linha), o mesmo do gerador e do Tiled
    const fase = transladarFase(JSON.parse(originais[id]), k);
    fases[id] = escreverFase(fase);
    const tiled = id.replace(/^campanha:/, 'tiled:');
    if (originais[tiled] !== undefined) fases[tiled] = JSON.stringify(exportar(fase));
  }
  return {
    economia: `${JSON.stringify(e, null, 2)}\n`, mapa: JSON.stringify(m), terreno,
    escaramuca: `${JSON.stringify(esc, null, 2)}\n`, recursos: `${JSON.stringify(rec, null, 2)}\n`,
    serraPintada: JSON.stringify(transladarSerra(JSON.parse(originais.serraPintada), k)),
    apoioDaSerra: JSON.stringify(transladarApoio(JSON.parse(originais.apoioDaSerra), k)),
    roteiroDaCampanha: JSON.stringify(transladarRoteiro(JSON.parse(originais.roteiroDaCampanha), k)),
    paisagemDaCampanha: JSON.stringify(transladarPaisagem(JSON.parse(originais.paisagemDaCampanha), k)), ...relevos, ...fases,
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
  // K-COMBATE-FASE-COM-MARCOS: a rota da fuga, as celulas do portao e as areas dos marcos
  for (const p of f.fuga?.rota ?? []) { p.gx += k; p.gy += k; }
  if (f.portao !== undefined) f.portao.tiles = f.portao.tiles.map(([x, y]) => [x + k, y + k]);
  for (const m of f.marcos ?? []) if (m.quando.gx !== undefined) { m.quando.gx += k; m.quando.gy += k; }
  return f;
}

/** Os lugares que os botoes da fase mostram. */
function transladarRoteiro(original, k) {
  const r = JSON.parse(JSON.stringify(original));
  for (const fase of Object.values(r.fases)) for (const l of fase.lugares ?? []) { l.gx += k; l.gy += k; }
  return r;
}

/** A paisagem: caminhos, largos, muros, casario e pecas soltas andam com o mapa. O `vao` do cordao e uma faixa de colunas. */
function transladarPaisagem(original, k) {
  const p = JSON.parse(JSON.stringify(original));
  const anda = (ponto) => ponto.map((v) => v + k);
  const faixa = (f) => { f.de = anda(f.de); f.ate = anda(f.ate); };
  for (const f of Object.values(p.fases)) {
    for (const campo of ['trilhas', 'ruas']) if (f[campo] !== undefined) f[campo] = f[campo].map((linha) => linha.map(anda));
    for (const campo of ['quinas', 'umbrais']) if (f[campo] !== undefined) f[campo] = f[campo].map(anda);
    for (const m of [...(f.muros ?? []), ...(f.largos ?? []), ...(f.alicerces ?? [])]) faixa(m);
    for (const campo of ['casario', 'cordao', 'sacas']) if (f[campo] !== undefined) faixa(f[campo]);
    if (f.cordao !== undefined) f.cordao.vao = anda(f.cordao.vao);
    for (const s of f.soltas ?? []) { s.x += k; s.z += k; }
  }
  return p;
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

module.exports = { ARQ, SO_NO_IMPORT, transladarTextos, transladarMapa };

if (require.main === module) main();
