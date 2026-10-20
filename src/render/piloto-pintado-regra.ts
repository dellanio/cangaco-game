/** Parametro exclusivo da previa visual, sem efeito sobre a partida. */
export function pilotoPintado(busca: string): boolean {
  return new URLSearchParams(busca).get('arte') === 'pintada';
}
