import { describe, expect, it } from 'vitest';

import carga from '../data/carga-nas-maos.json';

describe('G-TELA-ESTOQUE-SEM-PLACA — o icone do estoque sem placa escura, 20% maior', () => {
  it('a escala do dado e 1,2', () => {
    expect(carga.escalaDoIconeNaPilha).toBe(1.2);
  });
});
