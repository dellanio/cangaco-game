// O que o desenho precisa saber de um predio, traduzido do estado: quanto subiu, quanto apanhou e em que ponto do ciclo esta.
import { gameData } from '../../../sim/data';
import { semTrabalhoAoAlcance } from '../../../sim/producao';
import type { GameState, Predio, PredioCompleto } from '../../../sim/state';

/** O que a obra mostra antes da primeira martelada: so o chao revolto e o risco da planta. */
const RISCO = 0.02;
const NIVELADA = 0.12;

/** 0 = so a planta riscada, 1 = pronto. Sobe com o nivelamento e depois com o que ja foi pregado. */
export function progressoDaObra(p: Predio): number {
  if (p.estado === 'completo') return 1;
  const total = hpTotal(p);
  const pregado = total > 0 ? Math.min(1, p.hp / total) : 0;
  if (pregado <= 0) return p.obra.nivelamento > 0 ? RISCO : NIVELADA * 0.5;
  return NIVELADA + (0.99 - NIVELADA) * pregado;
}
const HP: ReadonlyMap<string, number> = new Map(gameData.predios.map((p) => [p.id, p.hp]));
export const hpTotal = (p: Predio): number => HP.get(p.tipo) ?? 1;

/** 0 = inteiro, 1 = no chao. A obra nao mostra dano: o hp dela ainda esta subindo. */
export function danoDoPredio(p: Predio): number {
  if (p.estado !== 'completo') return 0;
  return Math.min(1, Math.max(0, 1 - p.hp / hpTotal(p)));
}

const TRABALHANDO: ReadonlySet<string> = new Set(['trabalhando', 'colhendo']);

export type CausaDaParada = 'pausado' | 'sem-gente' | 'sem-insumo' | 'saida-cheia' | null;
export interface Oficio {
  /** O ciclo esta andando neste tick. */
  readonly anda: boolean;
  readonly progresso: number;
  readonly causa: CausaDaParada;
  /** A mercadoria que falta para o ciclo comecar, e a que ja nao cabe na saida. */
  readonly falta: string | null;
  readonly cheia: string | null;
}
const PARADO: Oficio = { anda: false, progresso: 0, causa: null, falta: null, cheia: null };

/** O primeiro insumo abaixo do que o ciclo pede. Casa de colheita nao pede mercadoria: o que lhe falta e o que ela da. */
function oQueFalta(p: PredioCompleto): string | null {
  const receita = gameData.producao.receitas[p.tipo];
  if (receita === undefined) return null;
  return Object.entries(receita.entra).find(([m, n]) => (p.estoque.entrada[m] ?? 0) < n)?.[0] ?? Object.keys(receita.entra)[0] ?? Object.keys(receita.sai)[0] ?? null;
}
function oQueSobra(p: PredioCompleto): string | null {
  const sai = Object.keys(gameData.producao.receitas[p.tipo]?.sai ?? {});
  return sai.sort((a, b) => (p.estoque.saida[b] ?? 0) - (p.estoque.saida[a] ?? 0))[0] ?? null;
}

export function oficioDoPredio(estado: GameState, p: Predio): Oficio {
  if (p.estado !== 'completo' || p.producao === null) return PARADO;
  const { progresso } = p.producao;
  if (p.pausado) return { ...PARADO, progresso, causa: 'pausado' };
  const u = p.ocupante === null ? undefined : estado.unidades.porId[p.ocupante];
  if (u === undefined) return { ...PARADO, progresso, causa: 'sem-gente' };
  if (TRABALHANDO.has(u.fsm)) return { ...PARADO, anda: true, progresso };
  // roca que esta crescendo nao e parada: e a espera de todo roceiro
  const receita = gameData.producao.receitas[p.tipo];
  if (u.fsm === 'esperando_insumo' && receita?.colheita != null && !semTrabalhoAoAlcance(estado, p, receita)) return { ...PARADO, progresso };
  if (u.fsm === 'esperando_insumo') return { ...PARADO, progresso, causa: 'sem-insumo', falta: oQueFalta(p) };
  if (u.fsm === 'saida_cheia') return { ...PARADO, progresso, causa: 'saida-cheia', cheia: oQueSobra(p) };
  return { ...PARADO, progresso };
}
