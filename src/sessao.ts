/**
 * O "laco externo" (CLAUDE.md §5): dono do `GameState` E da fila de comandos.
 * TypeScript puro, sem DOM nem Phaser — testavel headless.
 *
 * Quem faz o que:
 *  - `input/` PRODUZ comandos e os entrega por um callback (`enviar`);
 *  - a fila mora aqui, dentro da Sessao — nao no `GameState` (que so tem o que a
 *    sim decide), nem em `render/` ou `ui/`, que nunca a tocam;
 *  - `sim/` so RECEBE a lista, como parametro de `step()`.
 *
 * `enviar` so enfileira; quem roda o tempo e `passo()`: drena a fila, roda UM
 * `step` e avisa quem ouve. Desde a F11a, quem chama `passo()` e o laco de tempo
 * (`src/laco.ts`), num timer de `TICK_MS` — como a nota da F07 previa: a mudanca
 * foi SO quem chama `passo()`, e nem a fila nem a Sessao mudaram.
 *
 * Consequencia: um comando enviado so e aplicado no proximo `passo()`. Com o jogo
 * pausado isso significa "so ao retomar" (BUILD_PLAN e PROGRESS, F11a).
 */
import type { Command, ComandoComLado } from './sim/commands';
import type { GameState } from './sim/state';
import { LADO_DO_JOGADOR } from './sim/state';
import { step } from './sim/tick';
import type { Gravador } from './gravacao';

export type OuvinteDaSessao = (estado: GameState) => void;

export interface Sessao {
  readonly estado: GameState;
  /** Enfileira. NAO roda nada. */
  enviar(comando: Command): void;
  /** Drena a fila, roda um `step` e devolve (e publica) o estado novo. Se o
   *  `step` lancar (comando fora da uniao), a fila ja foi drenada e o estado nao
   *  muda: comando invalido e bug, nao algo a reenfileirar. */
  passo(): GameState;
  /**
   * F23b — troca a partida inteira (o load). Descarta a fila: comando enfileirado
   * antes do load foi dado sobre OUTRA partida, e aplicado nesta plantaria predio
   * que o jogador nao pediu nela. Publica o estado novo como o `passo()` publica.
   */
  substituir(estado: GameState): void;
  /** O gravador atual (refeito no `substituir`), ou `undefined` se a sessao nao grava. */
  gravador(): Gravador | undefined;
  /** Devolve o desinscrever. */
  aoMudar(ouvinte: OuvinteDaSessao): () => void;
}

/**
 * J-SAVE-GRAVACAO-E-HASH — `criarGravador` recebe o estado inicial. No `substituir()` (o load), o
 * gravador e refeito com o estado carregado como inicial: quem passa `novoGravador` entrega
 * essa fabrica; sem ela, nada e gravado.
 */
export interface OpcoesDaSessao {
  /** J-SAVE-LADO-DO-COMANDO (R7) — o lado que ESTA maquina controla: a sessao o carimba em todo comando que envia. Padrao: o do jogador. */
  readonly ladoLocal?: number;
  readonly gravador?: Gravador;
  readonly novoGravador?: (estadoInicial: GameState) => Gravador;
}

export function criarSessao(estadoInicial: GameState, opcoes: OpcoesDaSessao = {}): Sessao {
  let gravador = opcoes.gravador;
  const ladoLocal = opcoes.ladoLocal ?? LADO_DO_JOGADOR;
  let estado = estadoInicial;
  const fila: ComandoComLado[] = [];
  const ouvintes = new Set<OuvinteDaSessao>();

  return {
    get estado() {
      return estado;
    },
    enviar(comando) {
      fila.push({ ...comando, lado: ladoLocal });
    },
    passo() {
      const comandos = fila.splice(0, fila.length);
      gravador?.registrar(estado.tick + 1, comandos);
      estado = step(estado, comandos);
      for (const ouvinte of ouvintes) ouvinte(estado);
      return estado;
    },
    substituir(novo) {
      fila.length = 0;
      estado = novo;
      if (opcoes.novoGravador !== undefined) gravador = opcoes.novoGravador(novo);
      for (const ouvinte of ouvintes) ouvinte(estado);
    },
    gravador() {
      return gravador;
    },
    aoMudar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
  };
}
