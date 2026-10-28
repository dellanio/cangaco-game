/** WP-009 — medicao da escala relativa no runtime.
 *
 * Sobe o Vite do alvo, mede a altura em mundo de cada caminho de escala de
 * `src/three/game.ts:111` (uma unidade por caminho + predios) e confronta o
 * resultado com o contrato `golden-scene/scale.json`.
 *
 * Nao e o jogo: nenhum estado de partida e lido, nenhum asset e alterado.
 * Uso: node tools/MIG-runtime-escala.js
 */
const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const RAIZ = path.resolve(__dirname, '..');
const SAIDA = path.join(RAIZ, '..', '40-verificacao', 'migracao', 'escala');
const PORTA = Number(process.env.MIG_ESCALA_PORTA ?? 5204);
const ORIGEM = `http://127.0.0.1:${PORTA}`;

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

/** Casa o id do dado com a chave do contrato (que usa nome em portugues). */
function fatorDoPredio(id, predios, fatores) {
  const building = predios.find(p => p.id === id);
  if (!building) return null;
  const nome = semAcento(building.nome);
  const prefixo = `${building.tamanho[0]}x${building.tamanho[1]}_`;
  for (const [chave, valor] of Object.entries(fatores)) {
    if (!chave.startsWith(prefixo)) continue;
    if (!chave.includes(nome)) continue;
    return { chave, footprint: valor.footprint, fator: valor.factor, alturaU: valor.alturaU, tamanho: building.tamanho };
  }
  return null;
}

function vereditoUnidade(medida, contrato) {
  const alvo = contrato.rules.unitHeightU;
  const tolerancia = contrato.rules.unitHeightTolerance;
  const desvio = Math.abs(medida.alturaPoseU - alvo);
  return {
    alturaAlvoU: alvo,
    desvioAbsU: Number(desvio.toFixed(4)),
    desvioRel: Number((desvio / alvo).toFixed(4)),
    // A tolerancia do contrato e ambigua: `unitHeightTolerance: 0.05` ao lado de
    // `unitHeightU: 0.85` le como 0,05 u, e ART-CONTRACT R6 fala "<= 5 %". As duas
    // leituras sao reportadas; o veredito final e do gate, nao do Builder.
    conformeAbsoluto: desvio <= tolerancia,
    conformeRelativo: desvio / alvo <= tolerancia,
    dentroFaixaVeto: medida.alturaPoseU >= 0.8 && medida.alturaPoseU <= 0.9,
    peNoChao: Math.abs(medida.minYPose) <= 0.02,
  };
}

function vereditoPredio(medida, contrato, predios) {
  const fator = fatorDoPredio(medida.tipo, predios, contrato.buildingHeightFactors);
  const tolerancia = contrato.rules.unitHeightTolerance;
  if (!fator) return { fator: null, observacao: 'sem fator no contrato para este id/footprint' };
  const desvioAltura = Math.abs(medida.alturaPoseU - fator.alturaU);
  const desvioLargura = Math.abs(medida.larguraPoseU - fator.tamanho[0]);
  const desvioProfundidade = Math.abs(medida.profundidadePoseU - fator.tamanho[1]);
  return {
    fator,
    desvioAlturaU: Number(desvioAltura.toFixed(4)),
    desvioAlturaRel: Number((desvioAltura / fator.alturaU).toFixed(4)),
    desvioLarguraTiles: Number(desvioLargura.toFixed(4)),
    desvioProfundidadeTiles: Number(desvioProfundidade.toFixed(4)),
    conformeAbsoluto: desvioAltura <= tolerancia,
    conformeRelativo: desvioAltura / fator.alturaU <= tolerancia,
    alturaCobertaDoFootprint: Number((medida.larguraPoseU / fator.tamanho[0]).toFixed(4)),
    peNoChao: Math.abs(medida.minYPose) <= 0.02,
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
  const contrato = lerJson(path.join(RAIZ, 'golden-scene', 'scale.json'));
  const predios = lerJson(path.join(RAIZ, 'data', 'buildings.json')).predios;
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'pipe' });
  let browser;
  const medicoes = [];
  try {
    if (!await esperarServidor(`${ORIGEM}/tools/MIG-escala.html`, 30000)) throw new Error('vite nao respondeu');
    browser = await chromium.launch();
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
      const veredito = item.grupo === 'predio'
        ? vereditoPredio(medida, contrato, predios)
        : item.grupo === 'arvore'
          ? {
              alturaAlvoU: contrato.rules.treeHeightU,
              conformeAbsoluto: Math.abs(medida.alturaPoseU - contrato.rules.treeHeightU) <= contrato.rules.unitHeightTolerance,
              conformeRelativo: Math.abs(medida.alturaPoseU - contrato.rules.treeHeightU) / contrato.rules.treeHeightU <= contrato.rules.unitHeightTolerance,
            }
          : vereditoUnidade(medida, contrato);
      medicoes.push({ grupo: item.grupo, ...medida, veredito });
      console.log(`${item.tipo.padEnd(12)} ${item.caminho.padEnd(20)} altura=${medida.alturaPoseU.toFixed(4)}u  caixa=${medida.alturaCaixaU.toFixed(4)}u  largura=${medida.larguraPoseU.toFixed(3)}  minY=${medida.minYPose.toFixed(4)}`);
    }
    const relatorio = {
      _doc: 'WP-009: altura em mundo medida no runtime do alvo (95-migracao-threejs). Metodo: Box3 sobre os caminhos reais de game.ts:111, pose de parada de game.ts:113 (idle em t=0), um contexto de navegador por GLB, sem WebGLRenderer.',
      medido_em: new Date().toISOString(),
      commit: process.env.MIG_ESCALA_COMMIT ?? null,
      contrato: 'golden-scene/scale.json',
      tolerancia: contrato.rules.unitHeightTolerance,
      unidades: {
        alturaAlvoU: contrato.rules.unitHeightU,
        faixaDeVetoU: [0.8, 0.9],
        nota: 'alturaPoseU e o que o jogador ve; alturaCaixaU e a base da normalizacao (antes da pose).',
      },
      medicoes,
    };
    fs.mkdirSync(SAIDA, { recursive: true });
    fs.writeFileSync(path.join(SAIDA, 'MEDICAO-ESCALA.json'), JSON.stringify(relatorio, null, 2) + '\n');
    console.log(`\nJSON: ${path.join(SAIDA, 'MEDICAO-ESCALA.json')}`);
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
