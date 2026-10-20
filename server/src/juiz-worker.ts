/**
 * J-SAVE-JUIZ-NO-SERVIDOR (R1) — a `worker_thread` de UMA sala: roda o `criarNucleoDoJuiz` com os turnos que o servidor
 * manda e devolve o passo (tick, hash dos checkpoints, fim). Empacotado ao lado do `principal.js` (`vite.config.mts`).
 */
import { parentPort, workerData } from 'node:worker_threads';
import { criarNucleoDoJuiz } from './juiz-nucleo';
import type { DadosDoJuiz } from './juiz-nucleo';
import type { DoWorker, PraWorker } from './juiz';

const porta = parentPort;
if (porta === null) throw new Error('juiz-worker: so roda dentro de um worker_thread');
const nucleo = criarNucleoDoJuiz(workerData as DadosDoJuiz);
const responder = (m: DoWorker): void => porta.postMessage(m);

porta.on('message', (m: PraWorker) => {
  if (m.t === 'turno') responder({ t: 'passo', saida: nucleo.turno(m.tick, m.comandos) });
  else if (m.t === 'salvar') responder({ t: 'salvo', id: m.id, ...nucleo.salvar() });
  else if (m.t === 'gravacao') responder({ t: 'gravada', id: m.id, gravacao: nucleo.gravacao() });
  else process.exit(0);
});
