// K-MOVIMENTO-INDICE-POR-TILE — `node tools/sertao/comparar-sim.mjs <base.json> <agora.json> <saida.json>`: poe lado a lado duas
// corridas de medir-sim.mjs. Conta os hashes iguais e diferentes, passo a passo, e compara a mediana com a meta do B1.
// Sai 1 se houver hash diferente ou faltando; o tempo e evidencia da corrida e nunca reprova (CLAUDE.md §8).
import { readFileSync, writeFileSync } from 'node:fs';

/** Meta do §5 do pedido, em ms por passo. */
const METAS = { 'mista-300': 8, 'mista-600': 20, 'mista-1000': 45 };

const [arquivoDaBase, arquivoDeAgora, saida] = process.argv.slice(2);
if (saida === undefined) { console.error('uso: comparar-sim.mjs <base.json> <agora.json> <saida.json>'); process.exit(2); }
const base = JSON.parse(readFileSync(arquivoDaBase, 'utf8'));
const agora = JSON.parse(readFileSync(arquivoDeAgora, 'utf8'));
let iguais = 0;
const diferentes = [];
const custo = {};
for (const [caso, antes] of Object.entries(base.casos)) {
  const depois = agora.casos[caso];
  const doPasso = new Map(depois?.hashes ?? []);
  for (const [passo, hash] of antes.hashes) {
    if (doPasso.get(passo) === hash) iguais += 1; else diferentes.push(`${caso}@${passo}`);
  }
  // as gravacoes guardam so os hashes, sem custo
  if (antes.msPorPasso === undefined || depois?.msPorPasso === undefined) continue;
  const meta = METAS[caso];
  custo[caso] = {
    antes: antes.msPorPasso, depois: depois.msPorPasso, vezes: Math.round((antes.msPorPasso.mediana / depois.msPorPasso.mediana) * 10) / 10,
    ...(meta === undefined ? {} : { meta, naMeta: depois.msPorPasso.mediana <= meta }),
  };
}
const metas = Object.keys(METAS).every((c) => custo[c]?.naMeta === true);
writeFileSync(saida, `${JSON.stringify({ base: arquivoDaBase, agora: arquivoDeAgora, casos: Object.keys(base.casos).length, hashesIguais: iguais, hashesDiferentes: diferentes.length, diferentes, metasCumpridas: metas, custo }, null, 2)}\n`);
console.log(`${iguais} hashes iguais, ${diferentes.length} diferentes; metas ${metas ? 'cumpridas' : 'NAO cumpridas'}`);
process.exit(diferentes.length === 0 ? 0 : 1);
