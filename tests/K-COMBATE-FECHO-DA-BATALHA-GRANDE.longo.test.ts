/**
 * K-COMBATE-FECHO-DA-BATALHA — 150 de cada lado, iguais e misturados: a luta tem fim, e nenhum bando trava.
 * Aceite no BUILD_PLAN.md (Fase K, bloco B2). As menores estao em `K-COMBATE-FECHO-DA-BATALHA.test.ts`.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { lutarAteOFim, MISTURADA, TETO_PARADO, tropasFrenteAFrente, type Fecho } from './helpers/batalha-ate-o-fim';
import { gravarEvidencia } from './helpers/evidence';

describe('K-COMBATE-FECHO-DA-BATALHA — 150 de cada lado', () => {
  const evidencia: Record<string, Fecho> = {};
  afterAll(() => { gravarEvidencia('K-COMBATE-FECHO-DA-BATALHA-GRANDE', evidencia); });

  it.each([['150 cabras', ['militia']], ['150 misturados', MISTURADA]] as const)('%s de cada lado: um lado acaba, sem bando travado', (nome, tipos) => {
    const fim = lutarAteOFim(tropasFrenteAFrente(150, tipos), 9_000);
    evidencia[nome] = fim;
    expect(Math.min(...fim.vivos), `sobraram ${fim.vivos.join(' e ')} em ${fim.passos} passos`).toBe(0);
    expect(fim.maisParado.passos, fim.maisParado.quem).toBeLessThanOrEqual(TETO_PARADO);
    expect(fim.recusas).toEqual({});
  }, 180_000);
});
