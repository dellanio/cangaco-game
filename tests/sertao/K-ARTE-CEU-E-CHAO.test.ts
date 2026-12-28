// A pancada fecha o ceu: a luz baixa e esfria com a forca da chuva, sem mudar de lado nem apagar a sombra. O que a tela mostra
// (brilho, cor, contraste e a mancha do campo de longe) se mede no build, em tools/sertao/ceu-e-chao.mjs.
import { DirectionalLight, HemisphereLight } from 'three';
import type { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { abrirTela } from './apoio';

const frio = (c: Color): number => c.b / c.r;

function luzCom(peso: number): { sol: DirectionalLight; ceu: HemisphereLight; sombra: boolean; rumo: number[] } {
  const t = abrirTela(0, naVila(36, 34).gx, naVila(36, 34).gy);
  t.passo(criarRecorte(7)); t.mundo.fixarClima(peso); t.quadro();
  const sois: DirectionalLight[] = []; const ceus: HemisphereLight[] = [];
  t.cena.traverse((o) => { if (o instanceof DirectionalLight) sois.push(o); if (o instanceof HemisphereLight) ceus.push(o); });
  expect([sois.length, ceus.length]).toEqual([1, 1]);
  const sol = sois[0]!;
  return { sol, ceu: ceus[0]!, sombra: sol.castShadow, rumo: sol.position.clone().sub(sol.target.position).normalize().toArray() };
}

describe('K-ARTE-CEU-E-CHAO', () => {
  it('a chuva abaixa e esfria a luz; o lado dela e a sombra continuam', () => {
    const [aberto, chuva] = [luzCom(0.9), luzCom(1)];
    expect(chuva.sol.intensity).toBeLessThan(aberto.sol.intensity * 0.7);
    expect(frio(chuva.sol.color)).toBeGreaterThan(frio(aberto.sol.color) * 1.06);
    expect(frio(chuva.ceu.groundColor)).toBeGreaterThan(frio(aberto.ceu.groundColor) * 1.06);
    expect(chuva.sombra).toBe(true);
    chuva.rumo.forEach((v, i) => { expect(v).toBeCloseTo(aberto.rumo[i]!, 6); });
  });

  it('quando a chuva passa, a luz do sol aberto volta igual', () => {
    const t = abrirTela(0, naVila(36, 34).gx, naVila(36, 34).gy);
    t.passo(criarRecorte(7));
    const ler = (): number[] => {
      const v: number[] = [];
      t.cena.traverse((o) => { if (o instanceof DirectionalLight) v.push(o.intensity, ...o.color.toArray()); if (o instanceof HemisphereLight) v.push(o.intensity, ...o.groundColor.toArray()); });
      return v;
    };
    t.mundo.fixarClima(0); t.quadro(); const antes = ler();
    t.mundo.fixarClima(1); t.quadro(); expect(ler()).not.toEqual(antes);
    t.mundo.fixarClima(0); t.quadro(); expect(ler()).toEqual(antes);
  });
});
