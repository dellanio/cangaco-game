/**
 * J-ENTREGA-SERVIDOR-DE-SALA (M4), aceite 3 — o servidor DE VERDADE: o teste o sobe numa porta livre, dois clientes
 * `ws` criam e entram na sala, ficam prontos, o dono inicia; cada cliente roda a sim com a `criarSessaoEmRede` por
 * 2 000 ticks e os hashes batem; o lado escrito pelo cliente nao vale; quem cai e dado como derrotado depois do tempo
 * (reduzido aqui). Mais a borda: versao, formato, tamanho, taxa e tres erros seguidos.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { criarSessaoEmRede } from '../src/rede/sessao-em-rede';
import type { SessaoEmRede } from '../src/rede/sessao-em-rede';
import { criarCanal, transporteDoLockstep } from '../src/rede/transporte-ws';
import type { Canal } from '../src/rede/transporte-ws';
import { VERSAO_DO_PROTOCOLO, type DaSalaParaCliente, type MensagemDoServidor } from '../src/rede/protocolo-da-sala';
import { criarPartidaEmRede } from '../src/sim/cenario';
import type { Command } from '../src/sim/commands';
import { gameData } from '../src/sim/data';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { resultadoDaPartida } from '../src/sim/partida';
import type { GameEvent, GameState } from '../src/sim/state';
import { criarServidor } from '../server/src/principal';
import type { ServidorEmExecucao } from '../server/src/principal';
import { gravarEvidencia } from './helpers/evidence';
import { lugarLivre, militaresDe, trechoDeRua } from './helpers/dois-humanos';

const TETO = 120_000;
const TICKS = 2000;

let servidor: ServidorEmExecucao;
const abertos: WebSocket[] = [];
/** O relogio do servidor: o teste joga mais rapido que o tempo real, entao o limite de mensagens por segundo
 *  olha um relogio que anda 100 ms (um tick) por volta do laco de `jogar`. */
let relogio = 1000;

beforeEach(async () => {
  relogio = 1000;
  servidor = await criarServidor({ porta: 0, limites: { quedaToleradaSegundos: 1 }, agora: () => relogio });
});
afterEach(async () => {
  for (const ws of abertos.splice(0)) ws.terminate();
  await servidor.fechar();
});

interface Cliente {
  readonly ws: WebSocket;
  readonly canal: Canal;
  readonly recebidas: MensagemDoServidor[];
  esperar<T extends MensagemDoServidor['t']>(t: T, depois?: number): Promise<Extract<MensagemDoServidor, { t: T }>>;
}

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

/** Dono e convidado na sala, prontos, partida iniciada. Devolve os dois clientes e o `inicio` de cada um. */
async function salaIniciada(): Promise<{ a: Cliente; b: Cliente; inicioA: Extract<DaSalaParaCliente, { t: 'inicio' }>; inicioB: Extract<DaSalaParaCliente, { t: 'inicio' }> }> {
  const a = await conectar();
  a.canal.enviar({ t: 'criar', nome: 'Ana' });
  const sala = await a.esperar('sala');
  const b = await conectar();
  b.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: 'Bia' });
  await b.esperar('sala');
  a.canal.enviar({ t: 'pronto', sim: true });
  b.canal.enviar({ t: 'pronto', sim: true });
  // espera o servidor ter os dois prontos antes do iniciar
  await new Promise<void>((ok) => {
    const v = setInterval(() => {
      const ultima = [...a.recebidas].reverse().find((m) => m.t === 'sala') as Extract<DaSalaParaCliente, { t: 'sala' }> | undefined;
      if (ultima !== undefined && ultima.vagas.filter((x) => x.pronto).length === 2) {
        clearInterval(v);
        ok();
      }
    }, 10);
  });
  a.canal.enviar({ t: 'iniciar' });
  return { a, b, inicioA: await a.esperar('inicio'), inicioB: await b.esperar('inicio') };
}

/** Uma sessao em rede ligada ao canal do cliente, com o estado que `criarPartidaEmRede` monta do `inicio`. */
function sessaoDoInicio(c: Cliente, inicio: Extract<DaSalaParaCliente, { t: 'inicio' }>): { sessao: SessaoEmRede; eventos: GameEvent[]; estados: GameState[] } {
  const estado = criarPartidaEmRede(inicio.mapa, inicio.semente, inicio.lados, gameData);
  const sessao = criarSessaoEmRede(estado, {
    ladoLocal: inicio.ladoLocal, transporte: transporteDoLockstep(c.canal), atrasoTicks: inicio.atrasoTicks, hashACadaTicks: inicio.hashACadaTicks,
  });
  const eventos: GameEvent[] = [];
  const estados: GameState[] = [estado];
  sessao.aoMudar((s) => {
    eventos.push(...s.events);
    estados.push(s);
  });
  return { sessao, eventos, estados };
}

