import { expect, it } from 'vitest';
import { enquadrarPosto } from '../../src/three/sertao/visao/comandante';
import { encaixarVida, type Reserva } from '../../src/three/sertao/sinais/barras';

const barra = { x: 60, y: 42, rx: 7, ry: 2 };

it('RV59 • desvia do tronco, preserva a origem e retorna ao abrir a fileira', () => {
  const tronco = { x: 61, y: 42, rx: 8, ry: 18 };
  const vaga = encaixarVida(barra, [], [tronco], 120, 90);
  expect(Math.abs(vaga.x - tronco.x)).toBeGreaterThanOrEqual(15);
  expect(vaga.y).toBe(42);
  expect(encaixarVida(barra, [], [], 120, 90)).toEqual({ x: 60, y: 42, rx: 7, ry: 2 });
});

it('RV59 • todas as barras cabem quando o grupo se junta à borda', () => {
  for (const x of [1, 119]) {
    const fila: Reserva[] = [];
    for (let i = 0; i < 10; i++) {
      const b = encaixarVida({ ...barra, x }, fila, [], 120, 90);
      expect(b.x - b.rx).toBeGreaterThanOrEqual(0);
      expect(b.x + b.rx).toBeLessThanOrEqual(120);
      for (const outra of fila) expect(Math.abs(b.x - outra.x) >= 14 || Math.abs(b.y - outra.y) >= 4).toBe(true);
      fila.push(b);
    }
  }
});

it('RV59 • enquadra o posto e a tropa em lados opostos com espaço para a placa', () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const) {
    for (const dx of [-69, 69]) {
      const px = enquadrarPosto(w, h, dx, 8);
      expect(px * Math.abs(dx)).toBeLessThanOrEqual(w - 300);
      expect(px * 8).toBeLessThan(h / 2);
      expect(px).toBeGreaterThan(10);
    }
    expect(enquadrarPosto(w, h, 0, 0)).toBe(32);
  }
});
