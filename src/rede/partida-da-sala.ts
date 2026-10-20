/**
 * J-TELA-SALA-POR-LINK — a partida de uma sala, do lado do cliente: monta o estado inicial do `inicio` do servidor
 * (`criarPartidaEmRede`, sim pura), liga a `criarSessaoEmRede` ao canal e guarda o que a tela precisa dizer em cima do
 * jogo ("Esperando <nome>…", "<nome> caiu…", "as partidas deixaram de bater"). Sem DOM: o `main.ts` chama `aoPasso`
 * a cada passo do laco e mostra `aviso()`.
 *
 * J-SAVE-VOLTAR-PARA-A-PARTIDA — `montarPartidaRetomada`: quem volta no meio da partida carrega o save do juiz e roda os
 * turnos que o servidor mandou junto (`alcancar`, sem desenhar) antes de entrar no ritmo.
 */
import multiplayer from '../../data/multiplayer.json';
import temaSertao from '../../data/theme-sertao.json';
import { criarPartidaEmRede } from '../sim/cenario';
import { gameData } from '../sim/data';
import { carregar } from '../sim/save';
import type { GameState } from '../sim/state';
import type { DaSalaParaCliente, DadosDoInicio } from './protocolo-da-sala';
import type { DoServidor } from './protocolo';
import { criarSessaoEmRede, ladosParaAvisar } from './sessao-em-rede';
import type { SessaoEmRede, Transporte } from './sessao-em-rede';
import { transporteDoLockstep } from './transporte-ws';
import type { Canal } from './transporte-ws';

type Retomar = Extract<DaSalaParaCliente, { t: 'retomar' }>;

export interface PartidaDaSala {
  readonly estadoInicial: GameState;
  readonly sessao: SessaoEmRede;
  readonly ladoLocal: number;
  /** Depois de cada `sessao.passo()` do laco: `antes` e `depois` sao o estado de antes e de depois do passo. */
  aoPasso(antes: GameState, depois: GameState, agoraMs: number): void;
  /** O que dizer em cima do jogo agora, ou `null`. */
  aviso(agoraMs: number): string | null;
  /**
   * Roda, o mais rapido que der e sem desenhar, os turnos que ja estao na mao (uma partida retomada tem de ficar para tras ate
   * o tick dos outros); cede o laco de tempos em tempos para a rede entregar o resto. Numa partida que comeca agora, nao ha nada.
   */
  alcancar(): Promise<void>;
  readonly sairDaSala: () => void;
  /** A velocidade que o dono escolheu no saguao: fixa na partida inteira. */
  readonly velocidade: number;
  /** J-TELA-PAUSA-E-DESISTENCIA — pede a pausa (ou despausa) ao servidor; a pausa so vale quando o servidor a manda de volta. */
  alternarPausa(): void;
  /** O controle que as teclas do tempo usam numa sala: so a pausa (pelo servidor); acelerar e desacelerar nao fazem nada. */
  readonly controleDoTempo: { alternarPausa(): void; acelerar(): void; desacelerar(): void };
  /** Desistir: o `Surrender` do proprio lado (a mesa o carimba com o lado da conexao). */
  desistir(): void;
}

const nomeDoLado = (dados: DadosDoInicio, lado: number): string => dados.lados.find((l) => l.lado === lado)?.nome ?? `#${lado}`;

/** O transporte do lockstep que entrega primeiro os turnos que vieram no `retomar`, depois o que o canal for guardando. */
function transporteComPendentes(canal: Canal, pendentes: readonly Extract<DoServidor, { t: 'turno' }>[]): Transporte {
  const base = transporteDoLockstep(canal);
  return {
    enviar: (m) => { base.enviar(m); },
    aoReceber: (fn) => {
      for (const t of pendentes) fn(t);
      base.aoReceber(fn);
    },
  };
}

