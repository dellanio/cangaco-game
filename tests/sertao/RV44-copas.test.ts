import { expect, it } from 'vitest';
import { porteDaCopa } from '../../src/three/sertao/mundo/caatinga';

it('RV44 • copas estáveis no mesmo tile e silhuetas variadas no bosque', () => {
  const bosque = Array.from({ length: 64 }, (_, i) => porteDaCopa(i % 8, Math.floor(i / 8), 'juazeiro')!);
  expect(bosque.every((c, i) => c.abertura === porteDaCopa(i % 8, Math.floor(i / 8), 'juazeiro')!.abertura)).toBe(true);
  expect(Math.max(...bosque.map(c => c.abertura)) - Math.min(...bosque.map(c => c.abertura))).toBeGreaterThan(0.45);
  expect(bosque.every(c => c.escala >= 0.81 && c.escala <= 1.17 && c.ocre >= 0 && c.ocre <= 0.34)).toBe(true);
  expect(porteDaCopa(2, 3, 'umbuzeiro')!.abertura).toBeGreaterThan(porteDaCopa(2, 3, 'juazeiro')!.abertura);
});

it('RV44 • reserva a forma das copas às espécies folhosas', () => {
  for (const nome of ['mandacaru', 'milho-maduro', 'arvore-seca', 'carnauba', 'coqueiro']) {
    expect(porteDaCopa(10, 12, nome)).toBeNull();
  }
});
