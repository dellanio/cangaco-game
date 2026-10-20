/**
 * J-SAVE-JUIZ-NO-SERVIDOR — o nucleo do juiz: a PROPRIA copia da partida que o servidor roda por sala. Puro e sincrono
 * (sem thread, sem socket): recebe os turnos da mesa na ordem, roda o `step`, grava a partida (M0) e calcula o hash a cada
 * checkpoint. Quem roda isto numa `worker_thread` e o `juiz-worker.ts`; os testes e o modo "em processo" chamam direto.
 */
import { criarGravador } from '../../src/gravacao';
import type { Gravacao } from '../../src/gravacao';
import type { LadoNoInicio, ResultadoPorLado } from '../../src/rede/protocolo-da-sala';
import { criarPartidaEmRede } from '../../src/sim/cenario';
import type { ComandoComLado } from '../../src/sim/commands';
import { gameData } from '../../src/sim/data';
import type { GameData } from '../../src/sim/data/types';
import { dadosDaSala, mapaDeSala } from '../../src/sim/mapas-de-sala';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { resultadoDaPartida } from '../../src/sim/partida';
import { salvar } from '../../src/sim/save';
import { step } from '../../src/sim/tick';

export interface DadosDoJuiz {
  readonly mapa: string;
  readonly semente: number;
  readonly lados: readonly LadoNoInicio[];
  readonly hashACadaTicks: number;
  /** R3: a nevoa do time e dividida? (ausente = sim) */
  readonly nevoaCompartilhada?: boolean;
}

export interface SaidaDoPasso {
  readonly tick: number;
  /** O hash do estado depois deste tick, so nos checkpoints. */
  readonly hash?: string;
  /** O resultado por lado, uma vez, no tick em que a partida acaba. */
  readonly fim?: Readonly<Record<string, ResultadoPorLado>>;
}

export interface NucleoDoJuiz {
  /** Roda o turno do `tick` (tem de ser o seguinte ao ultimo). */
  turno(tick: number, comandos: readonly ComandoComLado[]): SaidaDoPasso;
  tick(): number;
  /** `salvar(estado)` do tick atual, para quem volta para a partida. */
  salvar(): { readonly save: string; readonly tick: number };
  gravacao(): Gravacao;
}

const dadosPorMapa = new Map<string, GameData>();
/** Os dados do mapa da sala: o `gameData` no sertao, o `dadosDaSala` nos mapas de `data/salas/` (J-TERRENO-MAPAS-PARA-QUATRO). */
export function dadosDoMapa(mapa: string): GameData {
  if (mapaDeSala(mapa) === undefined) return gameData;
  let dados = dadosPorMapa.get(mapa);
  if (dados === undefined) {
    dados = dadosDaSala(mapa);
    dadosPorMapa.set(mapa, dados);
  }
  return dados;
}

export function criarNucleoDoJuiz(d: DadosDoJuiz): NucleoDoJuiz {
  const dados = dadosDoMapa(d.mapa);
  let estado = criarPartidaEmRede(d.mapa, d.semente, d.lados, dados, { nevoaCompartilhada: d.nevoaCompartilhada ?? true });
  const gravador = criarGravador(estado, dados);
  let acabou = false;
  return {
    turno(tick, comandos) {
      if (tick !== estado.tick + 1) throw new Error(`juiz: esperava o turno ${estado.tick + 1}, veio o ${tick}`);
      gravador.registrar(tick, comandos);
      estado = step(estado, comandos, dados);
      const hash = tick % d.hashACadaTicks === 0 ? hashDoEstado(estado) : undefined;
      let fim: Record<string, ResultadoPorLado> | undefined;
      if (!acabou && estado.partida !== undefined) {
        acabou = true;
        fim = {};
        for (const l of d.lados) fim[String(l.lado)] = resultadoDaPartida(estado, l.lado, dados) === 'perdeu' ? 'perdeu' : 'venceu';
      }
      return { tick, ...(hash === undefined ? {} : { hash }), ...(fim === undefined ? {} : { fim }) };
    },
    tick: () => estado.tick,
    salvar: () => ({ save: salvar(estado, dados), tick: estado.tick }),
    gravacao: () => gravador.gravacao(),
  };
}

export interface DecisaoDeDesync {
  /** Os lados cujo hash difere do do juiz. */
  readonly divergentes: readonly number[];
  /** Os lados que seguem, de acordo com o juiz (ou ainda sem hash: ate prova em contrario, concordam). */
  readonly concordantes: readonly number[];
  /** Menos de 2 lados de acordo: a partida para para todos. */
  readonly parar: boolean;
}

/**
 * R2: o hash do juiz e a referencia. Quem difere e divergente; os demais seguem se ainda houver 2 ou mais de acordo,
 * senao a partida para para todos. Pura, testada por tabela com tres lados.
 */
export function decidirDesync(hashDoJuiz: string, hashesPorLado: Readonly<Record<number, string>>, humanos: readonly number[]): DecisaoDeDesync {
  const divergentes = humanos.filter((l) => hashesPorLado[l] !== undefined && hashesPorLado[l] !== hashDoJuiz);
  const concordantes = humanos.filter((l) => !divergentes.includes(l));
  return { divergentes, concordantes, parar: divergentes.length > 0 && concordantes.length < 2 };
}
