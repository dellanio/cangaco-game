/** WP-010 — medicao da escala relativa no runtime (instrumento corrigido).
 *
 * Sobe o Vite do alvo, mede a altura em mundo de cada caminho de escala de
 * `src/three/game.ts:111` (uma unidade por caminho + predios) e confronta o
 * resultado com o contrato `golden-scene/scale.json` (v2 do @ArtDirector).
 *
 * O QUE MUDOU NESTA RODADA (REVISOR-01/02/03/04/05/09, 28/10/2026):
 *  - REVISOR-01/05: a caixa e medida sobre a MALHA DEFORMADA (o cache de
 *    `boundingBox` e invalidado antes de cada remedida — o three 0.180 nunca
 *    invalida esse cache). O JSON carrega o ponto cego do instrumento antigo.
 *  - REVISOR-02: o alvo carrega o contrato v2; a medicao e reemitida contra ele.
 *  - REVISOR-03: `vereditoPredio` JULGA C1 (footprint) e C4 (altura).
 *  - REVISOR-04: leitura UNICA da tolerancia (relativa). A leitura absoluta
 *    saiu do JSON: o dono do contrato fixou a relativa, e o instrumento nao
 *    escolhe leitura.
 *  - REVISOR-09: commit, versao e hash do contrato no JSON; um dono so do artefato.
 *
 * Nao e o jogo: nenhum estado de partida e lido, nenhum asset e alterado.
 * Uso: node tools/MIG-runtime-escala.js
 */
const { chromium } = require('@playwright/test');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const RAIZ = path.resolve(__dirname, '..');
/** Dono unico do artefato (REVISOR-09): dentro do repo, versionado com o codigo medido. */
const ARTEFATO = path.join(RAIZ, '30-build', 'medicoes', 'MEDICAO-ESCALA.json');
/**
 * Ponteiro no workspace de verificacao: nao e uma copia, e um ponteiro para o dono.
 * Por padrao fica ao lado do repositorio (`<raiz>/../40-verificacao/...`); em
 * container, onde o repo esta montado em `/src` e o produto em `/work`, o
 * ambiente passa `MIG_ESCALA_POINTER` com o caminho do workspace.
 */
const PONTEIRO = process.env.MIG_ESCALA_POINTER
  ?? path.join(RAIZ, '..', '40-verificacao', 'migracao', 'escala', 'MEDICAO-ESCALA.json');
const PORTA = Number(process.env.MIG_ESCALA_PORTA ?? 5204);
const ORIGEM = `http://127.0.0.1:${PORTA}`;
/**
 * Argumentos do Chromium. Vazio por padrao (o mesmo comportamento do WP-009);
 * em container Linux rodando como root o Chromium exige `--no-sandbox`, entao o
 * ambiente passa `MIG_ESCALA_CHROMIUM_ARGS="--no-sandbox"`. Os argumentos usados
 * ficam gravados no JSON, junto da proveniencia.
 */
const ARGS_DO_NAVEGADOR = (process.env.MIG_ESCALA_CHROMIUM_ARGS ?? '').split(' ').filter(Boolean);
/**
 * C3 (footprint) e criterio DURO do contrato v2 (`rules.buildingFootprint` e
 * `acceptance.criteria.C3_predio_footprint`): |largura - tamanho[0]| <= 0,02 tile
 * E |profundidade - tamanho[1]| <= 0,02 tile. Sem faixa percentual.
 */
const LIMITE_FOOTPRINT_TILES = 0.02;
/**
 * Abaixo deste valor (em u) a diferenca entre a caixa de bind e a caixa posada e
 * ruido de ponto flutuante, nao deformacao: 1e-6 u = 0,000064 px a 64 px/tile,
 * sete ordens de grandeza abaixo do menor sinal real medido (0,0175 u de
 * oscilacao idle<->walk no serf) e acima do ruido (~1e-8 u).
 */
const LIMITE_DEFORMACAO_U = 1e-6;

