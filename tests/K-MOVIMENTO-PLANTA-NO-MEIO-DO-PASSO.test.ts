/**
 * K-MOVIMENTO-PLANTA-NO-MEIO-DO-PASSO (BUILD_PLAN.md, Fase K) — plantaram uma casa na celula para onde o civil ja dava o passo. A FSM
 * refazia o caminho e `comPassoComecadoTerminado` devolvia o passo antigo, que nao cabe mais: a cada tick, para sempre.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { caixaDeTipo } from '../src/sim/footprint';
import { canPlace } from '../src/sim/placement';
import { createInitialState } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { doisHumanos, LADO_A, trechoDeRua } from './helpers/dois-humanos';

/** Uma planta de torre que cobre a celula, onde a regra a aceita; `null`: nao ha. */
function plantaSobre(s: GameState, t: { gx: number; gy: number }): { gx: number; gy: number } | null {
  const c = caixaDeTipo('woodcutters', 0, 0, gameData);
  if (c === null) return null;
  for (let y = c.y0; y < c.y1; y += 1) for (let x = c.x0; x < c.x1; x += 1) {
    const p = { gx: t.gx - x, gy: t.gy - y };
    if (canPlace(s, 'woodcutters', p.gx, p.gy, gameData).ok) return p;
  }
  return null;
}
/** Anda ate `quem` estar no meio de um passo numa celula onde cabe uma planta. */
function noMeioDoPasso(s0: GameState, quem: (u: Unidade) => boolean): { s: GameState; id: string; planta: { gx: number; gy: number } } {
  let s = s0;
  for (let i = 0; i < 1500; i += 1) {
    s = step(s, [], gameData);
    for (const id of s.unidades.ordem) {
      const u = s.unidades.porId[id] as Unidade; const t = u.fsmData.caminho?.[0];
      if (!quem(u) || t === undefined || (u.fsmData.progresso ?? 0) < 1 || (u.fsmData.caminho ?? []).length < 3) continue;
      const planta = plantaSobre(s, t);
      if (planta !== null) return { s, id, planta };
    }
  }
  throw new Error('fixture: ninguem deu um passo onde cabe uma planta');
}
const comPredioLiberado = (s: GameState): GameState => ({ ...s, tiposJaConstruidos: [...new Set([...s.tiposJaConstruidos, 'schoolhouse', 'quarry', 'woodcutters', 'sawmill'])] });

describe('K-MOVIMENTO-PLANTA-NO-MEIO-DO-PASSO', () => {
  it.each(['laborer', 'serf'])('o %s contorna a planta e segue', (tipo) => {
    let s = comPredioLiberado(tipo === 'laborer' ? createInitialState(1) : doisHumanos());
    s = step(s, [{ type: 'PlaceRoad', tiles: trechoDeRua(s, LADO_A) }], gameData);
    const cena = noMeioDoPasso(s, (u) => u.lado === LADO_A && u.tipo === tipo);
    s = step(cena.s, [{ type: 'PlaceBlueprint', buildingId: 'woodcutters', ...cena.planta }], gameData);
    expect(s.events.some((e) => e.type === 'command-rejected')).toBe(false);
    const de = s.unidades.porId[cena.id] as Unidade;
    let parado = 0; let maior = 0; let antes = de;
    for (let i = 0; i < 80; i += 1) {
      s = step(s, [], gameData);
      const u = s.unidades.porId[cena.id] as Unidade;
      parado = u.gx === antes.gx && u.gy === antes.gy && (u.fsmData.caminho ?? []).length > 0 ? parado + 1 : 0;
      maior = Math.max(maior, parado); antes = u;
    }
    // o passo mais caro a pe leva 10 ticks; duas esperas de fila cabem em 30
    expect(maior, `${cena.id} em ${antes.gx},${antes.gy}, ${antes.fsm}`).toBeLessThan(30);
    expect([antes.gx, antes.gy]).not.toEqual([de.gx, de.gy]);
  });
});
