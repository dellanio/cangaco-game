// O sorteio fixo do desenho: a mesma celula da sempre o mesmo numero. Nada de estado, e a simulacao nao o le.
/** Um numero fixo da celula, de 0 a 1: sempre a mesma planta no mesmo lugar. */
export function daCelula(gx: number, gz: number, sal: number): number {
  let h = Math.imul(gx + 1, 0x9e3779b1) ^ Math.imul(gz + 1, 0x85ebca6b) ^ Math.imul(sal + 1, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
