/**
 * K-COMBATE-FECHO-DA-BATALHA — as batalhas chegam ao fim, e nenhum bando trava com ordem que da para cumprir.
 * Aceite no BUILD_PLAN.md (Fase K, bloco B2). A de 150 por lado esta em `K-COMBATE-FECHO-DA-BATALHA-GRANDE.longo.test.ts`.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { lutarAteOFim, MISTURADA, TETO_PARADO, tropasFrenteAFrente, type Fecho } from './helpers/batalha-ate-o-fim';
import { gravarEvidencia } from './helpers/evidence';

const TETO = 6_000;
const casos: readonly (readonly [string, number, readonly string[]])[] = [
  ['20 cabras', 20, ['militia']], ['20 bodoqueiros', 20, ['bowman']], ['20 aguilhadeiros', 20, ['lance_carrier']], ['20 vaqueiros', 20, ['scout']],
  ['20 misturados', 20, MISTURADA], ['60 cabras', 60, ['militia']], ['60 misturados', 60, MISTURADA],
];

describe('K-COMBATE-FECHO-DA-BATALHA — a luta tem fim', () => {
  const evidencia: Record<string, Fecho> = {};
  afterAll(() => { gravarEvidencia('K-COMBATE-FECHO-DA-BATALHA', evidencia); });

  it.each(casos)('%s de cada lado: um lado acaba, sem bando travado', (nome, porLado, tipos) => {
    const fim = lutarAteOFim(tropasFrenteAFrente(porLado, tipos), TETO);
    evidencia[nome] = fim;
    expect(Math.min(...fim.vivos), `sobraram ${fim.vivos.join(' e ')} em ${fim.passos} passos`).toBe(0);
    expect(fim.maisParado.passos, fim.maisParado.quem).toBeLessThanOrEqual(TETO_PARADO);
    expect(fim.recusas).toEqual({});
  }, 60_000);
});
