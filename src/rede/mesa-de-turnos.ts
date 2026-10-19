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
  /**
   * J-ENTREGA-SERVIDOR-DE-SALA — o `lado` caiu e o tempo de espera acabou: a mesa deixa de esperar por ele (conta o
   * pacote dele como vazio, em todo tick) e poe um `Surrender` carimbado com o lado dele no primeiro turno que sair
   * daqui em diante. Devolve os turnos que isso liberou. Repetir e inofensivo.
   */
  desistir(lado: number): DoServidor[];
  /** J-SAVE-JUIZ-NO-SERVIDOR — o lado divergiu: a mesa deixa de esperar por ele (sem `Surrender`) e devolve o que isso liberou. */
  afastar(lado: number): DoServidor[];
  /** J-SAVE-VOLTAR-PARA-A-PARTIDA — o lado afastado voltou: a mesa volta a esperar pelo pacote dele. */
  readmitir(lado: number): void;
  /** A partida para para todos (nenhum turno novo sai depois). */
  parar(): void;
  /** J-TELA-PAUSA-E-DESISTENCIA — segura os turnos novos; os pacotes continuam chegando e ficam guardados. */
  pausar(): void;
  /** Solta o que ficou guardado, em ordem de tick. */
  despausar(): DoServidor[];
  /** O tick do ultimo turno emitido (0 antes do primeiro). */
  ultimoTurno(): number;
}

export function criarMesaDeTurnos(lados: readonly number[], atrasoTicks: number): MesaDeTurnos {
  const ordenados = [...lados].sort((a, b) => a - b);
  const pacotes = new Map<number, Map<number, readonly Command[]>>();
  const hashes = new Map<number, Map<number, string>>();
  let proximo = atrasoTicks + 1;
  let parou = false;
  let pausada = false;
  // os lados que desistiram; `devem` e a parte deles que ainda falta entrar num turno
  const ausentes = new Set<number>();
  const devem = new Set<number>();
  // quem desistiu nunca volta a ser esperado
  const desistidos = new Set<number>();

  function emitirProntos(): DoServidor[] {
    const saida: DoServidor[] = [];
    while (!parou && !pausada) {
      const doTick = pacotes.get(proximo);
      if (doTick === undefined) break;
      const faltam = ordenados.filter((l) => !doTick.has(l) && !ausentes.has(l));
      if (faltam.length > 0) {
        // alguem ja mandou este tick e outro nao: avisa quem falta
        saida.push({ t: 'esperando', lados: faltam });
        break;
      }
      const comandos: ComandoComLado[] = [];
      for (const lado of ordenados) {
        for (const c of doTick.get(lado) ?? []) comandos.push({ ...c, lado });
        if (devem.delete(lado)) comandos.push({ type: 'Surrender', lado });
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
    afastar(lado) {
      if (parou || !ordenados.includes(lado) || ausentes.has(lado)) return [];
      ausentes.add(lado);
      return emitirProntos();
    },
    readmitir(lado) {
      if (!desistidos.has(lado)) ausentes.delete(lado);
    },
    parar() {
      parou = true;
    },
    pausar() {
      pausada = true;
    },
    despausar() {
      pausada = false;
      return emitirProntos();
    },
    ultimoTurno: () => proximo - 1,
    desistir(lado) {
      if (parou || !ordenados.includes(lado) || ausentes.has(lado)) return [];
      ausentes.add(lado);
      desistidos.add(lado);
      devem.add(lado);
      return emitirProntos();
    },
    receber(lado, msg) {
      if (parou || !ordenados.includes(lado) || ausentes.has(lado)) return [];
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
      if (ordenados.every((l) => doTick.has(l) || ausentes.has(l))) {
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
