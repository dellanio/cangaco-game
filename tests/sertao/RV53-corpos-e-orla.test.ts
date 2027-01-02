import { it, expect } from 'vitest';
import { acasoDe } from '../../src/three/sertao/gente/corpo';
import { anatomiaDe, proporcoes } from '../../src/three/sertao/gente/anatomia';
import { trajeDe } from '../../src/three/sertao/gente/material';
import { comporEntrada } from '../../src/three/sertao/visao/abertura';
import { projetar } from '../../src/three/sertao/visao/camera';
import vila from '../../data/campanha/fase-04-boqueirao.json';

it('RV53 • uma roupa admite anatomias diferentes na formação e a ordem não altera o corpo', () => {
  const ids = Array.from({ length: 8 }, (_, i) => 'u' + String(i + 17));
  const ler = (id: string) => anatomiaDe(acasoDe(id));
  const corpos = ids.map(ler);
  expect(new Set(corpos).size).toBeGreaterThanOrEqual(4);
  expect([...ids].reverse().map(ler).reverse()).toEqual(corpos);
  for (const traje of new Set(ids.map(trajeDe))) {
    expect(new Set(ids.filter(id => trajeDe(id) === traje).map(ler)).size).toBeGreaterThan(1);
  }
  expect(new Set(proporcoes.map(p => p[3] / p[2])).size).toBe(proporcoes.length);
});

for (const [largura, altura] of [[1366, 768], [1920, 1080]] as const) {
  it('RV53 • os dois núcleos de Boqueirão cabem na vista oblíqua em ' + String(largura), () => {
    const v = { x: 0, z: 0, pxPorCelula: 44, inclinacao: 52, largura, altura };
    const lado = vila.lados[0]!;
    const pontos = [...lado.predios, ...lado.unidades];
    const a = comporEntrada(v, pontos, true)!;
    expect(Math.abs(a.azimute)).toBeGreaterThan(0.5);
    const cam = { ...v, x: a.gx + 0.5, z: a.gy + 0.5, pxPorCelula: a.zoom, inclinacao: a.inclinacao, azimute: a.azimute };
    for (const p of pontos) {
      const pe = projetar(cam, p.gx + 0.5, 0, p.gy + 0.5);
      expect(pe.x).toBeGreaterThan(140);
      expect(pe.x).toBeLessThan(largura - 140);
      expect(pe.y).toBeGreaterThan(120);
      expect(pe.y).toBeLessThan(altura - 90);
    }
  });
}
