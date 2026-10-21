import { expect, it } from 'vitest';
import { legendaDaUnidade, deveAnimar } from '../src/three/apresentacao';

it('MIG: carga e trabalho são indicadores do estado real, não clips inventados', () => {
  expect(legendaDaUnidade({ tipo: 'woodcutter', fsm: 'colhendo', fsmData: {} }, true)).toBe('woodcutter · colhendo');
  expect(legendaDaUnidade({ tipo: 'serf', fsm: 'carregando', fsmData: { carga: 'tree_trunk' } }, true)).toBe('serf · carregando · tree_trunk');
  expect(legendaDaUnidade({ tipo: 'laborer', fsm: 'construindo', fsmData: {} }, false)).toBe('sem asset 3D: laborer · construindo');
});
it('MIG: esqueletos fora da tela não atualizam; os distantes usam cadência menor', () => {
  expect(deveAnimar(50, false, false)).toBe(false);
  expect(deveAnimar(50, true, false)).toBe(false);
  expect(deveAnimar(70, true, false)).toBe(true);
  expect(deveAnimar(70, true, true)).toBe(false);
  expect(deveAnimar(210, true, true)).toBe(true);
});
