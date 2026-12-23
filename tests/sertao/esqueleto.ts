// A conta de `gente/material.ts` feita em Node: onde esta um ponto do corpo num instante do passo. So para os testes de movimento.
import { DataUtils } from 'three';
import type { Corpo } from '../../src/three/sertao/gente/corpo';
import type { Clipe, Poses } from '../../src/three/sertao/gente/poses';

export type Ponto = readonly [number, number, number];
/** Os ossos, na ordem de `tools/sertao/blender/poses.py`. */
export const OSSO = { quadril: 0, cabeca: 2, maoD: 5, maoE: 8, peD: 11, peE: 14, arma: 15, arma2: 16, lombo: 18, cascos: [24, 27, 30, 33] } as const;
export const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export interface Esqueleto {
  /** As tres linhas da matriz de pele do osso numa linha da textura. */
  linha(l: number, osso: number): number[];
  /** O ponto `p` da malha em repouso, levado pelo osso no instante `fase` do clipe. */
  noClipe(clipe: Clipe, fase: number, osso: number, p: Ponto): Ponto;
  /** O mesmo ponto no corpo desenhado, na mistura de agora, em celulas do mapa. */
  noCorpo(c: Corpo, fracao: number, osso: number, p: Ponto): Ponto;
  pivo(osso: number): Ponto;
}

export function abrirEsqueleto(poses: Poses): Esqueleto {
  const { data, width } = poses.textura.image as unknown as { data: Uint16Array; width: number };
  const linha = (l: number, osso: number): number[] => {
    const i = (l * width + osso * 3) * 4;
    return Array.from({ length: 12 }, (_, k) => DataUtils.fromHalfFloat(data[i + k]!));
  };
  const matriz = (clipe: Clipe, fase: number, osso: number): number[] => {
    const f = (clipe.laco ? fase - Math.floor(fase) : Math.min(1, Math.max(0, fase))) * clipe.quadros;
    const i = Math.min(Math.floor(f), clipe.quadros - 1);
    const [a, b] = [linha(clipe.de + i, osso), linha(clipe.de + i + 1, osso)];
    return a.map((v, k) => v + (b[k]! - v) * (f - i));
  };
  const levar = (m: readonly number[], [x, y, z]: Ponto): Ponto => [0, 4, 8].map((k) => m[k]! * x + m[k + 1]! * y + m[k + 2]! * z + m[k + 3]!) as unknown as Ponto;
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  return {
    linha,
    noClipe: (clipe, fase, osso, p) => levar(matriz(clipe, fase, osso), p),
    noCorpo(c, fracao, osso, p) {
      const k = mix(c.peso0, c.peso1, fracao);
      const m = matriz(c.clipe, mix(c.fase0, c.fase1, fracao), osso);
      const o = k >= 0.999 ? m : matriz(c.outro, mix(c.outraFase0, c.outraFase1, fracao), osso);
      const [x, y, z] = levar(k >= 0.999 ? m : m.map((v, i) => v * k + o[i]! * (1 - k)), p).map((v) => v * c.tamanho) as unknown as Ponto;
      const g = mix(c.g0, c.g1, fracao); const [cg, sg] = [Math.cos(g), Math.sin(g)];
      return [cg * x + sg * z + mix(c.x0 + c.dx0, c.x1 + c.dx1, fracao), y - c.afundou, cg * z - sg * x + mix(c.z0 + c.dz0, c.z1 + c.dz1, fracao)];
    },
    pivo: (osso) => poses.pivos[osso]!,
  };
}
