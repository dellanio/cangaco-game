// De longe ninguem conta chapeu: cada bando de quatro ou mais vira um simbolo so, com a arma da maioria. Puro, e so com quem o lado
// local esta vendo: o que se esconde no escuro nao entra na conta, nem no lugar, nem na classe.
import { gameData } from '../../../sim/data';
import { defDaTropa, ehADistancia, naoLuta } from '../../../sim/combate';
import type { GameState } from '../../../sim/state';

/** Na ordem do shader (`materia/marcas.ts`, forma `classe`). */
export const CLASSES = ['lamina', 'haste', 'tiro', 'cavalo'] as const;
export type ClasseDoBando = (typeof CLASSES)[number];
/** Abaixo deste zoom, em pontos por celula, a batalha se le por bando. */
export const DE_LONGE_PX = 30;
/** Bando com menos gente a vista que isto ja se le pelos corpos. */
export const MINIMO_DO_BANDO = 4;
/** Meio lado do simbolo, em pontos da tela: nao muda com o zoom. */
export const MEIO_SIMBOLO_PX = 13;

/** Quem luta contra cavalo com vantagem e quem traz a arma comprida. */
export function classeDaTropa(tipo: string): ClasseDoBando | null {
  const def = defDaTropa(tipo, gameData);
  if (def === null || naoLuta(tipo, gameData)) return null;
  if (def.montado === true) return 'cavalo';
  if (ehADistancia(tipo, gameData)) return 'tiro';
  return def.attackVsCavalo > 0 ? 'haste' : 'lamina';
}

export interface BandoDeLonge { readonly lado: number; readonly classe: ClasseDoBando; readonly membros: readonly string[] }

export function bandosDeLonge(estado: GameState, aVista: (id: string) => boolean): BandoDeLonge[] {
  const lista: BandoDeLonge[] = [];
  for (const g of estado.grupos?.lista ?? []) {
    const conta = [0, 0, 0, 0]; const membros: string[] = []; let lado = -1;
    for (const id of g.membros) {
      const u = estado.unidades.porId[id];
      const classe = u === undefined || !aVista(id) ? null : classeDaTropa(u.tipo);
      if (classe === null) continue;
      membros.push(id); lado = u!.lado; conta[CLASSES.indexOf(classe)]! += 1;
    }
    if (membros.length >= MINIMO_DO_BANDO) lista.push({ lado, classe: CLASSES[conta.indexOf(Math.max(...conta))]!, membros });
  }
  return lista;
}
