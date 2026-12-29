// K-TELA-ACABAMENTO-DA-MESA — o texto de quem esta parado concorda com o numero. O resto do aceite e de tela: tools/sertao/mesa-que-abre.mjs.
import { expect, it } from 'vitest';
import { textoDosOciosos } from '../../src/ui/estatisticas';

it('um parado, dois parados, e ninguem parado nao diz nada', () => {
  expect([null, 0, 1, 2, 17].map(textoDosOciosos)).toEqual(['', '', '1 parado', '2 parados', '17 parados']);
});
