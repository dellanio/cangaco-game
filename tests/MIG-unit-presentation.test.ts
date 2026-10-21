import { expect, it } from 'vitest';
import { legendaDaUnidade, deveAnimar, iniciarPoseParada } from '../src/three/apresentacao';
import { Object3D, AnimationMixer, AnimationClip, NumberKeyframeTrack } from 'three';

it('MIG: parado aplica de verdade o primeiro quadro do walk e pausa a action', () => {
  const root = new Object3D(), mixer = new AnimationMixer(root);
  const clip = new AnimationClip('walk-existente', 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [3, 7])]);
  const action = mixer.clipAction(clip);
  iniciarPoseParada(mixer, action);
  expect(root.position.x).toBe(3);
  expect(action.paused).toBe(true);
  mixer.update(0.5);
  expect(root.position.x).toBe(3);
});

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
