import type { Reserva } from './barras';
import { MEIO_SIMBOLO_PX } from './bandos';

// Um pixel livre em torno do disco, além da margem dos corpos.
const raio = MEIO_SIMBOLO_PX + 1;
const rumos = Array.from({ length: 16 }, (_, i) => ({
  x: Math.sin(i * Math.PI / 8), y: -Math.cos(i * Math.PI / 8),
}));

/** Deslocamento em pixels desde o centro visível do bando. Procurar
 * primeiro perto, deixando o símbolo no lugar quando já há espaço. */
export function lugarDaInsignia(x: number, y: number, largura: number, altura: number,
  barras: readonly Reserva[], corpos: readonly (Reserva & { lado?: number })[], discos: readonly Reserva[], lado?: number) {
  let dx = 0, dy = 0, custo = Infinity;
  if (x < 0 || y < 0 || x > largura || y > altura) return { dx, dy };
  // Direção da outra fileira, calculada só com os corpos já visíveis.
  // Evitar que a linha atravesse a formação adversária no corpo a corpo.
  let frenteX = 0, frenteY = 0;
  if (lado !== undefined) for (const c of corpos) {
    if (c.lado === undefined || c.lado === lado) continue;
    const u = c.x - x, v = c.y - y;
    const peso = Math.max(0, 1 - (u * u + v * v) / (10 * raio) ** 2);
    frenteX += peso * u; frenteY += peso * v;
  }
  const norma = Math.max(raio, Math.hypot(frenteX, frenteY));
  for (let passo = 0; passo <= 10; passo++) {
    const distancia = passo * raio;
    if (distancia >= custo) break;
    for (const rumo of rumos) {
      const u = rumo.x * distancia, v = rumo.y * distancia;
      const cx = x + u, cy = y + v;
      if (cx < raio + 1 || cy < raio + 1 || cx > largura - raio - 1 || cy > altura - raio - 1) continue;
      let peso = distancia + 3 * Math.max(0, (u * frenteX + v * frenteY) / norma);
      for (const d of discos) if (Math.abs(cx - d.x) < 2 * raio + 3 && Math.abs(cy - d.y) < 2 * raio + 3) peso += 4000;
      for (const b of barras) if (Math.abs(cx - b.x) < b.rx + raio + 2 && Math.abs(cy - b.y) < b.ry + raio + 2) peso += 1500;
      if (peso >= custo) continue;
      for (const c of corpos) {
        const a = Math.max(0, Math.abs(cx - c.x) - c.rx);
        const b = Math.max(0, Math.abs(cy - c.y) - c.ry);
        if (a * a + b * b < (raio + 3) ** 2) peso += 110;
        if (peso >= custo) break;
      }
      if (peso < custo) { dx = u || 0; dy = v || 0; custo = peso; }
      if (peso === distancia) return { dx, dy };
      if (!passo) break;
    }
  }
  return { dx, dy };
}
