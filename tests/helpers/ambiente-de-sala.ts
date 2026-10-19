/**
 * O ambiente dos testes do servidor de salas: sobe o servidor numa porta livre (com um relogio injetado, porque o teste joga
 * mais rapido que o tempo real e o limite de mensagens por segundo olha esse relogio), abre clientes `ws`, monta a sala,
 * liga uma `criarSessaoEmRede` a cada um e roda o laco de passos. Usado por `J-ENTREGA-SERVIDOR-DE-SALA-servidor`,
 * `J-SAVE-JUIZ-NO-SERVIDOR`, `J-SAVE-VOLTAR-PARA-A-PARTIDA` e `J-TELA-PAUSA-E-DESISTENCIA`.
 */
import WebSocket from 'ws';
import { criarSessaoEmRede } from '../../src/rede/sessao-em-rede';
import type { SessaoEmRede } from '../../src/rede/sessao-em-rede';
import { criarCanal, transporteDoLockstep } from '../../src/rede/transporte-ws';
import type { Canal } from '../../src/rede/transporte-ws';
import type { DaSalaParaCliente, MensagemDoServidor } from '../../src/rede/protocolo-da-sala';
import { criarPartidaEmRede } from '../../src/sim/cenario';
import type { Command } from '../../src/sim/commands';
import { dadosDoMapa } from '../../server/src/juiz-nucleo';
import type { GameEvent, GameState } from '../../src/sim/state';
import { criarServidor } from '../../server/src/principal';
import type { OpcoesDoServidor, ServidorEmExecucao } from '../../server/src/principal';

export type Inicio = Extract<DaSalaParaCliente, { t: 'inicio' }>;
export type SalaVista = Extract<DaSalaParaCliente, { t: 'sala' }>;

export interface Cliente {
  readonly ws: WebSocket;
  readonly canal: Canal;
  readonly recebidas: MensagemDoServidor[];
  /** Espera a primeira mensagem do tipo `t` entre as recebidas a partir da posicao `depois`. */
  esperar<T extends MensagemDoServidor['t']>(t: T, depois?: number): Promise<Extract<MensagemDoServidor, { t: T }>>;
}

export interface SessaoDeTeste {
  readonly sessao: SessaoEmRede;
  readonly eventos: GameEvent[];
  readonly estados: GameState[];
}

export interface Ambiente {
  readonly servidor: ServidorEmExecucao;
  /** O relogio do servidor, em ms. */
  relogio(): number;
  /** Adianta o relogio do servidor (o tempo maximo da pausa, a varredura de sala). */
  avancarRelogio(ms: number): void;
  conectar(): Promise<Cliente>;
  /** Dono e convidado na sala, prontos, partida iniciada. */
  salaIniciada(): Promise<{ a: Cliente; b: Cliente; inicioA: Inicio; inicioB: Inicio; codigo: string }>;
  sessaoDoInicio(c: Cliente, inicio: Inicio, estadoInicial?: GameState): SessaoDeTeste;
  /**
   * Uma sala de `humanos` clientes e `ias` vagas de IA (nesta ordem de vaga), no mapa `mapa`, com o `time` de cada vaga; todos prontos,
   * partida iniciada. O primeiro cliente e o dono.
   */
  salaComVagas(opcoes: { humanos: number; ias: number; mapa: string; times?: ReadonlyArray<number | null> }): Promise<{ clientes: Cliente[]; inicios: Inicio[]; codigo: string }>;
  /** Da passos enquanto houver turno e cede o laco quando nao ha; o relogio do servidor anda 100 ms por volta que andou. */
  jogar(sessoes: ReadonlyArray<{ sessao: SessaoEmRede; roteiro: (tick: number) => Command[] }>, ate: number, tetoMs?: number): Promise<void>;
  fechar(): Promise<void>;
}

