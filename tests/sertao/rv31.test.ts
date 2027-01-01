import { expect, it } from 'vitest';
import { lugarDaInsignia } from '../../src/three/sertao/sinais/insignias';
import { manchaDeCapim } from '../../src/three/sertao/mundo/touceiras';

const centro = { x: 100, y: 90, rx: 9, ry: 9 };
it('preserva a âncora livre e não traz para dentro da tela um bando fora dela', () => {
  expect(lugarDaInsignia(100, 90, 200, 180, [], [], [])).toEqual({ dx: 0, dy: 0 });
  expect(lugarDaInsignia(-2, 90, 200, 180, [], [centro], [])).toEqual({ dx: 0, dy: 0 });
});

it('separa símbolos da vida, da primeira linha e de outros símbolos', () => {
  const corpo = { ...centro, x: 82 };
  const outra = { ...centro, y: 66 };
  const p = lugarDaInsignia(100, 90, 200, 180, [centro], [corpo], [outra]);
  for (const alvo of [corpo, centro, outra]) {
    expect(Math.hypot(100 + p.dx - alvo.x, 90 + p.dy - alvo.y)).toBeGreaterThan(18);
  }
  expect(lugarDaInsignia(100, 90, 200, 180, [centro], [corpo], [outra])).toEqual(p);
});

it('mantém o disco inteiro nos quatro cantos', () => {
  for (const x of [1, 1365]) for (const y of [1, 767]) {
    const { dx, dy } = lugarDaInsignia(x, y, 1366, 768, [], [], []);
    expect(Math.min(x + dx, y + dy, 1366 - x - dx, 768 - y - dy)).toBeGreaterThan(9);
  }
});

it('a vegetação forma grupos e claros reproduzíveis sem costuras entre canteiros', () => {
  const amostras = Array.from({ length: 512 }, (_, i) => manchaDeCapim(i % 32, Math.floor(i / 32)));
  expect(Math.min(...amostras)).toBeLessThan(0.25);
  expect(Math.max(...amostras)).toBeGreaterThan(0.75);
  for (const x of [4, 8, 16, 24]) {
    expect(manchaDeCapim(x, 3)).toBe(amostras[96 + x]);
    expect(manchaDeCapim(x - 0.0001, 3)).toBeCloseTo(manchaDeCapim(x + 0.0001, 3), 3);
  }
});
