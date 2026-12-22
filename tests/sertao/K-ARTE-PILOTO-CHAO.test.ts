// O chao do sertao novo sem emenda: o que a placa recebe para pintar a margem e a planta da obra.
import { DataUtils } from 'three';
import { describe, expect, it } from 'vitest';
import relevo from '../../data/maps/sertao-128.relevo.json';
import { terrenoDeRender } from '../../src/render/mapa';
import { gameData } from '../../src/sim/data';
import { criarAlturas } from '../../src/three/sertao/mundo/alturas';

describe('K-ARTE-PILOTO-RECORTE o chao', () => {
  it('o barro molhado da margem se apaga antes de acabar: nenhuma mancha termina em degrau', () => {
    const { largura, altura } = gameData.mapa;
    const { codigos, tipos } = terrenoDeRender;
    const a = criarAlturas(relevo, codigos, largura, altura, (t) => tipos.indexOf(t as (typeof tipos)[number]));
    const meia = a.textura.image.data as unknown as Uint16Array;
    const ler = (i: number, canal: number): number => DataUtils.fromHalfFloat(meia[i * 2 + canal]!);
    // o shader molha o chao ate 0,29 acima do nivel gravado; na ultima amostra com nivel a mancha ja tem de ter sumido
    const SECO = 0.29;
    let bordas = 0; let molhadas = 0;
    const furos: string[] = [];
    for (let i = 0; i < a.nx * a.nz; i += 1) {
      if (ler(i, 1) < -5) continue;
      const x = i % a.nx; const z = (i - x) / a.nx;
      if (ler(i, 0) - ler(i, 1) < SECO) molhadas += 1;
      const semNivel = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dz]) => {
        const vx = x + dx!; const vz = z + dz!;
        return vx >= 0 && vz >= 0 && vx < a.nx && vz < a.nz && ler(vz * a.nx + vx, 1) < -5;
      });
      if (!semNivel) continue;
      bordas += 1;
      if (ler(i, 0) - ler(i, 1) < SECO) furos.push(`${String(x / 2)},${String(z / 2)}`);
    }
    expect(bordas).toBeGreaterThan(100);
    expect(molhadas).toBeGreaterThan(100);
    expect(furos).toEqual([]);
  });
});
