import { expect, it } from 'vitest';
import { andar, nascer } from '../../src/three/sertao/gente/corpo';
import { acervoDoDisco } from './apoio';
import { abrirEsqueleto, distancia, OSSO } from './esqueleto';

it('RV58 • dois gestos da mão livre e empunhadura contínua da espera até a marcha', () => {
  const pe = acervoDoDisco().poses.pe;
  const e = abrirEsqueleto(pe);
  const baixo = pe.clipes['lamina.parado']!;
  const alto = { ...baixo, de: pe.guardaAlta!.get(baixo)! };
  const punho = e.pivo(OSSO.maoD);
  let separacao = 0;
  for (let i = 0; i < baixo.quadros * 2; i++) {
    const fase = i / (2 * baixo.quadros);
    const ponto = (clipe: typeof baixo, osso: number) => e.noClipe(clipe, fase, osso, punho);
    separacao = Math.max(separacao, distancia(
      e.noClipe(alto, fase, OSSO.maoE, e.pivo(OSSO.maoE)),
      e.noClipe(baixo, fase, OSSO.maoE, e.pivo(OSSO.maoE)),
    ));
    for (const clipe of [alto, baixo]) {
      expect(distancia(ponto(clipe, OSSO.maoD), ponto(clipe, OSSO.arma))).toBeLessThan(0.003);
    }
  }
  expect(separacao).toBeGreaterThan(0.18);
  const g = { x: 3, z: 4, giro: 0, clipe: null, carga: null, recarga: null, ferramenta: false };
  for (const repouso of [baixo, alto]) {
    const clipes = { ...pe.clipes, 'lamina.parado': repouso };
    const c = nascer('u17', 'militia', 0, 'pe', 'lamina', g, clipes);
    andar(c, g, clipes, 10, false);
    for (let i = 1; i <= 2; i++) {
      const antes = e.noCorpo(c, 1, OSSO.maoD, punho);
      andar(c, { ...g, z: g.z + 0.16 * i }, clipes, 10, false);
      expect(c.nome).toBe('lamina.marchar');
      expect(distancia(antes, e.noCorpo(c, 0, OSSO.maoD, punho))).toBeLessThan(0.001);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        expect(distancia(e.noCorpo(c, t, OSSO.maoD, punho), e.noCorpo(c, t, OSSO.arma, punho))).toBeLessThan(0.003);
      }
    }
    expect(c.peso1).toBe(1);
  }
});
