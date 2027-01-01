import { it, expect } from 'vitest';
import { separarBarra } from '../../src/three/sertao/sinais/barras';
import type { Reserva } from '../../src/three/sertao/sinais/barras';

const barra = (x: number, y: number): Reserva => ({ x, y, rx: 6, ry: 2 });

it('reserva primeiro a barra selecionada e mantém todas as barras na coluna', () => {
  const fila: Reserva[] = [];
  for (let n = 0; n < 15; n++) {
    const b = barra(100, 52);
    b.y = separarBarra(b, fila, [], 112);
    for (const outra of fila) expect(Math.abs(outra.y - b.y)).toBeGreaterThanOrEqual(5);
    fila.push(b);
  }
  expect(fila[0]!.y).toBe(52);
  expect(fila).toHaveLength(15);
});

it('desvia da aba vizinha, volta para a âncora quando a coluna abre e respeita a borda', () => {
  const alvo = barra(20, 30);
  expect(separarBarra(alvo, [], [barra(16, 31)], 60)).toBeLessThan(30);
  expect(separarBarra(alvo, [barra(36, 30)], [], 60)).toBe(30);
  expect(separarBarra(barra(20, 3), [barra(20, 3)], [], 60)).toBeGreaterThan(7);
  expect(separarBarra(barra(20, 57), [barra(20, 57)], [], 60)).toBeLessThan(53);
});
