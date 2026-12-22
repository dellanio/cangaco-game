/**
 * K-COMBATE-CAVALO-NA-VELOCIDADE-DELE — quem vai montado anda na velocidade montada do dado (GDD §6.4: 1,66 para 1 a pe).
 * Aceite no BUILD_PLAN.md (Fase K, bloco B2).
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { custoDoPassoDaUnidade } from '../src/sim/carga';
import { chaveDeTile } from '../src/sim/estradas';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, LESTE, soldado } from './helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 30, 12);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const tropa = [...gameData.unidades.militares.tipos, ...gameData.unidades.mercenarios.tipos];
const montados = tropa.filter((t) => t.montado === true).map((t) => t.id);
const passo = (s: GameState, tipo: string, dx: number, dy: number): number => custoDoPassoDaUnidade(s, soldado('u', tipo, 0, em(5, 5).gx, em(5, 5).gy), em(5 + dx, 5 + dy));

describe('K-COMBATE-CAVALO-NA-VELOCIDADE-DELE', () => {
  it('o custo do passo e o do dado, a pe ou montado, no chao, na diagonal e na rua', () => {
    expect(montados.length).toBeGreaterThanOrEqual(3);
    const { ticksPorTile, ticksPorTileDiagonal } = gameData.movimento;
    const naRua: GameState = { ...base, estradas: { ...base.estradas, [chaveDeTile(em(6, 5))]: true, [chaveDeTile(em(6, 6))]: true } };
    for (const { id } of tropa) {
      const modo = montados.includes(id) ? 'montado' : 'aPe';
      expect(Object.values(ticksPorTile[modo]), id).toContain(passo(base, id, 1, 0));
      expect(Object.values(ticksPorTileDiagonal[modo]), id).toContain(passo(base, id, 1, 1));
      expect(passo(naRua, id, 1, 0), id).toBe(ticksPorTile[modo].estrada);
      expect(passo(naRua, id, 1, 1), id).toBe(ticksPorTileDiagonal[modo].estrada);
    }
    for (const id of montados) expect(passo(base, id, 1, 0)).toBeLessThan(passo(base, 'militia', 1, 0));
  });

  it('numa corrida de 20 tiles, o montado chega no tempo dele', () => {
    const correr = (tipo: string): number => {
      let s = step(com(base, soldado('u', tipo, 0, em(2, 5).gx, em(2, 5).gy, LESTE)), [{ type: 'MoveUnits', unidades: ['u'], destino: em(22, 5) }], gameData);
      let t = 1;
      for (; t < 400 && (s.unidades.porId['u'] as Unidade).gx !== em(22, 5).gx; t += 1) s = step(s, [], gameData);
      return t;
    };
    const aPe = correr('militia');
    for (const id of montados) expect(correr(id) / aPe, id).toBeCloseTo(passo(base, id, 1, 0) / passo(base, 'militia', 1, 0), 1);
  });

  it('civil e infantaria andam como antes', () => {
    expect(passo(base, 'serf', 1, 0)).toBe(passo(base, 'militia', 1, 0));
    expect(passo(base, 'priest', 1, 1)).toBe(passo(base, 'militia', 1, 1));
  });
});
