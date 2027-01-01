import { daCelula } from '../nucleo/sorteio';

/** Variação de desenho ancorada na raiz. A mesma árvore tem o mesmo porte
 * nas três malhas, mesmo depois de descarregar e reconstruir o canteiro. */
export function porteDaSeca(x: number, z: number) {
  const idade = daCelula(x, z, 88);
  const lado = daCelula(x, z, 89);
  const angulo = daCelula(x, z, 90) * Math.PI * 2;
  const mancha = daCelula(Math.floor(x / 4), Math.floor(z / 4), 91);
  return {
    escala: 0.68 + 0.58 * idade,
    abertura: 0.62 + 0.85 * lado,
    moita: daCelula(x, z, 92) < 0.16 + 0.60 * mancha,
    dx: 0.31 * Math.cos(angulo), dz: 0.31 * Math.sin(angulo),
  };
}
