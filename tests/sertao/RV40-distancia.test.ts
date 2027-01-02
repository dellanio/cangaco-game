import { expect, it } from 'vitest';
import { acervoDoDisco } from './apoio';
import { CAMADAS } from '../../src/three/sertao/materia/texturas';

it('RV40 • preserva telha clara da armadura, lâminas, emblema, faixa azul e rebanho nos três níveis', () => {
  const acervo = acervoDoDisco();
  for (const nivel of [0, 1, 2]) {
    function pontos(id: string, camada: typeof CAMADAS[number]) {
      const g = acervo.predios.get(id)!.niveis[nivel]!;
      const p = g.getAttribute('position'), t = g.getAttribute('aTom'), d = g.getAttribute('aDados');
      const lista = [];
      for (let i = 0; i < p.count; i++) {
        if (d.getX(i) === CAMADAS.indexOf(camada)) {
          lista.push({ x: p.getX(i), h: p.getY(i), z: p.getZ(i), r: t.getX(i), b: t.getZ(i) });
        }
      }
      return lista;
    }
    const barro = (id: string) => {
      const a = pontos(id, 'telha');
      return a.reduce((s, v) => s + v.r, 0) / a.length;
    };
    expect(barro('armor_smithy')).toBeGreaterThan(1.5 * barro('weapon_smithy'));
    expect(pontos('weapon_smithy', 'metal').some(v => v.x > 1 && v.z > .4 && v.h > .7)).toBe(true);
    expect(pontos('armor_smithy', 'metal').some(v => Math.abs(v.x) < .4 && v.z > .6 && v.h > 1.8)).toBe(true);
    expect(pontos('schoolhouse', 'liso').some(v => v.b > 3 * v.r && v.z > .9 && v.h > 1)).toBe(true);
    const curral = pontos('swine_farm', 'liso');
    for (const [x, z] of [[.10, .56], [1.03, -.22], [1.32, .45]] as const) {
      expect(curral.some(v => Math.abs(x - v.x) < .3 && Math.abs(z - v.z) < .3 && v.h > .32 && v.h < .6)).toBe(true);
    }
  }
});
