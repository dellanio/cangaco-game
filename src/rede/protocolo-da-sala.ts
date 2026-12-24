/**
 * J-ENTREGA-SERVIDOR-DE-SALA — as mensagens da sala (o saguao e o inicio da partida), alem das do lockstep
 * (`protocolo.ts`). TypeScript puro, sem DOM: o servidor (`server/`) e o cliente importam este arquivo.
 * Na rede toda mensagem leva `v: VERSAO_DO_PROTOCOLO` (acrescentado e conferido na borda, em `transporte-ws.ts` e
 * `server/src/conexao.ts`); aqui os tipos ficam sem ele.
 */
import type { DoCliente, DoServidor } from './protocolo';

/** 2: a batalha em bandos (Fase K, bloco B2). 3: nenhum passo corta a quina fechada (K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA). Cliente de outra regra nao
 *  entra na sala: as duas simulacoes divergiriam. */
export const VERSAO_DO_PROTOCOLO = 3;

export type TipoDeVaga = 'aberta' | 'ia-facil' | 'ia-medio' | 'ia-dificil' | 'fechada';

/** O nivel da IA (`combat.json: ia.niveis`) de cada tipo de vaga de IA. */
export const NIVEL_DA_VAGA: Readonly<Record<string, string>> = { 'ia-facil': 'facil', 'ia-medio': 'normal', 'ia-dificil': 'dificil' };

export type CodigoDeErro = 'sala-inexistente' | 'sala-cheia' | 'ja-comecou' | 'nao-e-o-dono' | 'mensagem-invalida' | 'versao';

export type DaSalaParaServidor =
  | { readonly t: 'criar'; readonly nome: string }
  | { readonly t: 'entrar'; readonly codigo: string; readonly nome: string; readonly token?: string }
  | { readonly t: 'vaga'; readonly indice: number; readonly tipo: TipoDeVaga }
  | { readonly t: 'mapa'; readonly id: string }
  /** J-COMBATE-TIMES-E-QUATRO-LADOS (R5) — so o dono, antes do inicio: o time da vaga (0 = A, 1 = B) ou `null` = cada um por si. */
  | { readonly t: 'time'; readonly indice: number; readonly time: number | null }
  /** R3 — so o dono, antes do inicio: a nevoa do time e dividida (`true`, o padrao) ou cada um ve so o que e seu (`false`). */
  | { readonly t: 'nevoa'; readonly compartilhada: boolean }
  | { readonly t: 'faccao'; readonly id: string }
  | { readonly t: 'pronto'; readonly sim: boolean }
  | { readonly t: 'iniciar' }
  /** So o dono, antes do inicio: a velocidade da partida (1x, 2x ou 3x), igual para todos e fixa. */
  | { readonly t: 'velocidade'; readonly valor: number }
  /** J-TELA-PAUSA-E-DESISTENCIA — na partida: pede a pausa, ou despausa (quem pausou, ou qualquer um depois do tempo maximo). */
  | { readonly t: 'pausar' }
  | { readonly t: 'despausar' }
  | { readonly t: 'sair' };

/** Tudo o que um cliente pode mandar ao servidor. */
export type MensagemDoCliente = DaSalaParaServidor | DoCliente;

export interface VagaNaSala {
  readonly indice: number;
  readonly tipo: TipoDeVaga;
  /** O time da vaga: 0 = A, 1 = B, `null` = cada um por si. */
  readonly time: number | null;
  readonly nome?: string;
  readonly faccao?: string;
  readonly pronto: boolean;
  readonly conectado: boolean;
}

export interface LadoNoInicio {
  readonly lado: number;
  /** O time do lado (0 = A, 1 = B); ausente = cada um por si. */
  readonly time?: number;
  readonly tipo: 'humano' | 'ia';
  readonly dificuldade?: string;
  readonly nome: string;
  readonly faccao: string;
}

export type ResultadoPorLado = 'venceu' | 'perdeu';

/** O que o servidor diz a quem entra na partida: a semente, o mapa, os lados e quem voce e. */
export interface DadosDoInicio {
  readonly semente: number;
  readonly mapa: string;
  readonly lados: readonly LadoNoInicio[];
  readonly ladoLocal: number;
  readonly atrasoTicks: number;
  readonly hashACadaTicks: number;
  /** A velocidade que o dono escolheu no saguao (todos os clientes usam `tickMs / velocidade`). */
  readonly velocidade: number;
  /** R3: a nevoa do time e dividida nesta partida? */
  readonly nevoaCompartilhada: boolean;
}

export type DaSalaParaCliente =
  | {
      readonly t: 'sala';
      readonly codigo: string;
      readonly dono: number;
      readonly mapa: string;
      readonly velocidade: number;
      readonly nevoaCompartilhada: boolean;
      readonly vagas: readonly VagaNaSala[];
      readonly voceE: number;
      readonly token: string;
    }
  | ({ readonly t: 'inicio' } & DadosDoInicio)
  /**
   * J-SAVE-VOLTAR-PARA-A-PARTIDA — quem volta com o token no meio da partida: o save do juiz (no `tick`) e os turnos ja
   * emitidos depois dele. `inicio` e o mesmo do comeco (os lados e quem voce e), para a tela montar tudo igual.
   */
  | { readonly t: 'retomar'; readonly inicio: DadosDoInicio; readonly save: string; readonly tick: number; readonly turnos: readonly Extract<DoServidor, { t: 'turno' }>[] }
  | { readonly t: 'caiu'; readonly lado: number; readonly segundosParaDerrota: number }
  /** A pausa mudou: quem pausou, ha quantos segundos, quantas pausas cada lado ja usou e o tempo maximo. */
  | {
      readonly t: 'pausa';
      readonly pausado: boolean;
      readonly por: number | null;
      readonly desdeSegundos: number;
      readonly usadas: Readonly<Record<string, number>>;
      readonly maxSegundos: number;
    }
  /** O lado que tinha caido voltou: o aviso de queda some. */
  | { readonly t: 'voltou'; readonly lado: number }
  | { readonly t: 'fim'; readonly resultado: Readonly<Record<string, ResultadoPorLado>> }
  | { readonly t: 'erro'; readonly codigo: CodigoDeErro; readonly texto: string };

/** Tudo o que o servidor pode mandar a um cliente. */
export type MensagemDoServidor = DaSalaParaCliente | DoServidor;
