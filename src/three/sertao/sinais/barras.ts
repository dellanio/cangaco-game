/** Retângulos em pixels CSS, centrados no ponto indicado. */
export interface Reserva { x: number; y: number; rx: number; ry: number }

/** Procurar o vão mais próximo na vertical, mantendo o alinhamento do
 * soldado. Entre duas opções iguais, preferir o lado de cima do chapéu.
 * As reservas de outras barras são obrigatórias, as abas são secundárias. */
export function separarBarra(b: Reserva, ocupadas: readonly Reserva[], abas: readonly Reserva[], altura: number, limite = b.ry * 4 + 4): number {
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
    if (Number.isFinite(melhor) && (!respeitar || Math.abs(melhor - origem) <= limite)) return melhor;
  }
  // Uma coluna completamente cheia ainda recebe todas as indicações.
  return origem;
}

/** Avalia a coluna do soldado e três pares de vãos laterais. O traço
 * volta à âncora real. Uma barra nunca cede sua vaga a outra. */
export function encaixarVida(b: Reserva, ocupadas: readonly Reserva[], corpos: readonly Reserva[], largura: number, altura: number): Reserva {
  let melhor = { ...b, y: separarBarra(b, ocupadas, corpos, altura) };
  let custo = Infinity;
  for (const lado of [0, -1, 1, -2, 2, -3, 3]) {
    const x = Math.max(b.rx + 1, Math.min(largura - b.rx - 1, b.x + lado * (b.rx + 2)));
    const y = separarBarra({ ...b, x }, ocupadas, corpos, altura, 3 * b.rx);
    const distancia = Math.abs(x - b.x) * 1.05 + Math.abs(y - b.y);
    if (distancia >= custo) continue;
    const cruza = (o: Reserva) => Math.abs(o.x - x) < o.rx + b.rx && Math.abs(o.y - y) < o.ry + b.ry;
    if (ocupadas.some(cruza)) continue;
    const valor = distancia + (corpos.some(cruza) ? 5 * b.rx : 0);
    if (valor < custo) { melhor = { ...b, x, y }; custo = valor; }
    if (custo === 0) break;
  }
  return melhor;
}
