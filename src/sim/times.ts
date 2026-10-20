/**
 * J-COMBATE-TIMES-E-QUATRO-LADOS (R1) — os times. `state.times` mapeia lado -> time; um lado SEM a chave e seu proprio time
 * (o M1: cada um por si), e por isso uma partida sem `times` joga exatamente como sempre. Aliados (mesmo time, lados
 * diferentes) nao se atacam; inimigos sao os de time diferente. O mesmo lado nunca e inimigo de si.
 */
import type { GameState } from './state';

/** O time do lado: o de `state.times`, ou um numero so dele (negativo, para nao colidir com os times 0, 1...). */
export function timeDe(state: Pick<GameState, 'times'>, lado: number): number {
  return state.times?.[String(lado)] ?? -(lado + 1);
}

/**
 * Mesmo time (o mesmo lado conta). Sem `state.times` (o solo e a escaramuca de sempre) e so `a === b`, sem alocar: esta conta roda
 * por unidade e por tick na luta, na IA e na nevoa.
 */
export function mesmoTime(state: Pick<GameState, 'times'>, a: number, b: number): boolean {
  if (state.times === undefined) return a === b;
  return timeDe(state, a) === timeDe(state, b);
}

/**
 * R3 — duas unidades/predios dividem a nevoa? Sem `state.nevoaSeparada` (o padrao) e o mesmo time; com ela (o dono da sala desligou a
 * nevoa dividida) so o proprio lado. Roda por unidade e por tick: sem `times` nem `nevoaSeparada` e so `a === b`.
 */
export function dividemANevoa(state: Pick<GameState, 'times' | 'nevoaSeparada'>, a: number, b: number): boolean {
  if (state.nevoaSeparada === true) return a === b;
  return mesmoTime(state, a, b);
}

export function saoAliados(state: Pick<GameState, 'times'>, a: number, b: number): boolean {
  return a !== b && mesmoTime(state, a, b);
}

/** Lados diferentes e de times diferentes: pode atacar, pode ser alvo da IA, o projetil fere. */
export function saoInimigos(state: Pick<GameState, 'times'>, a: number, b: number): boolean {
  return a !== b && !mesmoTime(state, a, b);
}