const ITENS = [
  { tipo: 'serf', arquivo: 'serf--10-meshy--serf-walk.glb', caminho: 'unidade-normalizada', grupo: 'unidade' },
  { tipo: 'woodcutter', arquivo: 'woodcutter--walk.glb', caminho: 'unidade-normalizada', grupo: 'unidade' },
  { tipo: 'stonemason', arquivo: 'stonemason--walk.glb', caminho: 'unidade-normalizada', grupo: 'unidade' },
  { tipo: 'carpenter', arquivo: 'lots/m4/carpenter-lod0.glb', caminho: 'unidade-pivote', grupo: 'unidade' },
  { tipo: 'militia', arquivo: 'lots/m4/militia-lod0.glb', caminho: 'unidade-pivote', grupo: 'unidade' },
  { tipo: 'farmer', arquivo: 'lots/mig-006-r/farmer-lod0.glb', caminho: 'unidade-pivote', grupo: 'unidade' },
  { tipo: 'baker', arquivo: 'lots/mig-006-r/baker-lod0.glb', caminho: 'unidade-pivote', grupo: 'unidade' },
  { tipo: 'bowman', arquivo: 'lots/mig-006-r/bowman-lod0.glb', caminho: 'unidade-pivote', grupo: 'unidade' },
  { tipo: 'laborer', arquivo: null, caminho: 'unidade-proxy', grupo: 'unidade' },
  { tipo: 'tree', arquivo: 'arvore-otimizada--arvore-lod-16k.glb', caminho: 'arvore', grupo: 'arvore' },
  { tipo: 'storehouse', arquivo: 'lots/m4/storehouse.glb', caminho: 'predio-normalizado', grupo: 'predio' },
  { tipo: 'schoolhouse', arquivo: 'lots/m4/schoolhouse.glb', caminho: 'predio-normalizado', grupo: 'predio' },
  { tipo: 'barracks', arquivo: 'lots/m4/barracks.glb', caminho: 'predio-normalizado', grupo: 'predio' },
  { tipo: 'sawmill', arquivo: 'lots/m4/sawmill.glb', caminho: 'predio-normalizado', grupo: 'predio' },
  { tipo: 'watchtower', arquivo: null, caminho: 'predio-proxy', grupo: 'predio' },
];

function semAcento(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '_');
}

function lerJson(caminho) {
  return JSON.parse(fs.readFileSync(caminho, 'utf8'));
}

function sha256De(caminho) {
  return crypto.createHash('sha256').update(fs.readFileSync(caminho)).digest('hex').toUpperCase();
}

