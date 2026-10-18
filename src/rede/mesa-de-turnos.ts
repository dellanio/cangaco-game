/**
 * J-SAVE-DOIS-JOGADORES-SEM-REDE — a mesa de turnos: o "servidor" PURO do lockstep, sem rede e sem relogio. Reage a
 * mensagens e devolve o que emitir a todos. O servidor da sala (M4) importa este arquivo.
 *
 * - O turno do tick T sai quando chegou o pacote de TODOS os lados humanos para T, uma vez, em ordem de tick.
 *   Comandos ordenados por lado (crescente) e, dentro do lado, na ordem de envio. O `lado` de cada comando e o da
 *   CONEXAO (o argumento `lado` de `receber`), nunca o que o cliente escreveu dentro do comando.
 * - Os ticks 1 a `atrasoTicks` nao podem ter pacote (ninguem pode ter mandado para eles): `inicio()` os emite vazios.
 * - Dois hashes do mesmo tick diferentes -> `desync { tick }` e a mesa para de emitir turnos.
 */
import type { ComandoComLado, Command } from '../sim/commands';
import type { DoCliente, DoServidor } from './protocolo';

export interface MesaDeTurnos {
  /** Os turnos vazios dos primeiros `atrasoTicks` ticks. Chamar uma vez, quando a partida comeca. */
  inicio(): DoServidor[];
  /** Processa uma mensagem do cliente do `lado` e devolve o que emitir a todos. */
  receber(lado: number, msg: DoCliente): DoServidor[];
}

export function criarMesaDeTurnos(lados: readonly number[], atrasoTicks: number): MesaDeTurnos {
  const ordenados = [...lados].sort((a, b) => a - b);
  const pacotes = new Map<number, Map<number, readonly Command[]>>();
  const hashes = new Map<number, Map<number, string>>();
  let proximo = atrasoTicks + 1;
  let parou = false;

  function emitirProntos(): DoServidor[] {
    const saida: DoServidor[] = [];
    while (!parou) {
      const doTick = pacotes.get(proximo);
      if (doTick === undefined) break;
      const faltam = ordenados.filter((l) => !doTick.has(l));
      if (faltam.length > 0) {
        // alguem ja mandou este tick e outro nao: avisa quem falta
        saida.push({ t: 'esperando', lados: faltam });
        break;
      }
      const comandos: ComandoComLado[] = [];
      for (const lado of ordenados) {
        for (const c of doTick.get(lado) ?? []) comandos.push({ ...c, lado });
      }
      saida.push({ t: 'turno', tick: proximo, comandos });
      pacotes.delete(proximo);
      proximo += 1;
    }
    return saida;
  }

  return {
    inicio() {
      return Array.from({ length: atrasoTicks }, (_, i): DoServidor => ({ t: 'turno', tick: i + 1, comandos: [] }));
    },
    receber(lado, msg) {
      if (parou || !ordenados.includes(lado)) return [];
      if (msg.t === 'pacote') {
        // pacote de tick que ja virou turno, ou repetido do mesmo lado: ignorado
        if (msg.tick < proximo) return [];
        const doTick = pacotes.get(msg.tick) ?? new Map<number, readonly Command[]>();
        if (doTick.has(lado)) return [];
        doTick.set(lado, msg.comandos);
        pacotes.set(msg.tick, doTick);
        return emitirProntos();
      }
      const doTick = hashes.get(msg.tick) ?? new Map<number, string>();
      doTick.set(lado, msg.hash);
      hashes.set(msg.tick, doTick);
      if (ordenados.every((l) => doTick.has(l))) {
        hashes.delete(msg.tick);
        if (new Set(doTick.values()).size > 1) {
          parou = true;
          return [{ t: 'desync', tick: msg.tick }];
        }
      }
      return [];
    },
  };
}
