import { expect, it } from 'vitest';
import { andar, nascer } from '../../src/three/sertao/gente/corpo';
import { acervoDoDisco } from './apoio';

it('suaviza a curva da montaria e conserva o giro no passo do golpe', () => {
  const clipes = acervoDoDisco().poses.montado.clipes;
  const parado = { clipe: null, recarga: null, x: 0, z: 0, giro: 0, carga: null, ferramenta: true };
  const corpo = nascer('u1', 'scout', 1, 'montado', 'monta', parado, clipes);
  const alvo = { ...parado, giro: Math.PI, clipe: 'atacar' };
  andar(corpo, { ...alvo, recarga: 0 }, clipes, 10, false);
  expect(corpo.g1).toBeCloseTo(Math.PI / 6);
  andar(corpo, { ...alvo, recarga: 10 }, clipes, 10, false);
  expect(corpo.g1 - corpo.g0).toBeCloseTo(Math.PI / 4);
  expect(corpo.desdeOGolpe).toBe(0);
});
