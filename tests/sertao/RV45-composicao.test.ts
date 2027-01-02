import { expect, it } from 'vitest';
import { comporEntrada } from '../../src/three/sertao/visao/abertura';
import { projetar } from '../../src/three/sertao/visao/camera';

const vista = { x: 0, z: 0, largura: 1920, altura: 1080, inclinacao: 52, pxPorCelula: 44 };
it('RV45 • um posto isolado não afasta a câmera do núcleo da campanha', () => {
  const vila = [14, 19, 24, 30].flatMap(gx => [{ gx, gy: 58 }, { gx: gx + 2, gy: 60 }]);
  const feira = [{ gx: 62, gy: 62 }, { gx: 65, gy: 65 }];
  expect(comporEntrada(vista, [...feira, ...vila], true)).toEqual(comporEntrada(vista, vila, true));
  expect(comporEntrada(vista, [], false)).toBeNull();
});

for (const v of [vista, { ...vista, largura: 1366, altura: 768 }]) {
  it('RV45 • preserva ambas as formações militares em ' + String(v.largura), () => {
    const tropas = [{ gx: 12, gy: 52 }, { gx: 18, gy: 70 }];
    const plano = comporEntrada(v, tropas, false)!;
    const cam = { ...v, x: plano.gx + 0.5, z: plano.gy + 0.5, inclinacao: plano.inclinacao, pxPorCelula: plano.zoom };
    for (const t of tropas) {
      const pe = projetar(cam, t.gx + 0.5, 0, t.gy + 0.5);
      expect(pe.x).toBeGreaterThan(312);
      expect(pe.y).toBeGreaterThan(105);
      expect(pe.y).toBeLessThan(v.altura - 90);
    }
  });
}