export async function criarAmbiente(opcoes: Partial<OpcoesDoServidor> = {}, fabrica: typeof criarServidor = criarServidor): Promise<Ambiente> {
  let relogio = 1000;
  const abertos: WebSocket[] = [];
  const servidor = await fabrica({ porta: 0, limites: { quedaToleradaSegundos: 1 }, agora: () => relogio, ...opcoes });

  async function conectar(): Promise<Cliente> {
    const ws = new WebSocket(`ws://127.0.0.1:${servidor.porta}/ws`);
    abertos.push(ws);
    await new Promise<void>((ok, falha) => {
      ws.once('open', () => ok());
      ws.once('error', falha);
    });
    const canal = criarCanal(ws as unknown as Parameters<typeof criarCanal>[0]);
    const recebidas: MensagemDoServidor[] = [];
    const espera: Array<() => void> = [];
    canal.ouvir((m) => {
      recebidas.push(m);
      for (const fn of [...espera]) fn();
    });
    return {
      ws, canal, recebidas,
      esperar: (t, depois = 0) => new Promise((ok, falha) => {
        const limite = setTimeout(() => falha(new Error(`nao chegou '${t}'`)), 10_000);
        const tentar = (): boolean => {
          const achada = recebidas.slice(depois).find((m) => m.t === t);
          if (achada === undefined) return false;
          clearTimeout(limite);
          ok(achada as never);
          return true;
        };
        if (!tentar()) {
          const fn = (): void => {
            if (tentar()) espera.splice(espera.indexOf(fn), 1);
          };
          espera.push(fn);
        }
      }),
    };
  }

  async function salaIniciada(): Promise<{ a: Cliente; b: Cliente; inicioA: Inicio; inicioB: Inicio; codigo: string }> {
    const a = await conectar();
    a.canal.enviar({ t: 'criar', nome: 'Ana' });
    const sala = await a.esperar('sala');
    const b = await conectar();
    b.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: 'Bia' });
    await b.esperar('sala');
    a.canal.enviar({ t: 'pronto', sim: true });
    b.canal.enviar({ t: 'pronto', sim: true });
    await new Promise<void>((ok) => {
      const v = setInterval(() => {
        const ultima = [...a.recebidas].reverse().find((m) => m.t === 'sala') as SalaVista | undefined;
        if (ultima !== undefined && ultima.vagas.filter((x) => x.pronto).length === 2) {
          clearInterval(v);
          ok();
        }
      }, 10);
    });
    a.canal.enviar({ t: 'iniciar' });
    return { a, b, inicioA: await a.esperar('inicio'), inicioB: await b.esperar('inicio'), codigo: sala.codigo };
  }

  function sessaoDoInicio(c: Cliente, inicio: Inicio, estadoInicial?: GameState): SessaoDeTeste {
    const dados = dadosDoMapa(inicio.mapa);
    const estado = estadoInicial ?? criarPartidaEmRede(inicio.mapa, inicio.semente, inicio.lados, dados);
    const sessao = criarSessaoEmRede(estado, {
      ladoLocal: inicio.ladoLocal, transporte: transporteDoLockstep(c.canal), atrasoTicks: inicio.atrasoTicks, hashACadaTicks: inicio.hashACadaTicks, dados,
    });
    const eventos: GameEvent[] = [];
    const estados: GameState[] = [estado];
    sessao.aoMudar((s) => {
      eventos.push(...s.events);
      estados.push(s);
    });
    return { sessao, eventos, estados };
  }

  async function salaComVagas(
    opcoes: { humanos: number; ias: number; mapa: string; times?: ReadonlyArray<number | null> },
  ): Promise<{ clientes: Cliente[]; inicios: Inicio[]; codigo: string }> {
    const dono = await conectar();
    dono.canal.enviar({ t: 'criar', nome: 'H0' });
    const sala = await dono.esperar('sala');
    dono.canal.enviar({ t: 'mapa', id: opcoes.mapa });
    const clientes = [dono];
    for (let i = 1; i < opcoes.humanos; i += 1) {
      const c = await conectar();
      c.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: `H${i}` });
      await c.esperar('sala');
      clientes.push(c);
    }
    for (let k = 0; k < opcoes.ias; k += 1) dono.canal.enviar({ t: 'vaga', indice: opcoes.humanos + k, tipo: 'ia-facil' });
    (opcoes.times ?? []).forEach((time, indice) => dono.canal.enviar({ t: 'time', indice, time }));
    for (const c of clientes) c.canal.enviar({ t: 'pronto', sim: true });
    const vagasEsperadas = opcoes.humanos + opcoes.ias;
    await new Promise<void>((ok) => {
      const v = setInterval(() => {
        const ultima = [...dono.recebidas].reverse().find((m) => m.t === 'sala') as SalaVista | undefined;
        if (ultima !== undefined && ultima.mapa === opcoes.mapa && ultima.vagas.filter((x) => x.pronto).length === vagasEsperadas
          && (opcoes.times ?? []).every((t, i) => ultima.vagas[i]?.time === t)) {
          clearInterval(v);
          ok();
        }
      }, 10);
    });
    dono.canal.enviar({ t: 'iniciar' });
    const inicios: Inicio[] = [];
    for (const c of clientes) inicios.push(await c.esperar('inicio'));
    return { clientes, inicios, codigo: sala.codigo };
  }

  async function jogar(
    sessoes: ReadonlyArray<{ sessao: SessaoEmRede; roteiro: (tick: number) => Command[] }>, ate: number, tetoMs = 110_000,
  ): Promise<void> {
    const limite = Date.now() + tetoMs;
    // o roteiro de um tick entra UMA vez, mesmo que o passo fique esperando o turno por varias voltas
    const jaEnfileirado = new Map<SessaoEmRede, number>();
    while (sessoes.some((s) => s.sessao.estado.tick < ate)) {
      if (Date.now() > limite) throw new Error(`parou no tick ${sessoes.map((s) => s.sessao.estado.tick).join('/')}`);
      let andou = false;
      for (const s of sessoes) {
        if (s.sessao.estado.tick >= ate) continue;
        if (jaEnfileirado.get(s.sessao) !== s.sessao.estado.tick) {
          jaEnfileirado.set(s.sessao, s.sessao.estado.tick);
          for (const c of s.roteiro(s.sessao.estado.tick)) s.sessao.enviar(c);
        }
        const antes = s.sessao.estado.tick;
        s.sessao.passo();
        if (s.sessao.estado.tick !== antes) andou = true;
      }
      if (andou) relogio += 100;
      else await new Promise((r) => setImmediate(r));
    }
  }

  return {
    servidor,
    relogio: () => relogio,
    avancarRelogio: (ms) => { relogio += ms; },
    conectar, salaIniciada, salaComVagas, sessaoDoInicio, jogar,
    fechar: async () => {
      for (const ws of abertos.splice(0)) ws.terminate();
      await servidor.fechar();
    },
  };
}
