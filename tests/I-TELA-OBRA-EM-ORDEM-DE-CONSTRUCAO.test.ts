/**
 * I-TELA-OBRA-EM-ORDEM-DE-CONSTRUCAO (aceite 1) — na arte real da cabana do lenhador: a fundacao antes dos pilares, os
 * pilares antes das vigas, o pilar de baixo para cima, o transparente nunca, e a camada completa do chao para cima.
 */

import { describe, expect, it } from 'vitest';

import dados from '../data/obra-revelacao.json';

describe('o acabamento da cabana do lenhador', () => {
  it('so a cabana do lenhador entra na ordem de construcao, por ora', () => {
    expect(dados.ordemDeConstrucao).toEqual(['woodcutters']);
  });
});
