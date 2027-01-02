import { expect, it } from 'vitest';
import { esculpirMilicia } from '../../src/three/sertao/gente/milicia';
import { identificarComandante, rumoDaTropa } from '../../src/three/sertao/visao/comandante';
import { acervoDoDisco } from './apoio';

it('RV55 • só identifica o cavaleiro inimigo visível de Itabaiana', () => {
  const fase = 'fase-07-itabaiana';
  expect(identificarComandante(fase, 1, 'knight', true)).toBe('Vicente');
  expect(identificarComandante(fase, 1, 'knight', false)).toBe('');
  expect(identificarComandante(fase, 0, 'knight', true)).toBe('');
  expect(identificarComandante(fase, 1, 'militia', true)).toBe('');
  expect(identificarComandante(undefined, 1, 'knight', true)).toBe('');
});

it('RV55 • a projeção do ventre muda de perfil em cada nível da milícia', () => {
  for (const g of acervoDoDisco().gente.get('militia')!.niveis) {
    const a = esculpirMilicia(g, true).getAttribute('position');
    const b = esculpirMilicia(g, false).getAttribute('position');
    let frente = 0;
    for (let i = 0; i < a.count; i++) {
      if (a.getY(i) > 0.4 && a.getY(i) < 0.57) frente = Math.max(frente, a.getZ(i) - b.getZ(i));
    }
    expect(frente).toBeGreaterThan(0.035);
  }
});

it('RV55 • a direção do grupo acompanha a projeção, sem prometer uma rota', () => {
  expect(rumoDaTropa(-300, 20, 66.7)).toBe('←  Tropa · 67 casas em linha reta');
  expect(rumoDaTropa(10, -10, 20).startsWith('↗')).toBe(true);
});