/** Passa o laco (a rede) ate o `fim` do chamador: da passos enquanto houver turno e cede o laco quando nao ha. */
async function jogar(
  sessoes: ReadonlyArray<{ sessao: SessaoEmRede; roteiro: (tick: number) => Command[] }>, ate: number,
): Promise<void> {
  const limite = Date.now() + TETO - 10_000;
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

describe('J-ENTREGA-SERVIDOR-DE-SALA — aceite 3: o servidor de verdade', () => {
  it('dois clientes jogam 2 000 ticks pela sala e chegam ao mesmo hash; o lado escrito pelo cliente nao vale', async () => {
    const { a, b, inicioA, inicioB } = await salaIniciada();
    expect(inicioA.semente).toBe(inicioB.semente);
    expect([inicioA.ladoLocal, inicioB.ladoLocal]).toEqual([0, 1]);
    expect(inicioA.lados.map((l) => l.tipo)).toEqual(['humano', 'humano']);

    const A = sessaoDoInicio(a, inicioA);
    const B = sessaoDoInicio(b, inicioB);
    const base = A.estados[0]!;
    const casaDeA = lugarLivre(base, 'woodcutters', 0);
    const ruaDeB = trechoDeRua(base, 1);
    const tropaDeB = militaresDe(base, 1).slice(0, 2);
    expect(tropaDeB.length).toBe(2);
    const antesDaTropa = tropaDeB.map((id) => ({ ...base.unidades.porId[id]! }));

    const roteiroA = (tick: number): Command[] => {
      if (tick === 5) return [{ type: 'PlaceBlueprint', buildingId: 'woodcutters', gx: casaDeA.gx, gy: casaDeA.gy }];
      // A se faz passar pelo lado 1: escreve `lado: 1` e manda a tropa de B marchar
      if (tick === 40) return [{ type: 'MoveUnits', unidades: tropaDeB, destino: { gx: 3, gy: 3 }, lado: 1 } as unknown as Command];
      return [];
    };
    const roteiroB = (tick: number): Command[] => (tick === 10 ? [{ type: 'PlaceRoad', tiles: ruaDeB }] : []);

    await jogar([{ sessao: A.sessao, roteiro: roteiroA }, { sessao: B.sessao, roteiro: roteiroB }], TICKS);

    expect(A.sessao.estado.tick).toBe(TICKS);
    expect(B.sessao.estado.tick).toBe(TICKS);
    expect(A.sessao.desync).toBeNull();
    expect(B.sessao.desync).toBeNull();
    const hashA = hashDoEstado(A.sessao.estado);
    expect(hashDoEstado(B.sessao.estado)).toBe(hashA);

    // o que A construiu e de A; a rua de B e de B
    const doLado = (s: GameState, lado: number): string[] => s.predios.ordem.filter((id) => s.predios.porId[id]?.lado === lado && s.predios.porId[id]?.tipo === 'woodcutters');
    expect(doLado(A.sessao.estado, 0).length).toBeGreaterThan(0);
    expect(doLado(A.sessao.estado, 1)).toEqual([]);
    expect(Object.keys(A.sessao.estado.donoDoTile ?? {}).length).toBeGreaterThan(0);

    // a ordem de A sobre a tropa de B foi recusada pela posse, e a tropa de B nao marchou para onde A mandou
    const recusas = A.eventos.filter((e) => e.type === 'command-rejected' && e.motivo === 'nao-e-seu');
    expect(recusas.length).toBe(1);
    for (const [i, id] of tropaDeB.entries()) {
      const depois = A.sessao.estado.unidades.porId[id];
      expect(depois?.lado).toBe(1);
      expect(Math.abs((depois?.gx ?? 0) - 3) + Math.abs((depois?.gy ?? 0) - 3)).toBeGreaterThan(5);
      expect(antesDaTropa[i]?.lado).toBe(1);
    }

    gravarEvidencia('J-ENTREGA-SERVIDOR-DE-SALA', { aceite3: { ticks: TICKS, hash: hashA, recusasPorLado: recusas.length } });
  }, TETO);

  it('o cliente que cai e dado como derrotado depois do tempo; o outro segue e vence', async () => {
    const { a, b, inicioA, inicioB } = await salaIniciada();
    const A = sessaoDoInicio(a, inicioA);
    const B = sessaoDoInicio(b, inicioB);
    await jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }], 40);

    const antes = a.recebidas.length;
    b.ws.terminate();
    const caiu = await a.esperar('caiu', antes);
    expect(caiu.lado).toBe(1);
    expect(caiu.segundosParaDerrota).toBe(1);

    // o jogo de A espera por B ate o servidor desistir por ele; A continua dando passos
    const fim = await a.esperar('fim', antes);
    expect(fim.resultado).toEqual({ 1: 'perdeu', 0: 'venceu' });
    await jogar([{ sessao: A.sessao, roteiro: () => [] }], 80);
    expect(resultadoDaPartida(A.sessao.estado, 0, gameData)).toBe('venceu');
    expect(resultadoDaPartida(A.sessao.estado, 1, gameData)).toBe('perdeu');
  }, TETO);
});

