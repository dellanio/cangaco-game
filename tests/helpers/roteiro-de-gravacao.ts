/**
 * J-SAVE-GRAVACAO-E-HASH — o roteiro de comandos que a fixture de referencia e os testes das fases
 * J usam: uma escaramuca de 3 000 ticks com construir, rua, treinar, marchar e atacar em ticks
 * variados. Os pontos de construcao saem do `canPlace` no estado inicial, nao de coordenada fixa.
 */
import type { Command } from '../../src/sim/commands';
import { gameData } from '../../src/sim/data';
import { criarEscaramuca } from '../../src/sim/cenario';
import { canPlace } from '../../src/sim/placement';
import { centroDaVila } from '../../src/sim/selectors';
import { ID_DA_ESCOLA, ID_DO_QUARTEL, LADO_DA_IA, LADO_DO_JOGADOR } from '../../src/sim/state';
import type { GameState } from '../../src/sim/state';

export const SEMENTE_DO_ROTEIRO = gameData.economia.estadoInicial.semente;
export const TICKS_DO_ROTEIRO = 3000;

export function escaramucaDoRoteiro(): GameState {
  return criarEscaramuca(SEMENTE_DO_ROTEIRO);
}

function primeiroLivre(s: GameState, tipo: string, deslocamento: number): { gx: number; gy: number } {
  const c = centroDaVila(s);
  const cx = Math.round(c.gx);
  const cy = Math.round(c.gy);
  let achados = 0;
  for (let raio = 3; raio < 30; raio += 1) {
    for (let dy = -raio; dy <= raio; dy += 1) {
      for (let dx = -raio; dx <= raio; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
        if (canPlace(s, tipo, cx + dx, cy + dy).ok) {
          if (achados === deslocamento) return { gx: cx + dx, gy: cy + dy };
          achados += 1;
        }
      }
    }
  }
  throw new Error(`roteiro: nao ha lugar para '${tipo}'`);
}

/** Tick -> comandos. Os ids (predios e unidades) vem do estado inicial: sao estaveis. */
export function roteiroDaEscaramuca(s0: GameState): ReadonlyMap<number, readonly Command[]> {
  const escola = s0.predios.ordem.find((id) => s0.predios.porId[id]?.tipo === ID_DA_ESCOLA);
  const quartel = s0.predios.ordem.find((id) => {
    const p = s0.predios.porId[id];
    return p?.tipo === ID_DO_QUARTEL && p.lado === LADO_DO_JOGADOR;
  });
  const tropa = s0.unidades.ordem.filter((id) => {
    const u = s0.unidades.porId[id];
    return u?.lado === LADO_DO_JOGADOR && u.tipo === gameData.escaramuca.tropaDoJogador.tipo;
  });
  const alvo = s0.predios.ordem.find((id) => s0.predios.porId[id]?.lado === LADO_DA_IA);
  const lenha = primeiroLivre(s0, 'woodcutters', 0);
  const pedra = primeiroLivre(s0, 'quarry', 0);
  const c = centroDaVila(s0);
  const gx = Math.round(c.gx);
  const gy = Math.round(c.gy);
  const r = new Map<number, readonly Command[]>();
  r.set(5, [{ type: 'PlaceBlueprint', buildingId: 'woodcutters', ...lenha }]);
  r.set(12, [{ type: 'PlaceRoad', tiles: Array.from({ length: 6 }, (_, i) => ({ gx: gx + i, gy })) }]);
  r.set(40, [{ type: 'PlaceBlueprint', buildingId: 'quarry', ...pedra }]);
  if (escola !== undefined) r.set(60, [{ type: 'EnqueueTraining', predio: escola, unidade: 'laborer' }]);
  if (quartel !== undefined) r.set(150, [{ type: 'TrainSoldier', predio: quartel, tipo: gameData.escaramuca.tropaDoJogador.tipo }]);
  r.set(300, [{ type: 'PlaceRoad', tiles: Array.from({ length: 5 }, (_, i) => ({ gx, gy: gy + 1 + i })) }]);
  if (tropa.length > 0) {
    r.set(900, [{ type: 'MoveUnits', unidades: tropa, destino: { gx: gx + 8, gy: gy + 4 } }]);
    if (alvo !== undefined) r.set(2000, [{ type: 'AttackBuilding', unidades: tropa, predio: alvo }]);
  }
  r.set(2400, [{ type: 'DemolishRoad', tiles: [{ gx: gx + 5, gy }] }]);
  return r;
}
