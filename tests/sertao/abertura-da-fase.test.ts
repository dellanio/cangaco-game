import { expect, it } from 'vitest';
import { aberturaDaFase } from '../../src/three/sertao/visao/abertura';
import { projetar } from '../../src/three/sertao/visao/camera';

const vista = { x: 0, z: 0, largura: 1366, altura: 768, inclinacao: 52, pxPorCelula: 44 };
it('sem pontos locais não movimenta a câmera', () => {
  expect(aberturaDaFase(vista, [], false)).toBeNull();
});
for (const v of [vista, { ...vista, largura: 1920, altura: 1080 }]) {
  it('mantém as duas fileiras militares entre objetivos e mesa em ' + String(v.largura), () => {
    const pontos = [{ gx: 18, gy: 54 }, { gx: 40, gy: 72 }];
    const a = aberturaDaFase(v, pontos, false)!;
    expect(a.zoom).toBeGreaterThanOrEqual(22);
    expect(a.zoom).toBeLessThanOrEqual(44);
    for (const p of pontos) {
      const tela = projetar({ ...v, x: a.gx + 0.5, z: a.gy + 0.5, pxPorCelula: a.zoom }, p.gx + 0.5, 0, p.gy + 0.5);
      expect(tela.x).toBeGreaterThan(312);
      expect(tela.y).toBeGreaterThan(96);
      expect(tela.y).toBeLessThan(v.altura - 90);
    }
  });
}
it('recolhe a mesa somente quando a extensão da vila exige', () => {
  const pontos = [{ gx: 52, gy: 64 }, { gx: 72, gy: 93 }];
  expect(aberturaDaFase(vista, pontos, true)?.recolher).toBe(true);
  expect(aberturaDaFase({ ...vista, altura: 1080 }, pontos, true)?.recolher).toBe(false);
});

for (const v of [vista, { ...vista, largura: 1920, altura: 1080 }]) {
  it('enquadra a vila comprida entre o estoque e o botão da mesa em ' + String(v.largura), () => {
    const pontos = [{ gx: 52, gy: 64 }, { gx: 54, gy: 65 }, { gx: 64, gy: 91 }, { gx: 72, gy: 93 }];
    const a = aberturaDaFase(v, pontos, true)!;
    expect(a.recolher).toBe(true);
    expect(a.zoom).toBeGreaterThanOrEqual(22);
    const camera = { ...v, x: a.gx + 0.5, z: a.gy + 0.5, pxPorCelula: a.zoom };
    const norte = projetar(camera, 52.5, 2, 64.5);
    const sul = projetar(camera, 72.5, 0, 93.5);
    expect(norte.y).toBeGreaterThan(110);
    expect(sul.y).toBeLessThan(v.altura - 68);
    expect(Math.abs((norte.x + sul.x - v.largura) / 2)).toBeLessThan(30);
  });
}
