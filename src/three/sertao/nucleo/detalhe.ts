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
/** `multidao`: com tanta gente na tela, o detalhe de perto some na massa e o quadro nao cabe no orcamento; so de muito perto ele volta. */
export const DEGRAUS = { pessoa: { medio: 36, longe: 18 }, multidao: { medio: 64, longe: 18 }, predio: { medio: 150, longe: 72 }, arvore: { medio: 64, longe: 24 } } as const;
/** Quanta gente na vista vira multidao, e com quanta ela deixa de ser: a folga impede a troca de ficar indo e voltando. */
export const MULTIDAO = { entra: 360, sai: 300 } as const;
export const ehMultidao = (quantos: number, era: boolean): boolean => (era ? quantos > MULTIDAO.sai : quantos > MULTIDAO.entra);
