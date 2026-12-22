// Nivel de detalhe pelo tamanho na tela, com folga na volta: a camera e ortografica, entao todo exemplar de uma familia
// mede o mesmo em pixels e o nivel e um so por familia.
export interface Degraus { readonly medio: number; readonly longe: number }

/** `px`: altura da peca na tela. Desce ao cruzar o degrau; so volta 12% acima dele. */
export function nivelDeDetalhe(px: number, atual: number, d: Degraus): number {
  const volta = 1.12;
  if (atual <= 0) return px < d.longe ? 2 : px < d.medio ? 1 : 0;
  if (atual === 1) return px < d.longe ? 2 : px >= d.medio * volta ? 0 : 1;
  return px >= d.medio * volta ? 0 : px >= d.longe * volta ? 1 : 2;
}
export const DEGRAUS = { pessoa: { medio: 36, longe: 18 }, predio: { medio: 150, longe: 72 }, arvore: { medio: 64, longe: 24 } } as const;
