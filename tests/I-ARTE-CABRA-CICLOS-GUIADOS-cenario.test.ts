import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createInitialState, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { condicaoCheiaDoTipo } from '../src/sim/condicao';
import { tileAndavel } from '../src/sim/pathfinding';
import { gameData } from '../src/sim/data';
import { step } from '../src/sim/tick';
import { salvar } from '../src/sim/save';
import { naVila } from './helpers/ancoras';

const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
function cenario(): { estado: GameState; centro: { gx: number; gy: number } } {
  const s: GameState = { ...createInitialState(1), unidades: { porId: {}, ordem: [] } };
  for (let r = 6; r < 30; r++) for (let dx = -r; dx <= r; dx++) {
    const c = naVila(dx, r);
    let livre = true;
    for (let y = -2; y <= 6 && livre; y++) for (let x = -2; x <= 2 && livre; x++)
      livre = tileAndavel(s, { gx: c.gx + x, gy: c.gy + y }, 'livre', gameData);
    if (livre) return { estado: s, centro: c };
  }
  throw new Error('Cenario Cabra: sem corredor real livre');
}
function soldado(id: string, lado: number, gx: number, gy: number, direcao: number): Unidade {
  return { id, lado, tipo: 'militia', gx, gy, direcao, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo('militia') };
}
function gravar(nome: string, s: GameState): void {
  const u = s.unidades.porId['cabra-previa']!;
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/ciclos-oito-' + nome + '.save.txt', salvar(s));
  writeFileSync(dir + '/ciclos-oito-' + nome + '.json', JSON.stringify({ id: u.id, gx: u.gx, gy: u.gy, tick: s.tick }));
}

test('prepara Cabra em combate real por AttackUnit, sem mudar FSM ou dano pelo render', () => {
  const { estado, centro: c } = cenario();
  const a = soldado('cabra-previa', LADO_DO_JOGADOR, c.gx, c.gy, 4);
  const b = soldado('alvo-previa', LADO_DO_JOGADOR + 1, c.gx, c.gy + 1, 0);
  let s: GameState = { ...estado, unidades: { porId: { [a.id]: a, [b.id]: b }, ordem: [a.id, b.id] } };
  s = step(s, [{ type: 'AttackUnit', unidades: [a.id], alvo: b.id }]);
  expect(s.events.some(e => e.type === 'command-rejected')).toBe(false);
  expect(s.unidades.porId[a.id]?.fsm).toBe('lutando');
  expect(s.unidades.porId[a.id]?.direcao).toBe(4);
  gravar('cabra-combate-s', s);
  for (let i = 0; i < 8; i++) s = step(s, []);
  expect(s.unidades.porId[a.id]?.fsm).toBe('lutando');
  expect(s.unidades.porId[b.id]).toBeDefined();
});

test('prepara caminhada sul real e chegada ociosa para conferir fallback e repouso', () => {
  const { estado, centro: c } = cenario();
  const a = soldado('cabra-previa', LADO_DO_JOGADOR, c.gx, c.gy, 4);
  let s: GameState = { ...estado, unidades: { porId: { [a.id]: a }, ordem: [a.id] } };
  s = step(s, [{ type: 'MoveUnits', unidades: [a.id], destino: { gx: c.gx, gy: c.gy + 4 }, direcao: 4 }]);
  expect(s.events.some(e => e.type === 'command-rejected')).toBe(false);
  expect(s.unidades.porId[a.id]?.fsmData.caminho?.[0]?.gy).toBe(c.gy + 1);
  gravar('cabra-andar-s', s);
  for (let i = 0; i < 120 && s.unidades.porId[a.id]?.fsm !== 'ocioso'; i++) s = step(s, []);
  expect(s.unidades.porId[a.id]?.fsm).toBe('ocioso');
  expect(s.unidades.porId[a.id]?.direcao).toBe(4);
});

for (const [nome, dx, direcao] of [['l', 1, 2], ['o', -1, 6]] as const) {
  test('prepara caminhada real de perfil ' + nome, () => {
    const { estado, centro: c } = cenario();
    const a = soldado('cabra-previa', LADO_DO_JOGADOR, c.gx, c.gy, direcao);
    let s: GameState = { ...estado, unidades: { porId: { [a.id]: a }, ordem: [a.id] } };
    s = step(s, [{ type: 'MoveUnits', unidades: [a.id], destino: { gx: c.gx + dx * 2, gy: c.gy }, direcao }]);
    expect(s.events.some(e => e.type === 'command-rejected')).toBe(false);
    expect(s.unidades.porId[a.id]?.fsmData.caminho?.[0]?.gx).toBe(c.gx + dx);
    gravar('cabra-andar-' + nome, s);
  });
}
