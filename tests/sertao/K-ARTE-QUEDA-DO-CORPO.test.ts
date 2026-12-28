// Quem morre cai com os bracos junto do corpo: a conta dos ossos no ultimo quadro da queda, para todo jeito a pe.
import { DataUtils, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { lerPoses } from '../../src/three/sertao/gente/poses';
import type { Clipe } from '../../src/three/sertao/gente/poses';
import { bytes } from './apoio';

const p = lerPoses(bytes('gente/pe.poses').buffer as ArrayBuffer, 'pe');
const numeros = p.textura.image.data as unknown as Uint16Array;
const OSSO = { tronco: 1, cabeca: 2, maoD: 5, maoE: 8 } as const;
/** Onde o ponto do corpo parado, preso ao osso, esta neste quadro. */
function onde(osso: number, ponto: readonly [number, number, number], linha: number): Vector3 {
  const i = (linha * p.ossos + osso) * 12;
  const em = (k: number): number => { const n = i + k * 4; const m = [0, 1, 2, 3].map((j) => DataUtils.fromHalfFloat(numeros[n + j]!)); return m[0]! * ponto[0] + m[1]! * ponto[1] + m[2]! * ponto[2] + m[3]!; };
  return new Vector3(em(0), em(1), em(2));
}
const quedas = Object.entries(p.clipes).filter(([nome]) => nome.endsWith('.cair')) as [string, Clipe][];

describe('K-ARTE-QUEDA-DO-CORPO', () => {
  it('ha uma queda para cada jeito a pe', () => {
    expect(quedas.map(([nome]) => nome).sort()).toEqual(['bodoque.cair', 'cano.cair', 'civil.cair', 'haste.cair', 'lamina.cair']);
  });
  it.each(quedas)('%s: no fim os dois bracos ficam junto do corpo, um de cada jeito', (_nome, c) => {
    const linha = c.de + c.quadros;
    const base = onde(OSSO.tronco, p.pivos[OSSO.tronco]!, linha);
    const eixo = onde(OSSO.tronco, p.pivos[OSSO.cabeca]!, linha).sub(base);
    const alto = eixo.length(); eixo.normalize();
    const maos = [OSSO.maoD, OSSO.maoE].map((o) => {
      const m = onde(o, p.pivos[o]!, linha).sub(base);
      const ao = m.dot(eixo);
      return { ao, longe: m.clone().addScaledVector(eixo, -ao).length(), altura: onde(o, p.pivos[o]!, linha).y };
    });
    for (const m of maos) {
      expect(m.longe).toBeLessThanOrEqual(0.30);
      // abaixo do ombro: mao na altura da cabeca e braco aberto ou erguido
      expect(m.ao).toBeLessThan(alto * 0.7);
      expect(m.altura).toBeGreaterThan(0);
    }
    // uma repousa sobre o corpo e a outra ao lado dele
    expect(Math.abs(maos[0]!.longe - maos[1]!.longe) + Math.abs(maos[0]!.altura - maos[1]!.altura)).toBeGreaterThan(0.08);
  });
});
