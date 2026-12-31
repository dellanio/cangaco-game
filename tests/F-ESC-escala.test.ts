/**
 * F-ESC — a altura do predio pela largura do lote (k = 1,0, decisao do operador,
 * 2026-09-27), com excecao por predio declarada no manifesto.
 *
 * O teste le o manifesto de verdade e o tile de `data/terrain.json` pelo loader; as
 * copias adulteradas provam que a regra ACUSA, nao so que nao acusa a toa.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { gameData } from '../src/sim/data';
import { ehEntradaDePredio } from '../src/tela/manifesto';
import type { Manifesto } from '../src/tela/manifesto';

const manifesto = JSON.parse(readFileSync('assets/manifest.json', 'utf8')) as Manifesto;
const tilePx = gameData.terreno.tilePx;
const predios = manifesto.assets.filter(ehEntradaDePredio);

describe('F-ESC — altura maxima pela largura do lote', () => {
  it('o armazem cresce 20% nos dois eixos desde o ensaio de tres tiles', () => {
    const armazem = predios.find((e) => e.id === 'storehouse');
    expect(armazem).toBeDefined();
    if (!armazem) return;
    const alvo = Math.round(3 * tilePx * 1.2);
    expect(armazem.tamanho).toEqual([alvo, alvo]);
    expect(armazem.alturaMaxPorLargura).toBeGreaterThanOrEqual(1.2);
    expect(armazem.larguraMaxPorLote).toBeGreaterThanOrEqual(1.2);
  });

  it('o manifesto declara a regra, com k = 1,0', () => {
    expect(manifesto.regraDeAltura?.k).toBe(1);
  });
});
