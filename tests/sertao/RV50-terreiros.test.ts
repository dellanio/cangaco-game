import { expect, it } from 'vitest';
import { comporEntrada } from '../../src/three/sertao/visao/abertura';
import { projetar } from '../../src/three/sertao/visao/camera';
import { vigorLocal } from '../../src/three/sertao/mundo/touceiras';
import campina from '../../data/campanha/fase-05-campina-grande.json';

it('RV46 • recuar escola e quartel aumenta a distância ortogonal até a frente', () => {
  // Protótipo em grade livre, sem gerar ordens ou alterar a missão.
  const casas = campina.lados[0]!.predios.slice(0, 4);
  const medir = (recuo: number) => {
    const fila = casas.map((p, i) => ({ x: p.gx, z: p.gy - (i % 2) * recuo }));
    const frente = campina.lados[0]!.unidades.find(u => u.tipo === 'militia')!;
    const quartel = fila[3]!;
    return [
      fila.slice(1).reduce((s, p, i) => s + Math.abs(p.x - fila[i]!.x) + Math.abs(p.z - fila[i]!.z), 0),
      Math.abs(frente.gx - quartel.x) + Math.abs(frente.gy - quartel.z),
    ];
  };
  expect(medir(0)).toEqual([16, 16]);
  expect(medir(2)).toEqual([22, 18]);
});

for (const [largura, altura] of [[1366, 768], [1920, 1080]] as const) {
  it('RV46 • o panorama mantém a fileira e a tropa entre as abas em ' + String(largura), () => {
    const v = { largura, altura, inclinacao: 52, pxPorCelula: 44, x: 0, z: 0 };
    const pontos = campina.lados[0]!.predios.slice(0, 4).map(({ gx, gy }) => ({ gx, gy }));
    pontos.push(...campina.lados[0]!.unidades);
    const alvo = comporEntrada(v, pontos, true)!;
    const cam = { ...v, x: alvo.gx + 0.5, z: alvo.gy + 0.5, inclinacao: alvo.inclinacao, pxPorCelula: alvo.zoom };
    expect(alvo.recolher).toBe(true);
    for (const p of pontos) {
      const pe = projetar(cam, p.gx + 0.5, 0, p.gy + 0.5);
      expect(pe.x).toBeGreaterThan(148);
      expect(pe.x).toBeLessThan(largura - 140);
      expect(pe.y).toBeGreaterThan(120);
      expect(pe.y).toBeLessThan(altura - 102);
    }
  });
}

it('RV48 • a encosta e a margem reduzem o vigor sem apagar a vegetação', () => {
  for (const mata of [0, 0.33, 0.57, 0.9, 1]) {
    const cheio = vigorLocal(mata, 0, false);
    expect(cheio).toBeLessThanOrEqual(1.48);
    expect(vigorLocal(mata, 2, false)).toBeLessThanOrEqual(cheio);
    expect(vigorLocal(mata, 0, true)).toBeLessThan(cheio);
    expect(vigorLocal(mata, 8, true)).toBeGreaterThan(0.5);
  }
});
