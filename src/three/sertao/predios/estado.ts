// O que o desenho precisa saber de um predio, traduzido do estado: quanto subiu, quanto apanhou e em que ponto do ciclo esta.
import { gameData } from '../../../sim/data';
import { alvoDeNivelamento, esforcoDaObra, obraNivelada, temOQuePregar } from '../../../sim/obra';
import { insumoDaSaida, semTrabalhoAoAlcance } from '../../../sim/producao';
import type { GameState, Predio, PredioCompleto, PredioEmObra } from '../../../sim/state';

/** O que a obra mostra antes da primeira martelada: o risco da planta e, com o obreiro cavando, o chao que se aplaina. */
const RISCO = 0.02;
const NIVELADA = 0.12;

/** 0 = so a planta riscada, 1 = pronto. Sobe com o nivelamento e depois com o que ja foi pregado. */
export function progressoDaObra(p: Predio): number {
  if (p.estado === 'completo') return 1;
  const total = hpTotal(p);
  // o golpe levou vida, nao trabalho: a parede ja posta continua posta
  const pregado = total > 0 ? Math.min(1, esforcoDaObra(p) / total) : 0;
  if (pregado <= 0) return RISCO + (NIVELADA - RISCO) * Math.min(1, p.obra.nivelamento / Math.max(1, alvoDeNivelamento(p.tipo)));
  return NIVELADA + (0.99 - NIVELADA) * pregado;
}
const HP: ReadonlyMap<string, number> = new Map(gameData.predios.map((p) => [p.id, p.hp]));
export const hpTotal = (p: Predio): number => HP.get(p.tipo) ?? 1;

/** Daqui em diante a casa pega fogo. A obra ferida para antes: madeira solta quebra, mas nao ha telhado que queime. */
const FOGO = 0.5;
const FERIDA_DA_OBRA = 0.45;

/** 0 = inteiro, 1 = no chao. Na obra conta so o que os golpes levaram: vida que ainda nao foi pregada nao e avaria. */
export function danoDoPredio(p: Predio): number {
  if (p.estado !== 'completo') return Math.min(FERIDA_DA_OBRA, (p.obra.ferida ?? 0) / hpTotal(p));
  return Math.min(1, Math.max(0, 1 - p.hp / hpTotal(p)));
}

export type EstadoNaTela = 'planta' | 'nivelando' | 'obra' | 'pronto' | 'avariado' | 'em-chamas';
/** O nome do que se ve. A ruina nao entra aqui: a casa dela ja saiu do estado. */
export function estadoNaTela(p: Predio): EstadoNaTela {
  if (p.estado === 'completo') { const d = danoDoPredio(p); return d <= 0 ? 'pronto' : d < FOGO ? 'avariado' : 'em-chamas'; }
  return esforcoDaObra(p) > 0 ? 'obra' : p.obra.nivelamento > 0 ? 'nivelando' : 'planta';
}

const TRABALHANDO: ReadonlySet<string> = new Set(['trabalhando', 'colhendo']);

export type CausaDaParada = 'pausado' | 'sem-gente' | 'sem-insumo' | 'saida-cheia' | 'sem-encomenda' | 'sem-material' | null;
export interface Oficio {
  /** O ciclo esta andando neste tick. */
  readonly anda: boolean;
  /** O trabalho deste tick e dentro da casa: so entao sai fumaca e gira a peca. No campo, na mata ou no descanso, nao. */
  readonly dentro: boolean;
  readonly progresso: number;
  readonly causa: CausaDaParada;
  /** A mercadoria que falta para o ciclo comecar, e a que ja nao cabe na saida. */
  readonly falta: string | null;
  readonly cheia: string | null;
}
const PARADO: Oficio = { anda: false, dentro: false, progresso: 0, causa: null, falta: null, cheia: null };

/** O primeiro insumo abaixo do que o ciclo pede. Casa de colheita nao pede mercadoria: o que lhe falta e o que ela da. */
function oQueFalta(p: PredioCompleto): string | null {
  const receita = gameData.producao.receitas[p.tipo];
  if (receita === undefined) return null;
  // a oficina de encomenda cobra o insumo da peca pedida, e nao tudo o que a casa sabe usar
  const pedidas = receita.escolheSaida ? Object.keys(receita.sai).filter((m) => (p.producao?.escolha?.cota[m] ?? 0) > 0) : [];
  const contas = pedidas.length > 0 ? pedidas.map((m) => insumoDaSaida(receita, m)) : [receita.entra];
  for (const conta of contas) for (const [m, n] of Object.entries(conta)) if ((p.estoque.entrada[m] ?? 0) < n) return m;
  return Object.keys(receita.entra)[0] ?? Object.keys(receita.sai)[0] ?? null;
}
function oQueSobra(p: PredioCompleto): string | null {
  const sai = Object.keys(gameData.producao.receitas[p.tipo]?.sai ?? {});
  return sai.sort((a, b) => (p.estoque.saida[b] ?? 0) - (p.estoque.saida[a] ?? 0))[0] ?? null;
}

/** A obra parada a espera de tabua ou pedra: chao pronto, tudo o que chegou ja pregado, e ainda falta entregar. */
function materialQueFalta(p: PredioEmObra): string | null {
  if (!obraNivelada(p) || temOQuePregar(p)) return null;
  return Object.entries(p.obra.faltam).find(([, n]) => n > 0)?.[0] ?? null;
}

export function oficioDoPredio(estado: GameState, p: Predio): Oficio {
  if (p.estado !== 'completo') { const falta = materialQueFalta(p); return falta === null ? PARADO : { ...PARADO, causa: 'sem-material', falta }; }
  if (p.producao === null) return PARADO;
  const { progresso } = p.producao;
  if (p.pausado) return { ...PARADO, progresso, causa: 'pausado' };
  const u = p.ocupante === null ? undefined : estado.unidades.porId[p.ocupante];
  if (u === undefined) return { ...PARADO, progresso, causa: 'sem-gente' };
  const receita = gameData.producao.receitas[p.tipo];
  if (TRABALHANDO.has(u.fsm)) {
    // sem encomenda o mestre fica na casa com o mesmo nome de quem trabalha, e nada comeca (sim/systems/especialistas.ts, produzir)
    if (receita?.escolheSaida === true && progresso === 0 && !Object.values(p.producao.escolha?.cota ?? {}).some((n) => n > 0)) return { ...PARADO, causa: 'sem-encomenda' };
    const c = receita?.colheita ?? null;
    const dentro = u.fsm === 'trabalhando' && (c === null || c.aDistancia || progresso >= c.ticksDeDescanso + c.ticksNoTile);
    return { ...PARADO, anda: true, dentro, progresso };
  }
  // roca que esta crescendo nao e parada: e a espera de todo roceiro
  if (u.fsm === 'esperando_insumo' && receita?.colheita != null && !semTrabalhoAoAlcance(estado, p, receita)) return { ...PARADO, progresso };
  if (u.fsm === 'esperando_insumo') return { ...PARADO, progresso, causa: 'sem-insumo', falta: oQueFalta(p) };
  if (u.fsm === 'saida_cheia') return { ...PARADO, progresso, causa: 'saida-cheia', cheia: oQueSobra(p) };
  return { ...PARADO, progresso };
}