function git(args) {
  try {
    return execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

/** Casa o id do dado com a chave do contrato (que usa nome em portugues). */
function fatorDoPredio(id, predios, fatores) {
  const building = predios.find(p => p.id === id);
  if (!building) return null;
  const nome = semAcento(building.nome);
  const prefixo = `${building.tamanho[0]}x${building.tamanho[1]}_`;
  for (const [chave, valor] of Object.entries(fatores)) {
    if (!chave.startsWith(prefixo)) continue;
    if (!chave.includes(nome)) continue;
    return { chave, footprint: valor.footprint, fator: valor.factor, alturaU: valor.alturaU, status: valor.status ?? null, tamanho: building.tamanho };
  }
  return null;
}

/**
 * Leitura UNICA da tolerancia (REVISOR-04). O contrato v2 fixou
 * `unitHeightToleranceMode: "relativa"`: 0,05 e FRACAO do alvo (5 %), nao 0,05 u.
 * O instrumento nao escolhe leitura: se o contrato mudar de modo, ele falha.
 */
function toleranciaDoContrato(contrato) {
  const modo = contrato.rules.unitHeightToleranceMode;
  if (modo !== 'relativa') {
    throw new Error(`contrato com unitHeightToleranceMode="${modo}": este instrumento so le a relativa (v2 do @ArtDirector). Escolher leitura aqui seria o instrumento decidindo o veredito.`);
  }
  return { modo, fracao: contrato.rules.unitHeightTolerance };
}

function faixaDeVetoDoContrato(contrato) {
  const faixa = contrato.rules.unitHeightBandU;
  if (!Array.isArray(faixa) || faixa.length !== 2) {
    throw new Error('contrato sem rules.unitHeightBandU (faixa de veto da arte)');
  }
  return faixa;
}

function faixaDeAlturaDePredio(contrato) {
  const faixa = contrato.rules.buildingHeightBandU;
  if (!Array.isArray(faixa) || faixa.length !== 2) {
    throw new Error('contrato sem rules.buildingHeightBandU (C2 do predio)');
  }
  return faixa;
}

function vereditoUnidade(medida, contrato, tolerancia, faixa) {
  const alvo = contrato.rules.unitHeightU;
  const desvio = Math.abs(medida.alturaPoseU - alvo);
  const desvioRel = desvio / alvo;
  const conformeRelativo = desvioRel <= tolerancia.fracao;
  const dentroFaixaVeto = medida.alturaPoseU >= faixa[0] && medida.alturaPoseU <= faixa[1];
  return {
    alturaAlvoU: alvo,
    desvioAbsU: Number(desvio.toFixed(4)),
    desvioRel: Number(desvioRel.toFixed(4)),
    // Leitura unica (relativa). A leitura absoluta saiu do JSON de saida.
    conformeRelativo,
    faixaDeVetoU: faixa,
    dentroFaixaVeto,
    peNoChao: Math.abs(medida.minYPose) <= 0.02,
    criterios: { C1_unidade: dentroFaixaVeto && conformeRelativo },
  };
}

function vereditoArvore(medida, contrato, tolerancia) {
  const alvo = contrato.rules.treeHeightU;
  const desvio = Math.abs(medida.alturaPoseU - alvo);
  const desvioRel = desvio / alvo;
  const conformeRelativo = desvioRel <= tolerancia.fracao;
  return {
    alturaAlvoU: alvo,
    desvioAbsU: Number(desvio.toFixed(4)),
    desvioRel: Number(desvioRel.toFixed(4)),
    conformeRelativo,
    criterios: { C2_arvore: conformeRelativo },
  };
}

/** REVISOR-03: o predio passa a JULGAR C1 (footprint) e C4 (altura). */
function vereditoPredio(medida, contrato, predios, tolerancia) {
  const fator = fatorDoPredio(medida.tipo, predios, contrato.buildingHeightFactors);
  if (!fator) {
    return { fator: null, observacao: 'sem fator no contrato para este id/footprint', criterios: {} };
  }
  const desvioAltura = Math.abs(medida.alturaPoseU - fator.alturaU);
  const desvioAlturaRel = desvioAltura / fator.alturaU;
  const desvioLargura = Math.abs(medida.larguraPoseU - fator.tamanho[0]);
  const desvioProfundidade = Math.abs(medida.profundidadePoseU - fator.tamanho[1]);
  const conformidadeFootprint = desvioLargura <= LIMITE_FOOTPRINT_TILES && desvioProfundidade <= LIMITE_FOOTPRINT_TILES;
  const faixaAltura = faixaDeAlturaDePredio(contrato);
  const dentroFaixaAltura = medida.alturaPoseU >= faixaAltura[0] && medida.alturaPoseU <= faixaAltura[1];
  const conformidadeAltura = desvioAlturaRel <= tolerancia.fracao && dentroFaixaAltura;
  return {
    fator,
    desvioAlturaU: Number(desvioAltura.toFixed(4)),
    desvioAlturaRel: Number(desvioAlturaRel.toFixed(4)),
    desvioLarguraTiles: Number(desvioLargura.toFixed(4)),
    desvioProfundidadeTiles: Number(desvioProfundidade.toFixed(4)),
    limiteFootprintTiles: LIMITE_FOOTPRINT_TILES,
    conformidadeFootprint,
    faixaDeAlturaU: faixaAltura,
    dentroFaixaAltura,
    conformidadeAltura,
    alturaCobertaDoFootprint: Number((medida.larguraPoseU / fator.tamanho[0]).toFixed(4)),
    peNoChao: Math.abs(medida.minYPose) <= 0.02,
    criterios: { C3_predio_footprint: conformidadeFootprint, C4_predio_altura: conformidadeAltura },
  };
}

/**
 * C5: item medido por proxy geometrico NAO recebe veredito de paridade — o status
 * e PENDENTE (proxy), nunca 'conforme' nem 'reprovado'. O proxy tem veto PROPRIO:
 * enquanto for o que o jogador ve, tem de respeitar a faixa que ele substitui.
 */
function vereditoProxy(medida, contrato, predios, faixaUnidade) {
  const faixa = medida.caminho === 'predio-proxy' ? faixaDeAlturaDePredio(contrato) : faixaUnidade;
  const dentro = medida.alturaPoseU >= faixa[0] && medida.alturaPoseU <= faixa[1];
  return {
    fator: medida.caminho === 'predio-proxy'
      ? fatorDoPredio(medida.tipo, predios, contrato.buildingHeightFactors)
      : null,
    alturaAlvoDoContratoU: medida.caminho === 'predio-proxy'
      ? contrato.rules.watchtowerHeightU
      : contrato.rules.unitHeightU,
    faixaDoPlaceholderU: faixa,
    alturaMedidaU: Number(medida.alturaPoseU.toFixed(4)),
    dentroDaFaixaDoPlaceholder: dentro,
    vetoDoProxy: dentro
      ? null
      : `placeholder de ${medida.alturaPoseU.toFixed(4)} u fora da faixa ${faixa[0]}-${faixa[1]} u que ele substitui`,
    criterios: {},
  };
}

function statusDoItem(caminho, veredito) {
  if (caminho === 'unidade-proxy' || caminho === 'predio-proxy') return 'PENDENTE (proxy)';
  const criterios = Object.values(veredito.criterios ?? {});
  if (!criterios.length) return 'SEM VEREDITO';
  return criterios.every(Boolean) ? 'CONFORME' : 'REPROVADO';
}

/**
 * O ponto cego do instrumento, MEDIDO e nao estimado: a leitura que o
 * instrumento antigo faria (a caixa em cache do `boundingBox`) contra a leitura
 * da malha deformada (o que o renderizador desenha). Razao = verdade/instrumento:
 * 1,00 = o instrumento via a verdade; 99,52 = o instrumento via 1,00% da verdade.
 */
function pontoCegoDe(medida) {
  const antigo = medida.leituraComCacheU;
  const verdade = medida.alturaPoseU;
  return {
    leituraDoInstrumentoAntigoU: Number(antigo.toFixed(6)),
    leituraDaMalhaDeformadaU: Number(verdade.toFixed(6)),
    razaoVerdadeSobreInstrumentoAntigo: Number((verdade / antigo).toFixed(6)),
    erroRelativoDoInstrumentoAntigo: Number((Math.abs(antigo - verdade) / verdade).toFixed(6)),
    razaoVerdadeSobreInstrumentoCorrigido: 1,
    diferencaCaixaPrePosU: Number(medida.diferencaCaixaPoseU.toFixed(9)),
    caixaPrePosDiferente: medida.diferencaCaixaPoseU > LIMITE_DEFORMACAO_U,
  };
}

async function esperarServidor(url, timeoutMs) {
  const inicio = Date.now();
  for (;;) {
    try { if ((await globalThis.fetch(url)).ok) return true; } catch { /* ainda subindo */ }
    if (Date.now() - inicio > timeoutMs) return false;
    await delay(200);
  }
}

(async () => {
  const contratoCaminho = path.join(RAIZ, 'golden-scene', 'scale.json');
  const cameraCaminho = path.join(RAIZ, 'golden-scene', 'camera.json');
  const contrato = lerJson(contratoCaminho);
  const camera = lerJson(cameraCaminho);
  const predios = lerJson(path.join(RAIZ, 'data', 'buildings.json')).predios;
  const tolerancia = toleranciaDoContrato(contrato);
  const faixaUnidade = faixaDeVetoDoContrato(contrato);
  const commit = git(['rev-parse', 'HEAD']);
  const commitCurto = git(['rev-parse', '--short', 'HEAD']);
  const sujo = git(['status', '--porcelain']);
  console.log(`contrato: golden-scene/scale.json v${contrato.version} (sha256 ${sha256De(contratoCaminho)})`);
  console.log(`camera:   golden-scene/camera.json v${camera.version} (sha256 ${sha256De(cameraCaminho)})`);
  console.log(`commit:   ${commit ?? 'desconhecido'} (${commitCurto ?? '-'})${sujo ? ' [arvore com alteracoes]' : ' [arvore limpa]'}`);
  console.log(`tolerancia: ${tolerancia.modo} (fracao ${tolerancia.fracao} do alvo) — leitura unica`);

  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'pipe' });
  let browser;
  const medicoes = [];
  try {
    if (!await esperarServidor(`${ORIGEM}/tools/MIG-escala.html`, 30000)) throw new Error('vite nao respondeu');
    browser = await chromium.launch({ args: ARGS_DO_NAVEGADOR });
    for (const item of ITENS) {
      const params = new globalThis.URLSearchParams({ tipo: item.tipo, caminho: item.caminho });
      if (item.arquivo) params.set('arquivo', item.arquivo);
      const building = predios.find(p => p.id === item.tipo);
      if (building) { params.set('w', String(building.tamanho[0])); params.set('d', String(building.tamanho[1])); }
      // Um contexto por GLB: limita RAM/VRAM e isola o estado entre itens.
      const context = await browser.newContext({ viewport: { width: 320, height: 240 } });
      const page = await context.newPage();
      const erros = [];
      page.on('pageerror', erro => erros.push(String(erro)));
      page.on('console', msg => { if (msg.type() === 'error') erros.push(msg.text()); });
      await page.goto(`${ORIGEM}/tools/MIG-escala.html?${params.toString()}`);
      await page.waitForFunction(() => globalThis.window.__migEscala || globalThis.window.__migEscalaErro, null, { timeout: 120000 });
      const lido = await page.evaluate(() => ({ medida: globalThis.window.__migEscala, erro: globalThis.window.__migEscalaErro }));
      await context.close();
      if (lido.erro) throw new Error(`${item.tipo}: ${lido.erro}`);
      if (erros.length) throw new Error(`${item.tipo}: erro de console: ${erros.join(' | ')}`);
      const medida = lido.medida;
      const proxy = medida.caminho === 'unidade-proxy' || medida.caminho === 'predio-proxy';
      const veredito = proxy
        ? vereditoProxy(medida, contrato, predios, faixaUnidade)
        : item.grupo === 'predio'
          ? vereditoPredio(medida, contrato, predios, tolerancia)
          : item.grupo === 'arvore'
            ? vereditoArvore(medida, contrato, tolerancia)
            : vereditoUnidade(medida, contrato, tolerancia, faixaUnidade);
      const status = statusDoItem(medida.caminho, veredito);
      const pontoCego = pontoCegoDe(medida);
      medicoes.push({
        grupo: item.grupo,
        ...medida,
        veredito,
        status,
        pontoCego,
      });
      console.log(
        `${item.tipo.padEnd(12)} ${item.caminho.padEnd(20)} altura=${medida.alturaPoseU.toFixed(4)}u  bind=${medida.alturaCaixaU.toFixed(4)}u  `
        + `largura=${medida.larguraPoseU.toFixed(3)}  minY=${medida.minYPose.toFixed(4)}  `
        + `pontoCego=${pontoCego.razaoVerdadeSobreInstrumentoAntigo.toFixed(4)}x  ${status}`,
      );
    }

    const comPose = medicoes.filter(m => m.poseAplicada);
    const semDeformacao = medicoes.filter(m => !m.poseAplicada);
    const comDivergencia = medicoes.filter(m => m.pontoCego.razaoVerdadeSobreInstrumentoAntigo !== 1);
    const comCaixaDiferente = medicoes.filter(m => m.pontoCego.caixaPrePosDiferente);
    const cacheDivergente = medicoes.filter(m => m.leituraComCacheU !== m.alturaPoseU);
    const cacheDivergenteReal = medicoes.filter(m => m.pontoCego.erroRelativoDoInstrumentoAntigo > 1e-6);

    const relatorio = {
      _doc: 'WP-010: altura em mundo medida no runtime do alvo (95-migracao-threejs). Metodo: MALHA DEFORMADA (o cache de boundingBox do SkinnedMesh e invalidado antes de cada remedida — o three 0.180 nunca invalida), sobre os caminhos reais de game.ts:111, pose de parada de game.ts:113 (idle em t=0), um contexto de navegador por GLB, sem WebGLRenderer.',
      medido_em: new Date().toISOString(),
      commit,
      commit_curto: commitCurto,
      arvore: sujo ? sujo.split('\n').filter(Boolean) : [],
      instrumento: {
        arquivo: 'tools/MIG-runtime-escala.js',
        metodo: 'malha deformada (cache de boundingBox invalidado antes de remedir)',
        medicaoDaCaixaEmCache: 'leituraComCacheU por item (o que o instrumento anterior reportava)',
        argsDoNavegador: ARGS_DO_NAVEGADOR,
        ambiente: process.env.MIG_ESCALA_AMBIENTE ?? null,
      },
      contrato: {
        caminho: 'golden-scene/scale.json',
        versao: contrato.version,
        sha256: sha256De(contratoCaminho),
        autor: contrato.author ?? null,
      },
      contrato_camera: {
        caminho: 'golden-scene/camera.json',
        versao: camera.version,
        sha256: sha256De(cameraCaminho),
        centroideDaVila: camera.framing?.villageCentreTiles ?? null,
      },
      tolerancia: {
        modo: tolerancia.modo,
        fracao: tolerancia.fracao,
        unidade: contrato.rules.unitHeightToleranceUnit ?? null,
        nota: 'leitura unica: o dono do contrato fixou a relativa. A leitura absoluta nao e emitida.',
      },
      unidades: {
        alturaAlvoU: contrato.rules.unitHeightU,
        faixaDeVetoU: faixaUnidade,
        nota: 'alturaPoseU e a MALHA DEFORMADA (o que o jogador ve); alturaCaixaU e a caixa de bind (a base da normalizacao), remedida sem cache.',
      },
      predios: {
        faixaDeAlturaU: faixaDeAlturaDePredio(contrato),
        limiteFootprintTiles: LIMITE_FOOTPRINT_TILES,
        regraFootprintDoContrato: contrato.rules.buildingFootprint ?? null,
      },
      pontoCego: {
        metodo: 'razao = altura da malha deformada / altura lida pelo instrumento com a caixa em cache. 1,00 = o instrumento antigo via a verdade.',
        razaoMaxima: Math.max(...medicoes.map(m => m.pontoCego.razaoVerdadeSobreInstrumentoAntigo)),
        erroRelativoMaximoDoInstrumentoAntigo: Math.max(...medicoes.map(m => m.pontoCego.erroRelativoDoInstrumentoAntigo)),
        limiteDeDeformacaoU: LIMITE_DEFORMACAO_U,
        itensComDivergencia: comDivergencia.map(m => m.tipo),
        itensComDeformacaoPossivel: comPose.map(m => m.tipo),
        itensComCaixaPrePosDiferente: comCaixaDiferente.map(m => m.tipo),
        itensSemDeformacaoPossivel: semDeformacao.map(m => m.tipo),
        itensEmQueALeituraEmCacheDivergente: cacheDivergente.map(m => m.tipo),
        itensComDivergenciaAcimaDoRuido: cacheDivergenteReal.map(m => m.tipo),
        nota: 'A caixa de bind e a caixa posada so diferem onde a POSE de fato deforma a caixa — e o que o instrumento anterior nao via, porque lia a mesma caixa em cache nas duas leituras. Onde nao ha deformacao (sem esqueleto e sem clip) a igualdade e o resultado correto, nao assinatura de cache.',
      },
      medicoes,
    };
    const json = JSON.stringify(relatorio, null, 2) + '\n';
    fs.mkdirSync(path.dirname(ARTEFATO), { recursive: true });
    fs.writeFileSync(ARTEFATO, json);
    // Ponteiro (nao copia): o dono do artefato e o repo.
    fs.mkdirSync(path.dirname(PONTEIRO), { recursive: true });
    fs.writeFileSync(PONTEIRO, JSON.stringify({
      _doc: 'PONTEIRO, nao copia: o dono unico do artefato de medicao de escala e 95-migracao-threejs/30-build/medicoes/MEDICAO-ESCALA.json (REVISOR-09).',
      artefato: '../../95-migracao-threejs/30-build/medicoes/MEDICAO-ESCALA.json',
      commit,
      medido_em: relatorio.medido_em,
      sha256: crypto.createHash('sha256').update(json).digest('hex').toUpperCase(),
    }, null, 2) + '\n');
    console.log(`\nponto cego: razao maxima ${relatorio.pontoCego.razaoMaxima.toFixed(4)}x (erro max do instrumento antigo `
      + `${(relatorio.pontoCego.erroRelativoMaximoDoInstrumentoAntigo * 100).toFixed(2)} %) · `
      + `${relatorio.pontoCego.itensComCaixaPrePosDiferente.length}/${medicoes.length} itens com caixa de bind diferente da posada `
      + `(${relatorio.pontoCego.itensComDeformacaoPossivel.length} itens com deformacao possivel)`);
    console.log(`itens com caixa diferente: ${relatorio.pontoCego.itensComCaixaPrePosDiferente.join(', ') || '(nenhum)'}`);
    console.log(`itens sem deformacao possivel: ${relatorio.pontoCego.itensSemDeformacaoPossivel.join(', ') || '(nenhum)'}`);
    console.log(`divergencia real da leitura em cache (acima do ruido de 1e-6): `
      + (cacheDivergenteReal.map(m => `${m.tipo} ${m.leituraComCacheU.toFixed(4)}u -> ${m.alturaPoseU.toFixed(4)}u`).join(' | ') || '(nenhuma)'));
    console.log(`JSON (dono): ${ARTEFATO}`);
    console.log(`JSON (ponteiro): ${PONTEIRO}`);
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
