// O que o bando na mao precisa saber da luta: quem o ameaca, quem ele mira, quem dele atira, quem esta sendo convertido e
// quanto de vida falta. Puro: tudo sai do estado, e nada do que o lado local nao ve.
import { gameData } from '../../../sim/data';
import { ehADistancia } from '../../../sim/combate';
import type { GameState, Unidade } from '../../../sim/state';
import { FSM_CONVERTENDO, FSM_INDO_CONVERTER } from '../../../sim/systems/padre';
import { hpMaximoDoTipo } from '../../../sim/vida';
import type { VisaoLocal } from '../ponte/visao-local';

type Olho = Pick<VisaoLocal, 'unidade' | 'predio'>;

export interface LutaDoBando {
  /** Os inimigos que lutam com o bando, pela memoria dele. */
  readonly ameacas: readonly string[];
  /** Unidades e predios que a ordem do bando manda atacar ou converter. */
  readonly alvos: readonly string[];
  readonly atiradores: readonly Unidade[];
  /** Para onde os bandos marcham: o lugar do lider e a frente (0..7), enquanto a ordem dura. */
  readonly destinos: readonly { readonly gx: number; readonly gy: number; readonly direcao: number }[];
}
export const SEM_LUTA: LutaDoBando = { ameacas: [], alvos: [], atiradores: [], destinos: [] };

export function lutaDoBando(estado: GameState, tropa: readonly string[], olho: Olho): LutaDoBando {
  if (tropa.length === 0) return SEM_LUTA;
  const mao = new Set(tropa);
  const ameacas = new Set<string>();
  const alvos = new Set<string>();
  const destinos: { gx: number; gy: number; direcao: number }[] = [];
  const mirar = (id: string): void => { if ((estado.unidades.porId[id] !== undefined && olho.unidade(id)) || (estado.predios.porId[id] !== undefined && olho.predio(id))) alvos.add(id); };
  for (const g of estado.grupos?.lista ?? []) {
    if (!g.membros.some((id) => mao.has(id))) continue;
    for (const id of g.agressores ?? []) if (estado.unidades.porId[id] !== undefined && olho.unidade(id)) ameacas.add(id);
    if (g.ordem?.tipo === 'atacar-unidade') mirar(g.ordem.alvo);
    else if (g.ordem?.tipo === 'atacar-predio') mirar(g.ordem.predio);
    else if (g.ordem?.tipo === 'marchar' && g.lugar !== undefined) destinos.push({ gx: g.lugar.gx, gy: g.lugar.gy, direcao: g.direcao });
  }
  const atiradores: Unidade[] = [];
  for (const id of tropa) {
    const u = estado.unidades.porId[id];
    if (u === undefined) continue;
    if (ehADistancia(u.tipo, gameData)) atiradores.push(u);
    if ((u.fsm === FSM_CONVERTENDO || u.fsm === FSM_INDO_CONVERTER) && u.fsmData.alvoUnidade !== undefined) mirar(u.fsmData.alvoUnidade);
  }
  return { ameacas: [...ameacas], alvos: [...alvos], atiradores, destinos };
}

/** 0 = inteiro, 1 = morto; `null` para quem nao tem vida de combate. */
export function vidaPerdida(u: Unidade): number | null {
  const cheia = hpMaximoDoTipo(u.tipo, gameData);
  if (cheia === null || cheia <= 0) return null;
  return Math.min(1, Math.max(0, 1 - (u.hp ?? cheia) / cheia));
}

/** As rezas em curso: quem esta para mudar de lado, e quanto da volta ja fechou. So com o padre a vista: senao o anel o denunciaria. */
export function rezas(estado: GameState, olho: Olho): { readonly alvo: string; readonly fracao: number }[] {
  const c = gameData.combate.padre;
  const lista: { alvo: string; fracao: number }[] = [];
  for (const id of estado.unidades.ordem) {
    const u = estado.unidades.porId[id];
    if (u === undefined || u.fsm !== FSM_CONVERTENDO || u.fsmData.alvoUnidade === undefined) continue;
    if (!olho.unidade(id) || !olho.unidade(u.fsmData.alvoUnidade)) continue;
    const passos = (u.fsmData.intervaloDaOracao ?? 0) * c.ticksDoIntervalo + (u.fsmData.oracao ?? 0);
    lista.push({ alvo: u.fsmData.alvoUnidade, fracao: Math.min(1, passos / Math.max(1, c.intervaloGarantido * c.ticksDoIntervalo)) });
  }
  return lista;
}
