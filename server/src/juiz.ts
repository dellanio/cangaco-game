/**
 * J-SAVE-JUIZ-NO-SERVIDOR (R1) — o juiz de uma sala, atras de uma interface unica: em `worker_thread` (o do servidor,
 * para a sim nao travar o laco de mensagens) ou em processo (os testes, e o servidor rodando do codigo-fonte).
 * As duas formas usam o mesmo `criarNucleoDoJuiz`.
 */
import { Worker } from 'node:worker_threads';
import type { Gravacao } from '../../src/gravacao';
import type { ResultadoPorLado } from '../../src/rede/protocolo-da-sala';
import type { ComandoComLado } from '../../src/sim/commands';
import { criarNucleoDoJuiz } from './juiz-nucleo';
import type { DadosDoJuiz, SaidaDoPasso } from './juiz-nucleo';

export interface JuizDaSala {
  /** Entrega o turno do `tick` (na ordem). Nao bloqueia: o juiz pode ficar para tras. */
  turno(tick: number, comandos: readonly ComandoComLado[]): void;
  aoHash(fn: (tick: number, hash: string) => void): void;
  aoFim(fn: (resultado: Readonly<Record<string, ResultadoPorLado>>) => void): void;
  /** O save do tick atual DO JUIZ (que pode estar atras da mesa). */
  salvar(): Promise<{ readonly save: string; readonly tick: number }>;
  gravacao(): Promise<Gravacao>;
  /** O ultimo tick que o juiz ja rodou (para medir o atraso dele). */
  tickDoJuiz(): number;
  fechar(): void;
}

/** Em processo: roda o turno na hora. Para testes e para o servidor rodando do codigo-fonte. */
export function criarJuizEmProcesso(d: DadosDoJuiz): JuizDaSala {
  const nucleo = criarNucleoDoJuiz(d);
  const aoHash: Array<(tick: number, hash: string) => void> = [];
  const aoFim: Array<(r: Readonly<Record<string, ResultadoPorLado>>) => void> = [];
  return {
    turno(tick, comandos) {
      const saida = nucleo.turno(tick, comandos);
      if (saida.hash !== undefined) for (const f of aoHash) f(tick, saida.hash);
      if (saida.fim !== undefined) for (const f of aoFim) f(saida.fim);
    },
    aoHash: (fn) => { aoHash.push(fn); },
    aoFim: (fn) => { aoFim.push(fn); },
    salvar: () => Promise.resolve(nucleo.salvar()),
    gravacao: () => Promise.resolve(nucleo.gravacao()),
    tickDoJuiz: () => nucleo.tick(),
    fechar: () => undefined,
  };
}

/** As mensagens entre o servidor e o `juiz-worker`. */
export type PraWorker =
  | { readonly t: 'turno'; readonly tick: number; readonly comandos: readonly ComandoComLado[] }
  | { readonly t: 'salvar'; readonly id: number }
  | { readonly t: 'gravacao'; readonly id: number }
  | { readonly t: 'sair' };
export type DoWorker =
  | { readonly t: 'passo'; readonly saida: SaidaDoPasso }
  | { readonly t: 'salvo'; readonly id: number; readonly save: string; readonly tick: number }
  | { readonly t: 'gravada'; readonly id: number; readonly gravacao: Gravacao };

/** Numa `worker_thread` (R1). `arquivo` e o `juiz-worker.js` empacotado ao lado do `principal.js`. */
export function criarJuizEmWorker(arquivo: URL | string, d: DadosDoJuiz): JuizDaSala {
  const worker = new Worker(arquivo, { workerData: d });
  const aoHash: Array<(tick: number, hash: string) => void> = [];
  const aoFim: Array<(r: Readonly<Record<string, ResultadoPorLado>>) => void> = [];
  const pedidos = new Map<number, (m: DoWorker) => void>();
  let proximoId = 1;
  let tickAtual = 0;
  worker.on('message', (m: DoWorker) => {
    if (m.t === 'passo') {
      tickAtual = m.saida.tick;
      if (m.saida.hash !== undefined) for (const f of aoHash) f(m.saida.tick, m.saida.hash);
      if (m.saida.fim !== undefined) for (const f of aoFim) f(m.saida.fim);
      return;
    }
    const espera = pedidos.get(m.id);
    pedidos.delete(m.id);
    espera?.(m);
  });
  worker.on('error', (e) => { console.error('juiz: o worker falhou', e); });
  const pedir = <T extends DoWorker>(montar: (id: number) => PraWorker): Promise<T> => new Promise((ok) => {
    const id = proximoId;
    proximoId += 1;
    pedidos.set(id, (m) => ok(m as T));
    worker.postMessage(montar(id));
  });
  return {
    turno: (tick, comandos) => { worker.postMessage({ t: 'turno', tick, comandos } satisfies PraWorker); },
    aoHash: (fn) => { aoHash.push(fn); },
    aoFim: (fn) => { aoFim.push(fn); },
    salvar: async () => {
      const r = await pedir<Extract<DoWorker, { t: 'salvo' }>>((id) => ({ t: 'salvar', id }));
      return { save: r.save, tick: r.tick };
    },
    gravacao: async () => (await pedir<Extract<DoWorker, { t: 'gravada' }>>((id) => ({ t: 'gravacao', id }))).gravacao,
    tickDoJuiz: () => tickAtual,
    fechar: () => {
      worker.postMessage({ t: 'sair' } satisfies PraWorker);
      void worker.terminate();
    },
  };
}
