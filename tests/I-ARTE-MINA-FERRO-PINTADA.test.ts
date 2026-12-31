import { expect, it } from 'vitest';

import { mkdirSync, writeFileSync } from 'node:fs';
import { cenarioDaCadeiaDoFerro, avancar } from './helpers/producao-cenario';
import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
it('prepara uma mina ocupada real e comprova que a cadeia continua pelo step', () => {
  const inicial = cenarioDaCadeiaDoFerro(gameData);
  const p = inicial.predios.porId.fe1;
  if (!p || p.estado !== 'completo') throw Error('Fixture sem mina completa');
  const depois = avancar(inicial, 1500, gameData);
  expect(depois.tick).toBe(inicial.tick + 1500);
  const ferroRestante = (s: GameState) => Object.values(s.recursos).filter(r => r.tipo === 'iron_ore').reduce((n, r) => n + r.quantidade, 0);
  expect(ferroRestante(depois)).toBeLessThan(ferroRestante(inicial));
  expect(depois.unidades.porId[p.ocupante!]).toBeDefined();
  const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/mina-ferro-pintada.save.txt', salvar(inicial));
  writeFileSync(dir + '/mina-ferro-pintada-posicao.json', JSON.stringify({ gx: p.gx, gy: p.gy, tick: inicial.tick }));
});

import type { GameState } from '../src/sim/state';

