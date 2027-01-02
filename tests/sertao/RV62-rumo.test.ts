import { expect, it } from 'vitest';
import { guardaCurta, soltandoAsRedeas, vigiaNaSela } from '../../src/three/sertao/gente/familia-de-gente';
import { MOSTRA } from '../../src/three/sertao/gente/material';

const base = { tipo: 'militia', nome: 'lamina.parado', afundou: 0, desdeOGolpe: 7, desdeAPancada: 7 };

it('RV62 • a guarda curta só acompanha a milícia em espera ou deslocamento', () => {
  for (const acao of ['parado', 'andar', 'marchar', 'correr']) {
    expect(guardaCurta({ ...base, nome: 'lamina.' + acao })).toBe(MOSTRA.guardaCurta);
  }
  for (const tipo of ['axe_fighter', 'scout', 'lance_carrier', 'bowman', 'crossbowman']) {
    expect(guardaCurta({ ...base, tipo })).toBe(0);
  }
  expect(MOSTRA.guardaCurta & 0xffff).toBe(0);
});

it('RV62 • não inclina a arma no golpe, na reação ou na queda', () => {
  for (const caso of [{ nome: 'lamina.atacar' }, { nome: 'lamina.reagir' }, { nome: 'lamina.cair' },
    { afundou: 0.01 }, { desdeOGolpe: 6 }, { desdeAPancada: 6 }]) {
    expect(guardaCurta({ ...base, ...caso })).toBe(0);
  }
});

it('RV62 • a vigília na sela cessa na saída, reação e investida', () => {
  const vigia = { ...base, familia: 'montado' as const, nome: 'monta.parado' };
  expect(vigiaNaSela(vigia)).toBe(MOSTRA.vigia);
  expect(vigiaNaSela({ ...vigia, familia: 'pe' })).toBe(0);
  expect(vigiaNaSela({ ...vigia, desdeAPancada: 0 })).toBe(0);
  for (const acao of ['andar', 'marchar', 'correr', 'atacar', 'cair']) {
    expect(vigiaNaSela({ ...vigia, nome: 'monta.' + acao })).toBe(0);
  }
});

it('RV62 • desfaz o giro até o fim da transição de repouso para a marcha', () => {
  const c = { familia: 'montado' as const, nome: 'monta.andar', peso0: 0.2, afundou: 0 };
  expect(soltandoAsRedeas(c, true)).toBe(MOSTRA.soltando);
  expect(soltandoAsRedeas(c, false)).toBe(0);
  expect(soltandoAsRedeas({ ...c, peso0: 1 }, true)).toBe(0);
  expect(soltandoAsRedeas({ ...c, familia: 'pe' }, true)).toBe(0);
});
