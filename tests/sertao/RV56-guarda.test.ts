import { expect, it } from 'vitest';
import { acervoDoDisco } from './apoio';

it('RV56 • três troncos com triângulos próprios em cada nível da milícia', () => {
  const modelos = acervoDoDisco().gente;
  const niveis = modelos.get('militia')!.niveis;
  expect(niveis).toHaveLength(3);
  let anterior = Infinity;
  for (const g of niveis) {
    const ind = g.getIndex()!, dados = g.getAttribute('aDados');
    const contagens = [0, 0, 0];
    for (let i = 0; i < ind.count; i += 3) {
      const a = ind.getX(i), b = ind.getX(i + 1), c = ind.getX(i + 2);
      const m = -dados.getW(a);
      if (m <= 0) continue;
      if (m > 3 || dados.getW(b) !== -m || dados.getW(c) !== -m) throw new Error('Costura entre corpos');
      contagens[m - 1] = contagens[m - 1]! + 1;
    }
    expect(Math.min(...contagens)).toBeGreaterThan(0);
    expect(new Set(contagens).size).toBe(3);
    expect(contagens[0]).toBeLessThan(anterior);
    anterior = contagens[0]!;
  }
});
