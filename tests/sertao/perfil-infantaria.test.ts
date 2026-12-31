import { expect, it } from 'vitest';
import { andar, deslocamentoDaGuarda, faseDoGolpe, nascer } from '../../src/three/sertao/gente/corpo';
import { acervoDoDisco } from './apoio';
import { MOSTRA, perfilDaInfantaria } from '../../src/three/sertao/gente/material';

it('distingue a silhueta de cada classe mesmo quando a arma está guardada', () => {
  expect(['lamina', 'haste', 'cano', 'bodoque', 'funda'].map(j => perfilDaInfantaria(j, false))).toEqual([4, 8, 12, 12, 12]);
  expect(perfilDaInfantaria('civil', false)).toBe(0);
  expect(perfilDaInfantaria('lamina', true)).toBe(0);
});
it('conserva os bits de ferramenta e projétil em todas as combinações', () => {
  const mascara = MOSTRA.ferramenta | MOSTRA.projetil;
  for (const jeito of ['civil', 'lamina', 'haste', 'cano']) {
    for (let flags = 0; flags <= mascara; flags++) {
      const combinado = perfilDaInfantaria(jeito, false) | flags;
      expect(combinado & mascara).toBe(flags);
    }
  }
});

it('varia a recuperação da lâmina entre combatentes e mantém a fase no impacto', () => {
  const clipes = acervoDoDisco().poses.pe.clipes;
  const gesto = { clipe: 'atacar', recarga: 10, x: 0, z: 0, giro: 0, carga: null, ferramenta: true };
  const dupla = ['u1', 'u2'].map(id => nascer(id, 'militia', 0, 'pe', 'lamina', gesto, clipes));
  expect(dupla.map(c => c.vez)).toEqual([0, 0]);
  for (let recarga = 10; recarga >= 0; recarga--) {
    for (const c of dupla) andar(c, { ...gesto, recarga }, clipes, 10, false);
    if (recarga === 5) expect(dupla[0]!.fase1 % 0.5).not.toBeCloseTo(dupla[1]!.fase1 % 0.5, 5);
  }
  for (let golpe = 0; golpe < 4; golpe++) {
    if (golpe > 0) {
      for (let recarga = 10; recarga >= 0; recarga--) {
        for (const c of dupla) andar(c, { ...gesto, recarga }, clipes, 10, false);
      }
    }
    expect(dupla.map(c => deslocamentoDaGuarda(c, c.clipe))).toEqual([0.5, 0]);
    for (const c of dupla) {
      expect(c.fase1 % 0.5).toBeCloseTo(faseDoGolpe(c.clipe, 0, 10, 0));
      expect(c.fase1 % 1).toBeCloseTo(faseDoGolpe(c.clipe, 0, 10, c.vez));
    }
    expect(dupla.map(c => c.vez)).toEqual([golpe, golpe]);
    const poses = dupla.map(c => (c.fase1 + deslocamentoDaGuarda(c, c.clipe)) % 1);
    expect(poses[0]).toBeCloseTo(faseDoGolpe(dupla[0]!.clipe, 0, 10, golpe + 1));
    expect(poses[1]).toBeCloseTo(faseDoGolpe(dupla[1]!.clipe, 0, 10, golpe));
  }
});
