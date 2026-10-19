/**
 * J-SAVE-DOIS-JOGADORES-SEM-REDE — a sessao do lockstep: a mesma interface da `Sessao` (`src/sessao.ts`), mas o
 * `step` so roda com o TURNO do servidor. TypeScript puro, sem DOM: roda nos testes e, no M4, no navegador.
 *
 * - `enviar` so enfileira (sem carimbo de lado: quem carimba e a mesa, pela conexao).
 * - `passo()`: se tem o turno de `estado.tick + 1`, roda o `step` com ele e manda o pacote do tick
 *   `estado.tick + 1 + atrasoTicks` (os comandos enfileirados desde o ultimo passo); se nao tem, devolve o estado como
 *   esta (a tela continua; o tempo do jogo nao anda). O comando dado agora so entra no mundo `atrasoTicks` depois,
 *   tambem nesta maquina.
 * - A cada `hashACadaTicks` manda `{ tick, hash }`.
 */
import type { Sessao } from '../sessao';
import type { ComandoComLado, Command } from '../sim/commands';
import { gameData } from '../sim/data';
import type { GameData } from '../sim/data/types';
import { hashDoEstado } from '../sim/hash-do-estado';
import type { GameState } from '../sim/state';
import { step } from '../sim/tick';
import type { DoCliente, DoServidor } from './protocolo';

export interface Transporte {
  enviar(msg: DoCliente): void;
  aoReceber(fn: (msg: DoServidor) => void): void;
}

export interface OpcoesDaSessaoEmRede {
  readonly ladoLocal: number;
  readonly transporte: Transporte;
  readonly atrasoTicks: number;
  readonly hashACadaTicks: number;
  readonly dados?: GameData;
  /**
   * J-SAVE-VOLTAR-PARA-A-PARTIDA — a sessao nasce de um save no meio da partida (`estado.tick > 0`). Os pacotes dos `atrasoTicks`
   * ticks seguintes ao save nao foram mandados por ninguem (o passo que os mandaria aconteceu na vida anterior, e o que estava
   * no socket quando ele caiu se perdeu): a sessao os manda vazios ja na criacao. O servidor ignora o que ja tinha chegado.
   */
  readonly retomando?: boolean;
  /**
   * J-SAVE-VOLTAR-PARA-A-PARTIDA — o ultimo tick que o servidor ja virou turno: pacote de tick ate esse e ignorado por ele, entao a
   * sessao retomada nem o manda (o catch-up de dezenas de ticks passaria do limite de mensagens por segundo da conexao).
   */
  readonly naoMandarPacotesAte?: number;
}

export type SessaoEmRede = Sessao & {
  readonly esperando: readonly number[];
  readonly desync: number | null;
  /** Quantas vezes `passo()` foi chamado sem o turno (o jogo parado esperando). */
  readonly passosParados: number;
};

export function criarSessaoEmRede(estadoInicial: GameState, opcoes: OpcoesDaSessaoEmRede): SessaoEmRede {
  const { transporte, atrasoTicks, hashACadaTicks } = opcoes;
  const dados = opcoes.dados ?? gameData;
  let estado = estadoInicial;
  const fila: Command[] = [];
  const turnos = new Map<number, readonly ComandoComLado[]>();
  const ouvintes = new Set<(estado: GameState) => void>();
  let esperando: readonly number[] = [];
  let desync: number | null = null;
  let parados = 0;

  transporte.aoReceber((msg) => {
    if (msg.t === 'turno') turnos.set(msg.tick, msg.comandos);
    else if (msg.t === 'esperando') esperando = msg.lados;
    else desync = msg.tick;
  });
  const jaTurno = opcoes.naoMandarPacotesAte ?? 0;
  if (opcoes.retomando === true) {
    for (let k = 1; k <= atrasoTicks; k += 1) {
      if (estado.tick + k > jaTurno) transporte.enviar({ t: 'pacote', tick: estado.tick + k, comandos: [] });
    }
  }

  return {
    get estado() {
      return estado;
    },
    get esperando() {
      return esperando;
    },
    get desync() {
      return desync;
    },
    get passosParados() {
      return parados;
    },
    enviar(comando) {
      fila.push(comando);
    },
    passo() {
      const turno = desync === null ? turnos.get(estado.tick + 1) : undefined;
      if (turno === undefined) {
        parados += 1;
        return estado;
      }
      turnos.delete(estado.tick + 1);
      const tickDoPacote = estado.tick + 1 + atrasoTicks;
      estado = step(estado, turno, dados);
      esperando = [];
      const comandos = fila.splice(0, fila.length);
      if (tickDoPacote > jaTurno) transporte.enviar({ t: 'pacote', tick: tickDoPacote, comandos });
      if (estado.tick % hashACadaTicks === 0) transporte.enviar({ t: 'hash', tick: estado.tick, hash: hashDoEstado(estado) });
      for (const ouvinte of ouvintes) ouvinte(estado);
      return estado;
    },
    substituir(novo) {
      // fora do protocolo (o load numa sala e do M5); existe para o teste de desync alterar o estado de uma maquina
      estado = novo;
      for (const ouvinte of ouvintes) ouvinte(estado);
    },
    gravador() {
      return undefined;
    },
    aoMudar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
  };
}

/**
 * Os lados por quem esta maquina espera, se o jogo esta parado ha mais que `esperaAvisoMs` (o "Esperando <nome>..." da tela);
 * `null` se nao ha o que avisar. Pura: quem tem relogio e o laco do cliente.
 */
export function ladosParaAvisar(
  sessao: Pick<SessaoEmRede, 'esperando'>, paradoDesdeMs: number | null, agoraMs: number, esperaAvisoMs: number,
): readonly number[] | null {
  if (paradoDesdeMs === null || agoraMs - paradoDesdeMs < esperaAvisoMs) return null;
  return sessao.esperando.length > 0 ? sessao.esperando : null;
}
