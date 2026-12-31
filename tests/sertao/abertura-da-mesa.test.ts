import { expect, it } from 'vitest';
import { aberturaDaMesa } from '../../src/three/sertao/visao/abertura';
import { projetar } from '../../src/three/sertao/visao/camera';

const vista = { largura: 1920, altura: 1080, x: 33.5, z: 32, inclinacao: 52, pxPorCelula: 44 };
const vila = [{ gx: 15, gy: 30 }, { gx: 44, gy: 32 }, { gx: 27, gy: 16 }, { gx: 34, gy: 43 }];

it.each([[1366, 768, 552], [1920, 1080, 805]])('reserva espaço aos telhados e à mesa em %i × %i', (largura, altura, topo) => {
  const v = { ...vista, largura, altura };
  const foco = aberturaDaMesa(v, vila, topo)!;
  const final = { ...v, x: foco.gx + 0.5, z: foco.gy + 0.5, pxPorCelula: foco.zoom };
  expect(foco.zoom).toBeGreaterThanOrEqual(22);
  expect(projetar(final, 27, 3, 16).y).toBeGreaterThan(0);
  expect(projetar(final, 34, 0, 44).y).toBeLessThan(topo);
  const deslocada = vila.map(p => ({ gx: p.gx + 12, gy: p.gy + 8 }));
  const outro = aberturaDaMesa(v, deslocada, topo)!;
  expect(outro.zoom).toBe(foco.zoom);
  expect(outro.gx - foco.gx).toBeCloseTo(12);
  expect(outro.gy - foco.gy).toBeCloseTo(8);
});

it('não muda o foco para vila pequena, mesa invisível ou posto distante', () => {
  expect(aberturaDaMesa(vista, vila.slice(0, 1), 800)).toBeNull();
  expect(aberturaDaMesa(vista, vila, 0)).toBeNull();
  expect(aberturaDaMesa(vista, [...vila, { gx: 145, gy: 75 }], 800)).toBeNull();
});
