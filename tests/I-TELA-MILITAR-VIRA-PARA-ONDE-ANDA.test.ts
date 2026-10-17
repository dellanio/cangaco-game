// I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA (aceite 1) — o militar com passo olha na direcao do passo, qualquer que seja a
// direcao da sim; sem passo, na da sim; o civil nao muda.
import { describe, expect, it } from 'vitest';
import { alvoDaDirecao } from '../src/render/direcao-de-unidade';
import { DIRECOES, direcaoDoPasso } from '../src/render/manifesto';

const PASSOS: readonly (readonly [number, number])[] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

describe('I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA', () => {
  it('andando, o militar olha na direcao do passo, em todo par (direcao da sim, passo)', () => {
    for (const tipo of ['militia', 'knight', 'bowman']) for (let d = 0; d < 8; d++) for (const [dx, dy] of PASSOS) {
      expect(alvoDaDirecao(tipo, d, dx, dy, 8), `${tipo} sim=${d} passo=${dx},${dy}`).toBe(direcaoDoPasso(dx, dy, 8));
    }
  });

  it('parado, o militar olha na direcao da sim', () => {
    for (const [d, nome] of DIRECOES.entries()) expect(alvoDaDirecao('militia', d, 0, 0, 8)).toBe(nome);
  });

  it('a cabra virada para o sul que anda para o norte olha para o norte (o caso do operador)', () => {
    expect(alvoDaDirecao('militia', 4, 0, -1, 8)).toBe('n');
  });

  it('o civil continua pelo passo, e sem passo nao tem direcao', () => {
    expect(alvoDaDirecao('serf', 0, 1, 1, 8)).toBe('se');
    expect(alvoDaDirecao('serf', 0, 0, 0, 8)).toBeNull();
  });
});
