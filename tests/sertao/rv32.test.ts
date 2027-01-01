import { lugarDaInsignia } from '../../src/three/sertao/sinais/insignias';
import { expect, it } from 'vitest';
import { acervoDoDisco } from './apoio';
import { abrirEsqueleto, distancia, OSSO } from './esqueleto';

const { pe, montado } = acervoDoDisco().poses;
const e = abrirEsqueleto(pe);
it.each(['haste.parado', 'lamina.parado', 'haste.atacar', 'lamina.atacar'])('%s tem duas guardas e uma empunhadura', nome => {
  const c = pe.clipes[nome]!;
  const alta = { ...c, de: pe.guardaAlta!.get(c)! };
  const arma = OSSO.arma, raiz = e.pivo(arma);
  expect(alta.de).toBeGreaterThan(c.de);
  expect(e.linha(alta.de, arma)).toEqual(e.linha(alta.de + c.quadros, arma));
  let diferentes = 0;
  for (let i = 0; i <= c.quadros; i++) {
    const t = i / c.quadros;
    expect(distancia(e.noClipe(alta, t, arma, raiz), e.noClipe(c, t, arma, raiz))).toBeLessThan(0.002);
    expect(e.linha(alta.de + i, OSSO.maoD)).toEqual(e.linha(c.de + i, OSSO.maoD));
    if (distancia(e.noClipe(alta, t, arma, [0, 1, 0]), e.noClipe(c, t, arma, [0, 1, 0])) > 0.03) diferentes++;
  }
  expect(diferentes).toBeGreaterThan(0);
  if (c.golpe !== undefined) for (const t of [c.golpe, c.golpe + 0.5]) {
    expect(e.noClipe(alta, t, arma, [0, 1, 0])).toEqual(e.noClipe(c, t, arma, [0, 1, 0]));
  }
});
it('reutiliza a textura sem duplicar a cavalaria', () => {
  expect(pe.guardaAlta!.size).toBe(4);
  expect(montado.guardaAlta).toBeUndefined();
  expect(montado.textura).toBe(pe.textura);
});

it('afasta o disco da linha adversária e preserva o centro livre', () => {
  const centro = { x: 150, y: 100, rx: 8, ry: 8, lado: 0 };
  const frente = { ...centro, y: 52, lado: 1 };
  const lugar = (y: number) => lugarDaInsignia(150, 100, 300, 200, [], [centro, { ...frente, y }], [], 0);
  expect(lugar(52).dy).toBeGreaterThanOrEqual(-0.001);
  expect(lugar(148).dy).toBeLessThanOrEqual(0.001);
  expect(lugarDaInsignia(150, 100, 300, 200, [], [frente], [], 0)).toEqual({ dx: 0, dy: 0 });
});
