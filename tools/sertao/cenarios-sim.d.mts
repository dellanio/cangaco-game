import type { GameState } from '../../src/sim/state';
import type { GameData } from '../../src/sim/data/types';
import type { ComandoComLado } from '../../src/sim/commands';

export interface Cenario { readonly estado: GameState; readonly comandos: (tick: number) => readonly ComandoComLado[]; readonly ordemAte?: number }
export const FASE: string;
export const AQUECIMENTO: number;
export const A_CADA: number;
export function criarCenarios(m: {
  readonly criarFase: (id: string, dados: GameData) => GameState;
  readonly tileAndavel: (state: GameState, tile: { gx: number; gy: number }, modo: 'livre', dados: GameData) => boolean;
  readonly dados: GameData;
  readonly k?: number;
}): Readonly<Record<string, () => Cenario>>;