function montar(
  estadoInicial: GameState, dados: DadosDoInicio, canal: Canal, transporte: Transporte, textos: typeof temaSertao.sala, retomando = false, naoMandarPacotesAte = 0,
): PartidaDaSala {
  const sessao = criarSessaoEmRede(estadoInicial, {
    ladoLocal: dados.ladoLocal, transporte, atrasoTicks: dados.atrasoTicks, hashACadaTicks: dados.hashACadaTicks, retomando, naoMandarPacotesAte,
  });
  let paradoDesdeMs: number | null = null;
  let caiu: { readonly msg: Extract<DaSalaParaCliente, { t: 'caiu' }>; readonly quandoMs: number | null } | null = null;
  let acabou = false;
  let pausa: { readonly msg: Extract<DaSalaParaCliente, { t: 'pausa' }>; readonly quandoMs: number | null } | null = null;
  canal.ouvir((m) => {
    if (m.t === 'pausa') pausa = m.pausado ? { msg: m, quandoMs: null } : null;
    if (m.t === 'caiu') caiu = { msg: m, quandoMs: null };
    if (m.t === 'voltou' && caiu?.msg.lado === m.lado) caiu = null;
    if (m.t === 'fim') acabou = true;
  });
  return {
    estadoInicial, sessao, ladoLocal: dados.ladoLocal,
    aoPasso(antes, depois, agoraMs) {
      // parado = o passo nao andou (falta o turno de alguem): conta desde quando
      if (depois.tick === antes.tick) paradoDesdeMs ??= agoraMs;
      else paradoDesdeMs = null;
    },
    aviso(agoraMs) {
      if (sessao.desync !== null) return textos.dessincronizou;
      if (pausa !== null) {
        const desde = pausa.quandoMs ?? agoraMs;
        pausa = { msg: pausa.msg, quandoMs: desde };
        const segundos = Math.floor(pausa.msg.desdeSegundos + (agoraMs - desde) / 1000);
        const modelo = pausa.msg.por === dados.ladoLocal ? textos.pausadoPorVoce : textos.pausadoPor;
        return modelo
          .replace('{nome}', pausa.msg.por === null ? '' : nomeDoLado(dados, pausa.msg.por))
          .replace('{segundos}', String(segundos)).replace('{max}', String(pausa.msg.maxSegundos));
      }
      if (caiu !== null && !acabou) {
        const inicioDaQueda = caiu.quandoMs ?? agoraMs;
        caiu = { msg: caiu.msg, quandoMs: inicioDaQueda };
        const restam = Math.max(0, Math.ceil(caiu.msg.segundosParaDerrota - (agoraMs - inicioDaQueda) / 1000));
        return textos.caiu.replace('{nome}', nomeDoLado(dados, caiu.msg.lado)).replace('{segundos}', String(restam));
      }
      const lados = ladosParaAvisar(sessao, paradoDesdeMs, agoraMs, multiplayer.esperaAvisoMs);
      if (lados === null) return null;
      return textos.esperando.replace('{nome}', lados.map((l) => nomeDoLado(dados, l)).join(', '));
    },
    async alcancar() {
      for (;;) {
        for (let n = 0; n < 50; n += 1) {
          const antes = sessao.estado.tick;
          sessao.passo();
          if (sessao.estado.tick === antes) return;
        }
        await new Promise<void>((ok) => { setTimeout(ok, 0); });
      }
    },
    sairDaSala: () => canal.fechar(),
    velocidade: dados.velocidade,
    alternarPausa: () => { canal.enviar(pausa !== null ? { t: 'despausar' } : { t: 'pausar' }); },
    controleDoTempo: {
      alternarPausa: () => { canal.enviar(pausa !== null ? { t: 'despausar' } : { t: 'pausar' }); },
      acelerar: () => undefined,
      desacelerar: () => undefined,
    },
    desistir: () => { sessao.enviar({ type: 'Surrender' }); },
  };
}

/** A partida que comeca agora: o estado inicial vem da semente do servidor. */
export function montarPartidaDaSala(
  inicio: DadosDoInicio, canal: Canal, textos: typeof temaSertao.sala = temaSertao.sala,
): PartidaDaSala {
  const estado = criarPartidaEmRede(inicio.mapa, inicio.semente, inicio.lados, gameData, { nevoaCompartilhada: inicio.nevoaCompartilhada });
  return montar(estado, inicio, canal, transporteDoLockstep(canal), textos);
}

/** A partida em curso a que o jogador volta: o estado e o save do juiz, e os turnos pendentes entram na sessao antes de qualquer outro. */
export function montarPartidaRetomada(
  retomar: Retomar, canal: Canal, textos: typeof temaSertao.sala = temaSertao.sala,
): PartidaDaSala {
  const estado = carregar(retomar.save, gameData);
  const ultimoTurno = Math.max(retomar.tick, ...retomar.turnos.map((t) => t.tick));
  return montar(estado, retomar.inicio, canal, transporteComPendentes(canal, retomar.turnos), textos, true, ultimoTurno);
}
