/**
 * J-SAVE-DOIS-JOGADORES-SEM-REDE — as mensagens do lockstep. TypeScript puro, sem DOM: o servidor da sala (M4)
 * importa este arquivo.
 */
import type { Command, ComandoComLado } from '../sim/commands';

export type DoCliente =
  /** Os comandos que o jogador deu para valerem no `tick` (o do passo local + o atraso). Mandado TODO tick, mesmo vazio. */
  | { readonly t: 'pacote'; readonly tick: number; readonly comandos: readonly Command[] }
  /** O hash do estado depois do `tick` (a cada `hashACadaTicks`). */
  | { readonly t: 'hash'; readonly tick: number; readonly hash: string };

export type DoServidor =
  /** O turno: os comandos de TODOS os lados humanos para o `tick`, na ordem que o servidor fixou. */
  | { readonly t: 'turno'; readonly tick: number; readonly comandos: readonly ComandoComLado[] }
  /** Falta pacote destes lados para o proximo turno. */
  | { readonly t: 'esperando'; readonly lados: readonly number[] }
  /** Dois hashes do mesmo tick diferiram: a partida parou de emitir turnos. */
  | { readonly t: 'desync'; readonly tick: number };
