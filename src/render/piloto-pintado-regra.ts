/** Parametro exclusivo da previa visual, sem efeito sobre a partida. */
/**
 * HARNESS de roteiro, como `?semNevoa`: `?arte=antiga` nao registra o conjunto pintado padrao
 * (I-TELA-VISUAL-PINTADO-PADRAO) e o jogo desenha a arte anterior. E o controle dos roteiros que comparam.
 */
export function arteAntiga(busca: string): boolean {
  return new URLSearchParams(busca).get('arte') === 'antiga';
}
export function pilotoPintado(busca: string): boolean {
  return new URLSearchParams(busca).get('arte') === 'pintada';
}
