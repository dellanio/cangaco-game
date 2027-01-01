/** Retângulos em pixels CSS, centrados no ponto indicado. */
export interface Reserva { x: number; y: number; rx: number; ry: number }

/** Procurar o vão mais próximo na vertical, mantendo o alinhamento do
 * soldado. Entre duas opções iguais, preferir o lado de cima do chapéu.
 * As reservas de outras barras são obrigatórias, as abas são secundárias. */
export function separarBarra(b: Reserva, ocupadas: readonly Reserva[], abas: readonly Reserva[], altura: number): number {
  const min = b.ry + 1, max = altura - min;
  const origem = Math.max(min, Math.min(max, b.y));
  function vaga(sentido: number, respeitarAbas: boolean): number {
    let y = origem;
    for (;;) {
      const anterior = y;
      for (const outra of ocupadas) {
        if (Math.abs(outra.x - b.x) >= outra.rx + b.rx + 1) continue;
        const raio = outra.ry + b.ry + 1.5;
        if (Math.abs(outra.y - y) < raio - 0.001) y = outra.y + sentido * raio;
      }
      if (respeitarAbas) {
        for (const aba of abas) {
          if (Math.abs(aba.x - b.x) >= aba.rx + b.rx) continue;
          const raio = aba.ry + b.ry + 1;
          if (Math.abs(aba.y - y) < raio - 0.001) y = aba.y + sentido * raio;
        }
      }
      if (y < min || y > max) return Infinity;
      if (anterior === y) return y;
    }
  }
  for (const respeitar of [true, false]) {
    const cima = vaga(-1, respeitar), baixo = vaga(1, respeitar);
    const melhor = Math.abs(cima - origem) <= Math.abs(baixo - origem) ? cima : baixo;
    // Não atravessar uma fileira inteira só para desviar de uma aba.
    if (Number.isFinite(melhor) && (!respeitar || Math.abs(melhor - origem) <= b.ry * 4 + 4)) return melhor;
  }
  // Uma coluna completamente cheia ainda recebe todas as indicações.
  return origem;
}
