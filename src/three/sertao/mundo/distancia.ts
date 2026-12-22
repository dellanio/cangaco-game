// Distancia ate a mancha mais proxima, numa grade regular: margem de agua, pe de serra, beira de rua.

/** Para cada no da grade, a distancia (em nos) ate o no marcado mais perto, ate `teto`. Duas passadas de chanfro 5x5. */
export function distanciaAte(marcado: (i: number) => boolean, largura: number, altura: number, teto: number): Float32Array {
  // moldura de dois nos com o teto: a passada nao precisa perguntar se o vizinho existe
  const l = largura + 4;
  const g = new Float32Array(l * (altura + 4)).fill(teto);
  for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) if (marcado(z * largura + x)) g[(z + 2) * l + x + 2] = 0;
  const B = Math.SQRT2; const C = Math.hypot(2, 1);
  for (const s of [1, -1]) {
    const reto = s; const cima = s * l; const cima2 = s * 2 * l;
    for (let n = 0; n < largura * altura; n += 1) {
      const k = s === 1 ? n : largura * altura - 1 - n;
      const i = (Math.floor(k / largura) + 2) * l + (k % largura) + 2;
      let m = g[i]!;
      if (m === 0) continue;
      m = Math.min(m, g[i - reto]! + 1, g[i - cima]! + 1, g[i - cima - reto]! + B, g[i - cima + reto]! + B,
        g[i - cima - 2 * reto]! + C, g[i - cima + 2 * reto]! + C, g[i - cima2 - reto]! + C, g[i - cima2 + reto]! + C);
      g[i] = m;
    }
  }
  const d = new Float32Array(largura * altura);
  for (let z = 0; z < altura; z += 1) d.set(g.subarray((z + 2) * l + 2, (z + 2) * l + 2 + largura), z * largura);
  return d;
}

/** Positiva fora da mancha e negativa dentro, zero na borda entre os dois. */
export function distanciaComSinal(dentro: Uint8Array, largura: number, altura: number, teto: number): Float32Array {
  const fora = distanciaAte((i) => dentro[i] === 1, largura, altura, teto);
  const miolo = distanciaAte((i) => dentro[i] !== 1, largura, altura, teto);
  for (let i = 0; i < fora.length; i += 1) fora[i] = dentro[i] === 1 ? 0.5 - miolo[i]! : fora[i]! - 0.5;
  return fora;
}

/** A media em volta de cada no, em duas voltas de janela: a distancia a uma mancha em degraus sai riscada em leque, e isto apaga o leque. */
export function borrar(campo: Float32Array, largura: number, altura: number, raio: number): Float32Array {
  let de: Float32Array = campo; let para: Float32Array = new Float32Array(campo.length);
  const passar = (n: number, m: number, passo: number, salto: number): void => {
    for (let f = 0; f < m; f += 1) {
      const inicio = f * salto;
      const em = (k: number): number => de[inicio + Math.min(n - 1, Math.max(0, k)) * passo]!;
      let soma = 0;
      for (let k = -raio; k <= raio; k += 1) soma += em(k);
      for (let k = 0; k < n; k += 1) { para[inicio + k * passo] = soma / (2 * raio + 1); soma += em(k + raio + 1) - em(k - raio); }
    }
    const velho = de; de = para; para = velho === campo ? new Float32Array(campo.length) : velho;
  };
  for (let volta = 0; volta < 2; volta += 1) { passar(largura, altura, 1, largura); passar(altura, largura, largura, 1); }
  return de;
}

export const suave = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
