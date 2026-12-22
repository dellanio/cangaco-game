/** Os testes de batalha da Fase K (bloco B2) lutam num retangulo de chao livre, sem coordenada escrita: ele e achado no
 *  mapa, e vale igual no mundo deslocado. */
import { gameData } from '../../src/sim/data';
import { condicaoCheiaDoTipo } from '../../src/sim/condicao';
import { tileAndavel } from '../../src/sim/pathfinding';
import { createInitialState } from '../../src/sim/state';
import type { GameEvent, GameState, Unidade } from '../../src/sim/state';
import { ancoraDaVila } from './ancoras';

export const SUL = 4;
export const NORTE = 0;
export const LESTE = 2;
export const OESTE = 6;

export function soldado(id: string, tipo: string, lado: number, gx: number, gy: number, direcao?: number): Unidade {
  return {
    lado, id, tipo, gx, gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo),
    ...(direcao === undefined ? {} : { direcao }),
  };
}

export function com(s: GameState, ...us: readonly Unidade[]): GameState {
  const porId = { ...s.unidades.porId };
  const ordem = [...s.unidades.ordem];
  for (const u of us) {
    if (porId[u.id] === undefined) ordem.push(u.id);
    porId[u.id] = u;
  }
  return { ...s, unidades: { porId, ordem } };
}

/** O estado inicial sem ninguem, com tudo a vista: a nevoa tem teste proprio. */
export function campoVazio(): GameState {
  const { descoberto: _d, ...s } = createInitialState(1);
  void _d;
  return { ...s, unidades: { porId: {}, ordem: [] } };
}

/** O canto do retangulo andavel de `largura` x `altura` mais perto da vila. */
export function campoAberto(s: GameState, largura: number, altura: number): { gx: number; gy: number } {
  const vila = ancoraDaVila();
  const mapa = gameData.mapa;
  // soma acumulada dos tiles fechados: o retangulo esta livre quando a conta da zero
  const fechados = new Int32Array((mapa.largura + 1) * (mapa.altura + 1));
  const em = (x: number, y: number): number => fechados[y * (mapa.largura + 1) + x] ?? 0;
  for (let y = 0; y < mapa.altura; y += 1) {
    for (let x = 0; x < mapa.largura; x += 1) {
      const fechado = tileAndavel(s, { gx: x, gy: y }, 'livre', gameData) ? 0 : 1;
      fechados[(y + 1) * (mapa.largura + 1) + x + 1] = fechado + em(x, y + 1) + em(x + 1, y) - em(x, y);
    }
  }
  let melhor: { gx: number; gy: number; d: number } | null = null;
  for (let gy = 1; gy + altura < mapa.altura; gy += 1) {
    for (let gx = 1; gx + largura < mapa.largura; gx += 1) {
      if (em(gx + largura, gy + altura) - em(gx, gy + altura) - em(gx + largura, gy) + em(gx, gy) !== 0) continue;
      const d = Math.abs(gx - vila.gx) + Math.abs(gy - vila.gy);
      if (melhor === null || d < melhor.d) melhor = { gx, gy, d };
    }
  }
  if (melhor === null) throw new Error(`fixture: nao ha ${largura} x ${altura} livres no mapa`);
  return { gx: melhor.gx, gy: melhor.gy };
}

export const eventosDe = <T extends GameEvent['type']>(events: readonly GameEvent[], tipo: T): Extract<GameEvent, { type: T }>[] =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === tipo);
