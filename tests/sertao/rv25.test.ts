import { expect, it } from 'vitest';
import { aberturaDaFase } from '../../src/three/sertao/visao/abertura';
import { projetar } from '../../src/three/sertao/visao/camera';

// Na borda oeste centrarEm conserva uma célula de transição. Em vez de
// jogar a câmera para fora do mapa, cabe à abertura reservar o papel.
for (const [largura, altura] of [[1366, 768], [1920, 1080]] as const) {
  it.each([[6, 58, 37, 71], [8, 8, 36, 20]])(
    'mantém as casas a oeste de %i,%i livres do objetivo em ' + String(largura), (gx, gy, x, y) => {
      const v = { largura, altura, inclinacao: 52, x: 32, z: 64, pxPorCelula: 44 };
      const foco = aberturaDaFase(v, [{ gx, gy }, { gx: x, gy: y }], true)!;
      const vista = { ...v, x: Math.max(largura / (2 * foco.zoom) + 1, foco.gx + 0.5), z: foco.gy + 0.5, pxPorCelula: foco.zoom };
      const topo = projetar(vista, gx, 2, gy);
      const fim = projetar(vista, x + 0.5, 0, y + 0.5);
      expect(topo.x >= (largura === 1366 ? 238 : 316) || topo.y >= 256).toBe(true);
      expect(fim.x).toBeLessThan(largura - 110);
      expect(fim.y).toBeLessThan(altura - (foco.recolher ? 68 : 196));
      expect(v.pxPorCelula).toBe(44);
    });
}

it('na lateral de Soledade também deixa os carregadores acima do relógio', () => {
  const v = { largura: 1366, altura: 768, inclinacao: 52, x: 22, z: 64, pxPorCelula: 44 };
  const foco = aberturaDaFase(v, [{ gx: 6, gy: 58 }, { gx: 8, gy: 68 }, { gx: 37, gy: 71 }], true)!;
  const vista = { ...v, x: foco.gx + 0.5, z: foco.gy + 0.5, pxPorCelula: foco.zoom };
  expect(projetar(vista, 6, 2, 58).y).toBeGreaterThan(193);
  expect(projetar(vista, 8.5, 0, 69.5).y).toBeLessThan(454);
});