describe('J-ENTREGA-SERVIDOR-DE-SALA — a borda do servidor', () => {
  const bruto = async (): Promise<{ ws: WebSocket; msgs: Array<Record<string, unknown>>; fechou: Promise<void> }> => {
    const ws = new WebSocket(`ws://127.0.0.1:${servidor.porta}/ws`);
    abertos.push(ws);
    const msgs: Array<Record<string, unknown>> = [];
    ws.on('message', (d) => msgs.push(JSON.parse(d.toString('utf8')) as Record<string, unknown>));
    const fechou = new Promise<void>((ok) => ws.once('close', () => ok()));
    await new Promise<void>((ok) => ws.once('open', () => ok()));
    return { ws, msgs, fechou };
  };
  const aguardar = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

  it('sala inexistente, versao errada, formato invalido e comando desconhecido devolvem o erro certo', async () => {
    const c = await bruto();
    c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, t: 'entrar', codigo: 'ZZZZ', nome: 'Ana' }));
    c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO - 1, t: 'criar', nome: 'Ana' }));
    c.ws.send('isto nao e json');
    await aguardar(150);
    expect(c.msgs.map((m) => m['codigo'])).toEqual(['sala-inexistente', 'versao', 'mensagem-invalida']);
    expect(servidor.salasVivas()).toBe(0);
  });

  it('tres erros seguidos fecham a conexao; o comando de tipo desconhecido e mensagem-invalida', async () => {
    const c = await bruto();
    c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, t: 'pacote', tick: 3, comandos: [{ type: 'ApagarTudo' }] }));
    c.ws.send('x');
    c.ws.send('y');
    await c.fechou;
    expect(c.msgs.every((m) => m['codigo'] === 'mensagem-invalida')).toBe(true);
  });

  it('mensagem acima do tamanho e recusada', async () => {
    const c = await bruto();
    c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, t: 'criar', nome: 'x'.repeat(20_000) }));
    await aguardar(150);
    expect(c.msgs[0]?.['codigo']).toBe('mensagem-invalida');
  });

  it('mais que o limite por segundo e recusado', async () => {
    const c = await bruto();
    for (let i = 0; i < 60; i += 1) c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, t: 'sair' }));
    await aguardar(300);
    expect(c.msgs.some((m) => m['texto'] === 'mensagens demais por segundo')).toBe(true);
  });

  it('so o dono inicia; o convidado recebe nao-e-o-dono', async () => {
    const a = await conectar();
    a.canal.enviar({ t: 'criar', nome: 'Ana' });
    const sala = await a.esperar('sala');
    const b = await conectar();
    b.canal.enviar({ t: 'entrar', codigo: sala.codigo.toLowerCase(), nome: 'Bia' });
    await b.esperar('sala');
    const antes = b.recebidas.length;
    b.canal.enviar({ t: 'iniciar' });
    const erro = await b.esperar('erro', antes);
    expect(erro.codigo).toBe('nao-e-o-dono');
    // terceiro jogador: sala cheia
    const c = await conectar();
    c.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: 'Cris' });
    expect((await c.esperar('erro')).codigo).toBe('sala-cheia');
  });

  it('a sala ociosa e a que acabou ha tempo sao varridas', async () => {
    const a = await conectar();
    a.canal.enviar({ t: 'criar', nome: 'Ana' });
    await a.esperar('sala');
    expect(servidor.salasVivas()).toBe(1);
    servidor.varrer(relogio + 119 * 60_000);
    expect(servidor.salasVivas()).toBe(1);
    servidor.varrer(relogio + 121 * 60_000);
    expect(servidor.salasVivas()).toBe(0);
  });

  it('/saude responde ok', async () => {
    const r = await fetch(`http://127.0.0.1:${servidor.porta}/saude`);
    expect(await r.text()).toBe('ok');
  });
});
