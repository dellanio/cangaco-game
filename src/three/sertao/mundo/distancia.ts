// Distancia ate a mancha mais proxima, numa grade regular: margem de agua, pe de serra, beira de rua.

/** Para cada no da grade, a distancia (em nos) ate o no marcado mais perto, ate `teto`. Duas passadas de chanfro 5x5. */
export function distanciaAte(marcado: (i: number) => boolean, largura: number, altura: number, teto: number): Float32Array {
  const d = new Float32Array(largura * altura);
  for (let i = 0; i < d.length; i += 1) d[i] = marcado(i) ? 0 : teto;
  const A = 1; const B = Math.SQRT2; const C = Math.hypot(2, 1);
  const vizinhos: readonly (readonly [number, number, number])[] = [[-1, 0, A], [0, -1, A], [-1, -1, B], [1, -1, B], [-2, -1, C], [2, -1, C], [-1, -2, C], [1, -2, C]];
  for (const sinal of [1, -1]) {
    for (let k = 0; k < d.length; k += 1) {
      const i = sinal === 1 ? k : d.length - 1 - k;
      const x = i % largura; const y = (i - x) / largura;
      let menor = d[i]!;
      for (const [dx, dy, custo] of vizinhos) {
        const vx = x + dx * sinal; const vy = y + dy * sinal;
        if (vx < 0 || vy < 0 || vx >= largura || vy >= altura) continue;
        const v = d[vy * largura + vx]! + custo;
        if (v < menor) menor = v;
      }
      d[i] = menor;
    }
  }
  return d;
}

/** Positiva fora da mancha e negativa dentro, zero na borda entre os dois. */
export function distanciaComSinal(dentro: Uint8Array, largura: number, altura: number, teto: number): Float32Array {
  const fora = distanciaAte((i) => dentro[i] === 1, largura, altura, teto);
  const miolo = distanciaAte((i) => dentro[i] !== 1, largura, altura, teto);
  for (let i = 0; i < fora.length; i += 1) fora[i] = dentro[i] === 1 ? 0.5 - miolo[i]! : fora[i]! - 0.5;
  return fora;
}

export const suave = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
