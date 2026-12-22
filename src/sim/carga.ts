/**
 * C-COMBATE-01b (storm attack) — o que a carga precisa e que o desenho tambem le: o nome do
 * estado, quem pode carregar e quanto custa o passo. O comando e o sistema estao em
 * `systems/carga.ts`; isto fica fora dele para `selectors.ts` interpolar o passo sem puxar
 * os sistemas.
 */
import type { GameState, Unidade } from './state';
import type { GameData } from './data/types';
import type { TileDeGrid } from './estradas';
import { gameData } from './data';
import { classeDaUnidade } from './condicao';
import { defDaTropa, ehADistancia, naoLuta } from './combate';
import { custoDoPasso } from './pathfinding';
import { faseNoTick } from './clima';

export const FSM_EM_CARGA = 'em_carga';

/** `stormAttack.apenas` admite o tipo? `infantariaCorpoACorpo`: militar que nao atira e nao
 *  e montado (KM_Defaults.pas:685-696). O valor e o unico que `data-rules` aceita. */
export function carregaNaInvestida(tipo: string, dados: GameData = gameData): boolean {
  if (dados.combate.stormAttack.apenas !== 'infantariaCorpoACorpo') return false;
  const def = defDaTropa(tipo, dados);
  // I-COMBATE-PADRE-SEM-INVESTIDA: quem nao luta (o padre) nao investe; o golpe dele e a conversao
  return classeDaUnidade(tipo, dados) === 'militar' && def !== null && !ehADistancia(tipo, dados) && def.montado !== true
    && !naoLuta(tipo, dados);
}

/** A unidade esta em carga e a carga nao aceita ordem: `MoveUnits`, `AttackUnit` e
 *  `AttackBuilding` a pulam. */
export function emCargaIncontrolavel(u: Unidade | undefined, dados: GameData = gameData): boolean {
  return u !== undefined && u.fsm === FSM_EM_CARGA && dados.combate.stormAttack.incontrolavel;
}

/** Ticks do passo de `u` para `para`: o de `custoDoPasso`, a pe ou montado (`units.json: montado`), e em carga dividido por
 *  `stormAttack.multiplicadorVelocidade` (arredondado, nunca abaixo de 1). */
export function custoDoPassoDaUnidade(
  state: GameState, u: Unidade, para: TileDeGrid, dados: GameData = gameData,
): number {
  const modo = defDaTropa(u.tipo, dados)?.montado === true ? 'montado' : 'aPe';
  const custo = custoDoPasso(state.estradas, { gx: u.gx, gy: u.gy }, para, dados, modo);
  const fase = faseNoTick(state.tick, dados);
  const sazonal = fase === null ? undefined : dados.clima.ciclo[fase.indice];
  if ((sazonal?.multiplicadorVelocidade ?? 1) !== 1) {
    const convertido = sazonal?.custosDeMovimento?.[custo];
    if (convertido === undefined) throw new Error('Custo sazonal ausente: recarregue os dados de movimento pelo loader');
    return u.fsm === FSM_EM_CARGA ? convertido.investida : convertido.normal;
  }
  if (u.fsm !== FSM_EM_CARGA) return custo;
  return Math.max(1, Math.round(custo / dados.combate.stormAttack.multiplicadorVelocidade));
}
