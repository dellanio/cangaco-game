/**
 * J-SAVE-LADO-DO-COMANDO — um estado com DOIS lados humanos (0 e 2) e nenhuma IA: a escaramuca sem paz, com a
 * vila do lado 1 (a da IA) passada para o lado 2. Cada lado tem armazem, escola e tropa. O `descoberto` e o de
 * cada lado humano. Base do teste de posse e (adaptada) do M3.
 */
import { criarEscaramuca } from '../../src/sim/cenario';
import { gameData } from '../../src/sim/data';
import { descobertoInicial } from '../../src/sim/nevoa';
import { LADO_DA_IA } from '../../src/sim/state';
import type { GameState } from '../../src/sim/state';

/** O lado do segundo humano. */
export const LADO_B = 2;
/** O lado do primeiro humano (o do jogador do solo). */
export const LADO_A = 0;

export function doisHumanos(semente: number = gameData.economia.estadoInicial.semente): GameState {
  const e = criarEscaramuca(semente, gameData, { pazMinBase: 0 });
  const paraB = <T extends { readonly lado: number }>(x: T): T => (x.lado === LADO_DA_IA ? { ...x, lado: LADO_B } : x);
  const predios = Object.fromEntries(Object.entries(e.predios.porId).map(([id, p]) => [id, paraB(p)]));
  const unidades = Object.fromEntries(Object.entries(e.unidades.porId).map(([id, u]) => [id, paraB(u)]));
  const { ia: _ia, pazAteTick: _paz, ...resto } = e;
  const s: GameState = {
    ...resto,
    ladosHumanos: [LADO_A, LADO_B],
    predios: { ...e.predios, porId: predios },
    unidades: { ...e.unidades, porId: unidades },
  };
  return { ...s, descoberto: descobertoInicial(s, gameData) };
}

export const prediosDe = (s: GameState, lado: number): string[] => s.predios.ordem.filter((id) => s.predios.porId[id]?.lado === lado);
export const unidadesDe = (s: GameState, lado: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]?.lado === lado);
export const militaresDe = (s: GameState, lado: number): string[] =>
  unidadesDe(s, lado).filter((id) => ['militia', 'bowman'].includes(s.unidades.porId[id]?.tipo ?? ''));

// ---- achados de lugar (usados pelos roteiros dos testes de rede) ----
import { canPlaceRoad } from '../../src/sim/estradas';
import { canPlace } from '../../src/sim/placement';
import { centroDaVila } from '../../src/sim/selectors';

/** O primeiro lugar livre para `tipo` em volta da vila de `lado`. */
export function lugarLivre(s: GameState, tipo: string, lado: number, pulo = 0): { gx: number; gy: number } {
  const c = centroDaVila(s, gameData, lado);
  const cx = Math.round(c.gx);
  const cy = Math.round(c.gy);
  let achados = 0;
  for (let raio = 3; raio < 30; raio += 1) {
    for (let dy = -raio; dy <= raio; dy += 1) {
      for (let dx = -raio; dx <= raio; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
        if (canPlace(s, tipo, cx + dx, cy + dy).ok) {
          if (achados === pulo) return { gx: cx + dx, gy: cy + dy };
          achados += 1;
        }
      }
    }
  }
  throw new Error(`sem lugar para ${tipo} perto do lado ${lado}`);
}

/** Tres tiles em fila onde a rua e aceita, perto da vila de `lado`. */
export function trechoDeRua(s: GameState, lado: number): Array<{ gx: number; gy: number }> {
  const c = centroDaVila(s, gameData, lado);
  const cx = Math.round(c.gx);
  const cy = Math.round(c.gy);
  for (let dy = 4; dy < 30; dy += 1) {
    for (let dx = -10; dx < 10; dx += 1) {
      const tiles = [0, 1, 2].map((i) => ({ gx: cx + dx + i, gy: cy + dy }));
      const r = canPlaceRoad(s, tiles, gameData);
      if (r.ok && r.novos.length === tiles.length) return tiles;
    }
  }
  throw new Error(`sem trecho de rua perto do lado ${lado}`);
}
