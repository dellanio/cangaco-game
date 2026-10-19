/**
 * J-TELA-SALA-POR-LINK — a partida de uma sala, do lado do cliente: monta o estado inicial do `inicio` do servidor
 * (`criarPartidaEmRede`, sim pura), liga a `criarSessaoEmRede` ao canal e guarda o que a tela precisa dizer em cima do
 * jogo ("Esperando <nome>…", "<nome> caiu…", "as partidas deixaram de bater"). Sem DOM: o `main.ts` chama `aoPasso`
 * a cada passo do laco e mostra `aviso()`.
 */
import multiplayer from '../../data/multiplayer.json';
import temaSertao from '../../data/theme-sertao.json';
import { criarPartidaEmRede } from '../sim/cenario';
import { gameData } from '../sim/data';
import type { GameState } from '../sim/state';
import type { DaSalaParaCliente } from './protocolo-da-sala';
import { criarSessaoEmRede, ladosParaAvisar } from './sessao-em-rede';
import type { SessaoEmRede } from './sessao-em-rede';
import { transporteDoLockstep } from './transporte-ws';
import type { Canal } from './transporte-ws';

type Inicio = Extract<DaSalaParaCliente, { t: 'inicio' }>;
type Caiu = Extract<DaSalaParaCliente, { t: 'caiu' }>;

export interface PartidaDaSala {
  readonly estadoInicial: GameState;
  readonly sessao: SessaoEmRede;
  readonly ladoLocal: number;
  /** Depois de cada `sessao.passo()` do laco: `antes` e `depois` sao o estado de antes e de depois do passo. */
  aoPasso(antes: GameState, depois: GameState, agoraMs: number): void;
  /** O que dizer em cima do jogo agora, ou `null`. */
  aviso(agoraMs: number): string | null;
  /** A partida acabou no servidor (`fim`): o aviso de queda some. */
  readonly sairDaSala: () => void;
}

const nomeDoLado = (inicio: Inicio, lado: number): string => inicio.lados.find((l) => l.lado === lado)?.nome ?? `#${lado}`;

export function montarPartidaDaSala(inicio: Inicio, canal: Canal, textos: typeof temaSertao.sala = temaSertao.sala): PartidaDaSala {
  const estadoInicial = criarPartidaEmRede(inicio.mapa, inicio.semente, inicio.lados, gameData);
  const sessao = criarSessaoEmRede(estadoInicial, {
    ladoLocal: inicio.ladoLocal, transporte: transporteDoLockstep(canal), atrasoTicks: inicio.atrasoTicks, hashACadaTicks: inicio.hashACadaTicks,
  });
  let paradoDesdeMs: number | null = null;
  let caiu: { readonly msg: Caiu; readonly quandoMs: number | null } | null = null;
  let acabou = false;
  canal.ouvir((m) => {
    if (m.t === 'caiu') caiu = { msg: m, quandoMs: null };
    if (m.t === 'fim') acabou = true;
  });
  return {
    estadoInicial, sessao, ladoLocal: inicio.ladoLocal,
    aoPasso(antes, depois, agoraMs) {
      // parado = o passo nao andou (falta o turno de alguem): conta desde quando
      if (depois.tick === antes.tick) paradoDesdeMs ??= agoraMs;
      else paradoDesdeMs = null;
    },
    aviso(agoraMs) {
      if (sessao.desync !== null) return textos.dessincronizou;
      if (caiu !== null && !acabou) {
        const inicioDaQueda = caiu.quandoMs ?? agoraMs;
        caiu = { msg: caiu.msg, quandoMs: inicioDaQueda };
        const restam = Math.max(0, Math.ceil(caiu.msg.segundosParaDerrota - (agoraMs - inicioDaQueda) / 1000));
        return textos.caiu.replace('{nome}', nomeDoLado(inicio, caiu.msg.lado)).replace('{segundos}', String(restam));
      }
      const lados = ladosParaAvisar(sessao, paradoDesdeMs, agoraMs, multiplayer.esperaAvisoMs);
      if (lados === null) return null;
      return textos.esperando.replace('{nome}', lados.map((l) => nomeDoLado(inicio, l)).join(', '));
    },
    sairDaSala: () => canal.fechar(),
  };
}
