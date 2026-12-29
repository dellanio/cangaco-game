// Uma luz so, de cima e levemente do sul: a sombra diz a altura no sol aberto, e some na pancada. O tom das duas aguas do telhado e a
// parede de taipa se medem na foto do build.
import { DirectionalLight } from 'three';
import { describe, expect, it } from 'vitest';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { abrirTela } from './apoio';

function sol(peso: number): DirectionalLight {
  const t = abrirTela(0, naVila(36, 34).gx, naVila(36, 34).gy);
  t.passo(criarRecorte(7)); t.mundo.fixarClima(peso); t.quadro();
  const sois: DirectionalLight[] = [];
  t.cena.traverse((o) => { if (o instanceof DirectionalLight) sois.push(o); });
  expect(sois.length).toBe(1);
  return sois[0]!;
}

describe('K-ARTE-LUZ-E-TAIPA', () => {
  it('a sombra no sol aberto mede de 0,5 a 0,65 da altura, para o norte, sem lado leste-oeste', () => {
    const s = sol(0); const r = s.position.clone().sub(s.target.position);
    expect(Math.abs(r.x)).toBeLessThan(1e-9);
    expect(r.z / r.y).toBeGreaterThanOrEqual(0.5); expect(r.z / r.y).toBeLessThanOrEqual(0.65);
    expect(s.castShadow).toBe(true); expect(s.shadow.intensity).toBeCloseTo(1, 6);
  });

  it('na pancada a sombra quase some, e volta inteira quando ela passa', () => {
    const t = abrirTela(0, naVila(36, 34).gx, naVila(36, 34).gy); const ler: number[] = [];
    t.passo(criarRecorte(7));
    for (const peso of [0, 1, 0]) { t.mundo.fixarClima(peso); t.quadro(); t.cena.traverse((o) => { if (o instanceof DirectionalLight) ler.push(o.shadow.intensity); }); }
    expect(ler[1]).toBeLessThan(0.25); expect(ler[1]).toBeGreaterThan(0.05);
    expect([ler[0], ler[2]]).toEqual([1, 1]);
  });
});
