import { describe, expect, it } from "vitest";
import { directionIndex, pickFrame } from "../../src/game/pianco/spriteChar";
import cam from "../../golden-scene/camera.json";

// Vetores horizontais das câmeras canônicas (mesma derivação do Blender: art/blender/cabra_sheet.py dir_yaws)
function basis(preset: { position: number[]; target: number[] }) {
  const f = preset.target.map((v, i) => v - preset.position[i]);
  const n = Math.hypot(f[0], f[2]);
  const c = [-f[0] / n, -f[2] / n];                 // do alvo para a câmera
  const r = [-f[2] / n, f[0] / n];                  // f × up (horizontal) = direita da tela
  return { c, r };
}

describe("HP-C: direção do ator relativa à vista", () => {
  for (const name of ["iso", "pianco34"] as const) {
    it(`${name}: 8 direções em passos de 45°, S olha para a câmera, giro S→SE para a direita da tela`, () => {
      const { c, r } = basis(cam.targets.desktop.presets[name]);
      const yawS = Math.atan2(c[0], c[1]);          // frente do ator = (sen, cos)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const fw = [c[0] * Math.cos(a) + r[0] * Math.sin(a), c[1] * Math.cos(a) + r[1] * Math.sin(a)];
        expect(directionIndex(Math.atan2(fw[0], fw[1]), c[0], c[1], r[0], r[1])).toBe(k);
      }
      expect(directionIndex(yawS, c[0], c[1], r[0], r[1])).toBe(0);
      expect(directionIndex(yawS + 0.3, c[0], c[1], r[0], r[1])).toBe(0);   // 0,3 rad ≈ 17° < 22,5° → ainda S
      expect(directionIndex(yawS + 0.5, c[0], c[1], r[0], r[1])).toBe(1);   // 0,5 rad ≈ 29° → SE
    });
  }
});

describe("HP-C: seleção de quadro pelo relógio de apresentação", () => {
  const walk = Array.from({ length: 8 }, (_, i) => (i * 0.64) / 8);
  it("laço de marcha: 8 quadros em 640 ms, independente do fps de captura", () => {
    expect(pickFrame("walk", 0, walk, 0.64)).toBe(0);
    expect(pickFrame("walk", 0.0799, walk, 0.64)).toBe(0);
    expect(pickFrame("walk", 0.0801, walk, 0.64)).toBe(1);
    expect(pickFrame("walk", 0.64 * 3 + 0.5, walk, 0.64)).toBe(pickFrame("walk", 0.5, walk, 0.64));
  });
  const atk = [0, 0.06, 0.10, 0.15, 0.22, 0.29];
  it("ataque: t normalizado da cadência → antecipação 60 ms, extensão 150 ms, retorno", () => {
    expect(pickFrame("attack", 0, atk, 0.3)).toBe(0);
    expect(pickFrame("attack", 0.06 / 0.3 + 1e-3, atk, 0.3)).toBe(1);
    expect(pickFrame("attack", 0.15 / 0.3 + 1e-3, atk, 0.3)).toBe(3);
    expect(pickFrame("attack", 1, atk, 0.3)).toBe(5);
  });
  const die = [0, 0.175, 0.35, 0.525, 0.7];
  it("morte: 700 ms e quadro final retido (cadáver assentado)", () => {
    expect(pickFrame("die", 0.2, die, 0.7)).toBe(1);
    expect(pickFrame("die", 0.7, die, 0.7)).toBe(4);
    expect(pickFrame("die", 9, die, 0.7)).toBe(4);
  });
});
