/**
 * J-SAVE-GRAVACAO-E-HASH — gravar a partida (o estado inicial + os comandos por tick) e
 * reproduzi-la sem tela, conferindo por hash. Fora de `sim/`, como a `sessao.ts`: quem
 * grava e quem reproduz e o laco externo; a sim so recebe a lista de comandos no `step`.
 *
 * Tick sem comando nao ocupa espaco. O `tick` de uma entrada e o do estado DEPOIS do step
 * que aplica os comandos (o `estado.tick + 1` de antes do step).
 */
import type { Command } from './sim/commands';
import { gameData } from './sim/data';
import type { GameData } from './sim/data/types';
import { hashDoEstado } from './sim/hash-do-estado';
import { carregar, salvar } from './sim/save';
import type { GameState } from './sim/state';
import { step } from './sim/tick';

export interface EntradaDeGravacao {
  readonly tick: number;
  readonly comandos: readonly Command[];
}

export interface Gravacao {
  /** 2: K-COMBATE-GRUPO-PERMANENTE. A tropa anda e luta em bandos, e a mesma lista de comandos da outra partida. */
  readonly versao: 2;
  /** `GameData.mapa.hash` (`loader.ts`): a gravacao recusa dados diferentes dos de quem a gravou. */
  readonly hashDosDados: string;
  /** `salvar(estadoInicial)`. */
  readonly inicial: string;
  readonly entradas: readonly EntradaDeGravacao[];
}

export interface Gravador {
  registrar(tick: number, comandos: readonly Command[]): void;
  gravacao(): Gravacao;
}

export function criarGravador(estadoInicial: GameState, dados: GameData = gameData): Gravador {
  const inicial = salvar(estadoInicial, dados);
  const entradas: EntradaDeGravacao[] = [];
  return {
    registrar(tick, comandos) {
      if (comandos.length === 0) return;
      entradas.push({ tick, comandos: [...comandos] });
    },
    gravacao() {
      return { versao: 2, hashDosDados: dados.mapa.hash, inicial, entradas: [...entradas] };
    },
  };
}

export interface OpcoesDeReproducao {
  readonly ateTick: number;
  readonly aCadaTicks: number;
  readonly aoCheckpoint: (tick: number, hash: string) => void;
}

export function reproduzir(g: Gravacao, opcoes: OpcoesDeReproducao, dados: GameData = gameData): GameState {
  if (g.versao !== 2) throw new Error(`reproduzir: a gravacao e da versao ${String(g.versao)}, e esta build le a 2`);
  if (g.hashDosDados !== dados.mapa.hash) {
    throw new Error(
      `reproduzir: os dados mudaram desde a gravacao (hash ${g.hashDosDados}, agora ${dados.mapa.hash})`,
    );
  }
  const porTick = new Map<number, readonly Command[]>();
  for (const e of g.entradas) porTick.set(e.tick, e.comandos);
  let estado = carregar(g.inicial, dados);
  while (estado.tick < opcoes.ateTick) {
    estado = step(estado, porTick.get(estado.tick + 1) ?? [], dados);
    if (estado.tick % opcoes.aCadaTicks === 0) opcoes.aoCheckpoint(estado.tick, hashDoEstado(estado));
  }
  return estado;
}
