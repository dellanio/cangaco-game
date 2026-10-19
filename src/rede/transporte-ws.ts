/**
 * J-ENTREGA-SERVIDOR-DE-SALA — o lado do cliente do WebSocket. Um `Canal` por conexao (o saguao e o lockstep passam
 * pelo MESMO socket) e, sobre ele, o `Transporte` do M3 que a `criarSessaoEmRede` usa. Sem DOM: o socket entra por
 * uma interface minima que o `WebSocket` do navegador e o do pacote `ws` cumprem; o teste usa o `ws`.
 * Toda mensagem leva `v: VERSAO_DO_PROTOCOLO` na ida e e conferida na volta.
 */
import type { DoCliente, DoServidor } from './protocolo';
import type { MensagemDoCliente, MensagemDoServidor } from './protocolo-da-sala';
import { VERSAO_DO_PROTOCOLO } from './protocolo-da-sala';
import type { Transporte } from './sessao-em-rede';

export interface SocketMinimo {
  send(dado: string): void;
  close(): void;
  addEventListener(tipo: 'message', fn: (ev: { readonly data: unknown }) => void): void;
  addEventListener(tipo: 'close', fn: () => void): void;
  addEventListener(tipo: 'error', fn: () => void): void;
}

export interface Canal {
  enviar(msg: MensagemDoCliente): void;
  /** Registra um ouvinte de TODA mensagem do servidor; devolve o que o remove. */
  ouvir(fn: (msg: MensagemDoServidor) => void): () => void;
  /**
   * Os turnos, o `esperando` e o `desync`: o que o servidor manda logo depois do `inicio` chega antes de a tela
   * montar a sessao, entao o canal GUARDA essas mensagens desde a conexao e as entrega, em ordem, ao primeiro ouvinte.
   */
  ouvirLockstep(fn: (msg: DoServidor) => void): void;
  /** Avisa quando o socket fecha (queda de rede, servidor, `fechar`). */
  aoFechar(fn: () => void): void;
  fechar(): void;
}

const TIPOS_DO_SERVIDOR = new Set(['sala', 'inicio', 'retomar', 'turno', 'esperando', 'desync', 'caiu', 'voltou', 'pausa', 'fim', 'erro']);

export function criarCanal(socket: SocketMinimo): Canal {
  const ouvintes = new Set<(msg: MensagemDoServidor) => void>();
  const aoFechar: Array<() => void> = [];
  const guardadas: DoServidor[] = [];
  let ouvinteDoLockstep: ((msg: DoServidor) => void) | null = null;
  socket.addEventListener('message', (ev) => {
    if (typeof ev.data !== 'string') return;
    let cru: unknown;
    try {
      cru = JSON.parse(ev.data);
    } catch {
      return;
    }
    if (typeof cru !== 'object' || cru === null) return;
    const { v, ...msg } = cru as { v?: unknown; t?: unknown };
    if (v !== VERSAO_DO_PROTOCOLO || typeof msg.t !== 'string' || !TIPOS_DO_SERVIDOR.has(msg.t)) return;
    const completa = msg as MensagemDoServidor;
    if (completa.t === 'turno' || completa.t === 'esperando' || completa.t === 'desync') {
      if (ouvinteDoLockstep === null) guardadas.push(completa);
      else ouvinteDoLockstep(completa);
    }
    for (const fn of [...ouvintes]) fn(completa);
  });
  socket.addEventListener('close', () => {
    for (const fn of aoFechar) fn();
  });
  return {
    enviar: (msg) => socket.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, ...msg })),
    ouvir: (fn) => {
      ouvintes.add(fn);
      return () => {
        ouvintes.delete(fn);
      };
    },
    ouvirLockstep: (fn) => {
      ouvinteDoLockstep = fn;
      for (const m of guardadas.splice(0, guardadas.length)) fn(m);
    },
    aoFechar: (fn) => {
      aoFechar.push(fn);
    },
    fechar: () => socket.close(),
  };
}

/** O `Transporte` do lockstep (M3) sobre o canal: so `pacote`/`hash` na ida e `turno`/`esperando`/`desync` na volta. */
export function transporteDoLockstep(canal: Canal): Transporte {
  return {
    enviar: (msg: DoCliente) => canal.enviar(msg),
    aoReceber: (fn: (msg: DoServidor) => void) => canal.ouvirLockstep(fn),
  };
}
