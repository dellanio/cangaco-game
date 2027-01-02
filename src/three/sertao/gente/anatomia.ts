// Comprimento relativo das pernas e do tronco, largura da cintura e dos ombros.
// Índice independente do corte de roupa. O pé e a canela mantêm a escala do clipe.
export const proporcoes = [
  [0.79, 0.92, 1.32, 1.16],
  [1.24, 1.08, 0.79, 0.89],
  [0.97, 1.12, 0.88, 1.32],
  [1.10, 0.91, 1.10, 0.96],
  [0.89, 1.02, 0.88, 0.86],
  [1.04, 1.10, 1.14, 1.17],
] as const;

export function anatomiaDe(acaso: number): number {
  return Math.floor(acaso * proporcoes.length) % proporcoes.length;
}

export const tabelaAnatomica = proporcoes.map(p => 'vec4(' + p.map(x => x.toFixed(2)).join(', ') + ')').join(', ');
