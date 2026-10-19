/**
 * F34 — o fim da escaramuca (decisao do operador, 2026-09-28): "Vitoria: destruir
 * Armazem, Escola e Quartel inimigos e todas as tropas. Derrota: perder os tres e
 * todas as tropas."
 *
 * Escaramuca e a partida que TEM IA (`state.ia`): os oponentes do jogador sao os lados
 * dela. Sem IA, nao ha vitoria (seria vazia: nao ha inimigo) nem derrota — o jogo livre
 * nunca acaba. A derrota vem antes da vitoria no mesmo tick: perda mutua e derrota.
 */
import { timeDe } from './times';
import type { GameState } from './state';
import { ID_DA_ESCOLA, ID_DO_ARMAZEM, ID_DO_QUARTEL } from './state';
import type { GameData } from './data/types';
import { gameData } from './data';
import { classeDaUnidade } from './condicao';
import { resultadoDaFase } from './systems/fase';

export type FimDaPartida = 'vitoria' | 'derrota';

/** Os tres predios que seguram um lado no jogo. Obra conta como de pe: ainda nao foi
 *  destruida. */
const PREDIOS_QUE_SEGURAM = [ID_DO_ARMAZEM, ID_DA_ESCOLA, ID_DO_QUARTEL] as const;

/** O lado ja caiu: desistiu (`Surrender`), ou nenhum dos tres predios e nenhum militar vivo. */
export function ladoCaiu(state: GameState, lado: number, dados: GameData = gameData): boolean {
  if (state.desistiram?.includes(lado) === true) return true;
  const temPredio = state.predios.ordem.some((id) => {
    const p = state.predios.porId[id];
    return p !== undefined && p.lado === lado && (PREDIOS_QUE_SEGURAM as readonly string[]).includes(p.tipo);
  });
  if (temPredio) return false;
  return !state.unidades.ordem.some((id) => {
    const u = state.unidades.porId[id];
    return u !== undefined && u.lado === lado && classeDaUnidade(u.tipo, dados) === 'militar';
  });
}

/** J-SAVE-LADO-DO-COMANDO (R5) — o resultado PARA UM lado. */
export type ResultadoDoLado = 'venceu' | 'perdeu' | 'em-curso';

/** Todos os lados da partida: os humanos e os da IA, sem repetir, na ordem do numero. */
function ladosDaPartida(state: GameState): number[] {
  const lados = new Set<number>(state.ladosHumanos);
  for (const l of Object.keys(state.ia ?? {})) lados.add(Number(l));
  return [...lados].sort((a, b) => a - b);
}

function resultadoDoLado(state: GameState, lado: number, dados: GameData): ResultadoDoLado {
  // J-COMBATE-TIMES-E-QUATRO-LADOS (R4): o time cai quando TODOS os lados dele caem; vence quem sobra quando restam lados de um so
  // time. Sem `state.times` cada lado e o proprio time e a conta e a de sempre (o lado caiu / os outros todos cairam)
  const todos = ladosDaPartida(state);
  const doMeuTime = todos.filter((l) => timeDe(state, l) === timeDe(state, lado));
  if (doMeuTime.every((l) => ladoCaiu(state, l, dados))) return 'perdeu';
  const dosOutros = todos.filter((l) => timeDe(state, l) !== timeDe(state, lado));
  // sem adversario nao ha vitoria (o jogo livre nunca acaba)
  return dosOutros.length > 0 && dosOutros.every((l) => ladoCaiu(state, l, dados)) ? 'venceu' : 'em-curso';
}

/**
 * Duas formas:
 *  - `resultadoDaPartida(estado, lado, dados?)` — J-SAVE-LADO-DO-COMANDO (R5): venceu / perdeu / em curso PARA o `lado`.
 *    Um lado cai pela regra de sempre (`ladoCaiu`); a partida acaba quando so resta um lado de pe. A tela pergunta
 *    pelo lado LOCAL.
 *  - `resultadoDaPartida(estado, dados?, tick?)` — a do `step`: o fim da partida, do ponto de vista do primeiro lado
 *    humano (`FimDaPartida`), ou `null` em curso. A derrota vem antes da vitoria: perda mutua e derrota. Fim = a
 *    partida acabou para todos; quem pergunta "e eu?" usa a primeira forma.
 */
export function resultadoDaPartida(state: GameState, lado: number, dados?: GameData): ResultadoDoLado;
export function resultadoDaPartida(state: GameState, dados?: GameData, tick?: number): FimDaPartida | null;
export function resultadoDaPartida(
  state: GameState, ladoOuDados: number | GameData = gameData, dadosOuTick?: GameData | number,
): ResultadoDoLado | FimDaPartida | null {
  if (typeof ladoOuDados === 'number') {
    return resultadoDoLado(state, ladoOuDados, typeof dadosOuTick === 'object' ? dadosOuTick : gameData);
  }
  const dados = ladoOuDados;
  const tick = typeof dadosOuTick === 'number' ? dadosOuTick : state.tick;
  // I-COMBATE-FASE-ONDAS-E-OBJETIVOS: a partida de campanha acaba pelos objetivos da fase
  if (state.fase !== undefined) return resultadoDaFase(state, dados, tick);
  if (state.ia === undefined && state.ladosHumanos.length < 2) return null;
  const local = state.ladosHumanos[0];
  if (local === undefined || ladosDaPartida(state).length < 2) return null;
  const r = resultadoDoLado(state, local, dados);
  if (r === 'perdeu') return 'derrota';
  return r === 'venceu' ? 'vitoria' : null;
}
