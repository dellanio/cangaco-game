/**
 * I-TELA-VENTO-SO-NA-COPA (aceite 1) — na arte real: a copa do juazeiro tem os pixels verdes e nao o tronco, o pivo fica
 * na base da copa; a arvore seca nao tem copa; e so as especies de copa balancam (os cactos sao rigidos).
 */

import { describe, expect, it } from 'vitest';

import vento from '../data/vento.json';

describe('I-TELA-VENTO-SO-NA-COPA', () => {
  it('so o juazeiro balanca a copa; os cactos e a macambira nao', () => {
    expect(vento.copaQueBalanca).toEqual(['presente']);
    for (const cacto of ['mandacaru', 'facheiro', 'xique-xique', 'macambira']) expect(vento.copaQueBalanca).not.toContain(cacto);
  });
});
