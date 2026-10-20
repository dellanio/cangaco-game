/**
 * J-SAVE-DOIS-JOGADORES-SEM-REDE (docs/specs/multiplayer/M3-dois-jogadores-sem-rede.md): o lockstep inteiro num
 * processo so. A mesa de turnos (o "servidor") e duas sessoes em rede, ligadas por um transporte de mentira com
 * relogio simulado. Aceites 1 e 2 (mesa), 3 (partida espelhada), 4 (atraso), 5 (um lado some), 6 (desync).
 */
import { describe, expect, it } from 'vitest';
import multiplayer from '../data/multiplayer.json';
import { criarMesaDeTurnos } from '../src/rede/mesa-de-turnos';
import type { DoCliente, DoServidor } from '../src/rede/protocolo';
import { criarSessaoEmRede, ladosParaAvisar } from '../src/rede/sessao-em-rede';
import type { SessaoEmRede } from '../src/rede/sessao-em-rede';
import type { Command, ComandoComLado } from '../src/sim/commands';
import { gameData } from '../src/sim/data';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { createRng, nextFloat } from '../src/sim/rng';
import type { RngState } from '../src/sim/rng';
import type { GameState } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { gravarEvidencia } from './helpers/evidence';
import { doisHumanos, lugarLivre, LADO_A, LADO_B, militaresDe, prediosDe, trechoDeRua } from './helpers/dois-humanos';

const ATRASO = multiplayer.atrasoTicks;
const CADA = multiplayer.hashACadaTicks;
const LADOS = [LADO_A, LADO_B] as const;
const MS_POR_TICK = gameData.tempo.tickMs;
const TETO = 300_000;

// ---------- aceite 1 e 2: a mesa, por tabela ----------

const pacote = (tick: number, ...comandos: Command[]): DoCliente => ({ t: 'pacote', tick, comandos });
const turnos = (saida: readonly DoServidor[]): Array<Extract<DoServidor, { t: 'turno' }>> =>
  saida.filter((m): m is Extract<DoServidor, { t: 'turno' }> => m.t === 'turno');
const mover = (ids: string[], gx: number): Command => ({ type: 'MoveUnits', unidades: ids, destino: { gx, gy: 1 } });

describe('J-SAVE-DOIS-JOGADORES-SEM-REDE — aceite 1: a mesa', () => {
  it('com os pacotes dos dois lados do tick T emite o turno T uma vez; com so um, nao emite e diz quem falta', () => {
    const mesa = criarMesaDeTurnos([0, 2], ATRASO);
    const T = ATRASO + 1;
    const so0 = mesa.receber(0, pacote(T));
    expect(turnos(so0)).toEqual([]);
    expect(so0).toEqual([{ t: 'esperando', lados: [2] }]);
    const completo = mesa.receber(2, pacote(T));
    expect(turnos(completo)).toEqual([{ t: 'turno', tick: T, comandos: [] }]);
    // uma vez so: o pacote repetido nao reemite
    expect(mesa.receber(2, pacote(T))).toEqual([]);
    expect(mesa.receber(0, pacote(T))).toEqual([]);
  });

  it('o lado do comando vem da conexao, mesmo que o cliente escreva outro', () => {
    const mesa = criarMesaDeTurnos([0, 2], ATRASO);
    const T = ATRASO + 1;
    const falso = { ...mover(['u1'], 5), lado: 0 } as unknown as Command; // o lado 2 tenta se passar pelo 0
    mesa.receber(2, pacote(T, falso));
    const [turno] = turnos(mesa.receber(0, pacote(T)));
    expect(turno?.comandos).toEqual([{ ...mover(['u1'], 5), lado: 2 }]);
  });

  it('a ordem e lado 0 antes do 2 e, dentro do lado, a de envio (qualquer que seja a ordem de chegada)', () => {
    for (const ordem of [[0, 2], [2, 0]] as const) {
      const mesa = criarMesaDeTurnos([2, 0], ATRASO);
      const T = ATRASO + 1;
      const feitos: Record<number, Command[]> = { 0: [mover(['a'], 1), mover(['b'], 2)], 2: [mover(['c'], 3), mover(['d'], 4)] };
      let saida: DoServidor[] = [];
      for (const lado of ordem) saida = mesa.receber(lado, pacote(T, ...(feitos[lado] ?? [])));
      const [turno] = turnos(saida);
      expect((turno?.comandos as ComandoComLado[]).map((c) => [c.lado, (c as unknown as { unidades: string[] }).unidades[0]])).toEqual(
        [[0, 'a'], [0, 'b'], [2, 'c'], [2, 'd']],
      );
    }
  });

  it('os turnos saem em ordem de tick, mesmo com pacotes chegando fora de ordem', () => {
    const mesa = criarMesaDeTurnos([0, 2], ATRASO);
    const T = ATRASO + 1;
    mesa.receber(0, pacote(T + 1));
    mesa.receber(2, pacote(T + 1));
    expect(turnos(mesa.receber(0, pacote(T))).length).toBe(0);
    expect(turnos(mesa.receber(2, pacote(T))).map((t) => t.tick)).toEqual([T, T + 1]);
  });

  it('o lado que nao e da sala e ignorado', () => {
    const mesa = criarMesaDeTurnos([0, 2], ATRASO);
    expect(mesa.receber(7, pacote(ATRASO + 1))).toEqual([]);
  });
});

describe('J-SAVE-DOIS-JOGADORES-SEM-REDE — aceite 2: os primeiros turnos', () => {
  it('saem vazios sem pacote nenhum, e o primeiro com pacote e o atraso + 1', () => {
    const mesa = criarMesaDeTurnos([0, 2], ATRASO);
    expect(mesa.inicio()).toEqual(Array.from({ length: ATRASO }, (_, i) => ({ t: 'turno', tick: i + 1, comandos: [] })));
    // pacote de tick que ja e turno vazio: ignorado
    expect(mesa.receber(0, pacote(1))).toEqual([]);
  });
});

// ---------- a rede de mentira ----------

interface Rede {
  readonly sessoes: Record<number, SessaoEmRede>;
  readonly turnosDaMesa: Array<Extract<DoServidor, { t: 'turno' }>>;
  readonly saidasDaMesa: DoServidor[];
  /** Roda um quadro de 100 ms: entrega o que venceu, cada cliente enfileira o roteiro e da um passo. */
  quadro(): void;
  agoraMs(): number;
  /** Os lados que ainda mandam (o teste do aceite 5 tira um). */
  ativos: Set<number>;
}

type Roteiro = ReadonlyMap<number, readonly Command[]>;

function montarRede(
  base: GameState, roteiros: Record<number, Roteiro>, latenciaMs: (() => number) | null,
): Rede {
  const mesa = criarMesaDeTurnos(LADOS, ATRASO);
  const clientes = new Map<number, (m: DoServidor) => void>();
  let agora = 0;
  let seq = 0;
  const fila: Array<{ quando: number; seq: number; entrega: () => void }> = [];
  const turnosDaMesa: Array<Extract<DoServidor, { t: 'turno' }>> = [];
  const saidasDaMesa: DoServidor[] = [];
  const ativos = new Set<number>(LADOS);
  const atraso = (): number => (latenciaMs === null ? 0 : latenciaMs());
  const agendar = (quando: number, entrega: () => void): void => {
    fila.push({ quando, seq: (seq += 1), entrega });
  };
  const difundir = (saida: readonly DoServidor[]): void => {
    for (const m of saida) {
      saidasDaMesa.push(m);
      if (m.t === 'turno') turnosDaMesa.push(m);
      for (const [, receber] of clientes) agendar(agora + atraso(), () => receber(m));
    }
  };
  const entregarVencidos = (): void => {
    for (;;) {
      fila.sort((a, b) => a.quando - b.quando || a.seq - b.seq);
      const proximo = fila[0];
      if (proximo === undefined || proximo.quando > agora) return;
      fila.shift();
      proximo.entrega();
    }
  };

  const sessoes: Record<number, SessaoEmRede> = {};
  for (const lado of LADOS) {
    sessoes[lado] = criarSessaoEmRede(base, {
      ladoLocal: lado,
      atrasoTicks: ATRASO,
      hashACadaTicks: CADA,
      transporte: {
        enviar: (msg) => {
          if (!ativos.has(lado)) return;
          agendar(agora + atraso(), () => difundir(mesa.receber(lado, msg)));
        },
        aoReceber: (fn) => {
          clientes.set(lado, fn);
        },
      },
    });
  }
  difundir(mesa.inicio());
  entregarVencidos();

  return {
    sessoes,
    turnosDaMesa,
    saidasDaMesa,
    ativos,
    agoraMs: () => agora,
    quadro() {
      agora += MS_POR_TICK;
      entregarVencidos();
      for (const lado of LADOS) {
        const s = sessoes[lado] as SessaoEmRede;
        for (const c of roteiros[lado]?.get(s.estado.tick) ?? []) s.enviar(c);
        s.passo();
        entregarVencidos();
      }
    },
  };
}

/** O que cada lado faz, pelo tick LOCAL em que enfileira: constroi, treina, marcha, carrega. */
function roteiroDe(base: GameState, eu: number, ate: number): Roteiro {
  const r = new Map<number, Command[]>();
  const poe = (t: number, c: Command): void => {
    r.set(t, [...(r.get(t) ?? []), c]);
  };
  const c = (eu === LADO_A ? 1 : -1);
  poe(5, { type: 'PlaceBlueprint', buildingId: 'woodcutters', ...lugarLivre(base, 'woodcutters', eu) });
  poe(8, { type: 'PlaceRoad', tiles: trechoDeRua(base, eu) });
  poe(20, { type: 'EnqueueTraining', predio: prediosDe(base, eu).find((id) => base.predios.porId[id]?.tipo === 'schoolhouse')!, unidade: 'laborer' });
  const tropa = militaresDe(base, eu).slice(0, 8);
  for (let t = 300; t < ate; t += 400) {
    const k = Math.floor(t / 400) % 2 === 0 ? 1 : -1;
    const centro = base.unidades.porId[tropa[0]!]!;
    poe(t, { type: 'MoveUnits', unidades: tropa, destino: { gx: centro.gx + c * k * 6, gy: centro.gy + 8 } });
  }
  poe(1500, { type: 'PlaceBlueprint', buildingId: 'quarry', ...lugarLivre(base, 'quarry', eu) });
  poe(2500, { type: 'StormAttack', unidades: tropa });
  return r;
}

/** Roda a rede ate as duas sessoes chegarem a `ticks` (ou ate `quadrosMax`). Devolve os hashes por checkpoint de 100 ticks. */
function jogar(rede: Rede, ticks: number, quadrosMax = ticks * 6): Record<number, Array<[number, string]>> {
  const pontos: Record<number, Array<[number, string]>> = { [LADO_A]: [], [LADO_B]: [] };
  for (const lado of LADOS) {
    (rede.sessoes[lado] as SessaoEmRede).aoMudar((e) => {
      if (e.tick % 100 === 0) (pontos[lado] as Array<[number, string]>).push([e.tick, hashDoEstado(e)]);
    });
  }
  for (let q = 0; q < quadrosMax; q += 1) {
    if (LADOS.every((l) => (rede.sessoes[l] as SessaoEmRede).estado.tick >= ticks)) break;
    rede.quadro();
  }
  return pontos;
}

/** Um `step` unico que recebe os mesmos turnos que a mesa emitiu. */
function referencia(base: GameState, turnosDaMesa: ReadonlyArray<Extract<DoServidor, { t: 'turno' }>>, ticks: number): Array<[number, string]> {
  const porTick = new Map(turnosDaMesa.map((t) => [t.tick, t.comandos]));
  const pontos: Array<[number, string]> = [];
  let s = base;
  while (s.tick < ticks) {
    const turno = porTick.get(s.tick + 1);
    if (turno === undefined) throw new Error(`a mesa nao emitiu o turno ${s.tick + 1}`);
    s = step(s, turno, gameData);
    if (s.tick % 100 === 0) pontos.push([s.tick, hashDoEstado(s)]);
  }
  return pontos;
}

// ---------- aceite 3 ----------

describe('J-SAVE-DOIS-JOGADORES-SEM-REDE — aceite 3: partida espelhada', () => {
  const TICKS = 6000;
  const base = doisHumanos();
  const roteiros = { [LADO_A]: roteiroDe(base, LADO_A, TICKS), [LADO_B]: roteiroDe(base, LADO_B, TICKS) };

  it('6 000 ticks: os hashes das duas sessoes sao iguais em todo checkpoint, e iguais aos de um step unico com os mesmos turnos', () => {
    const rede = montarRede(base, roteiros, null);
    const pontos = jogar(rede, TICKS);
    expect(pontos[LADO_A]!.length).toBe(TICKS / 100);
    expect(pontos[LADO_B]).toEqual(pontos[LADO_A]);
    expect(referencia(base, rede.turnosDaMesa, TICKS)).toEqual(pontos[LADO_A]);
    // sem atraso de rede o jogo nunca para por falta de turno (alem do primeiro quadro)
    expect((rede.sessoes[LADO_A] as SessaoEmRede).passosParados).toBe(0);
    // os comandos entraram: cada lado construiu
    const fim = (rede.sessoes[LADO_A] as SessaoEmRede).estado;
    for (const lado of LADOS) {
      expect(fim.predios.ordem.some((id) => !base.predios.ordem.includes(id) && fim.predios.porId[id]!.lado === lado), `lado ${lado} construiu`).toBe(true);
    }
  }, TETO);

  it('o comando dado no tick T so entra no mundo no T + atraso, tambem na maquina de quem clicou', () => {
    const rede = montarRede(base, { [LADO_A]: new Map([[5, [{ type: 'PlaceBlueprint', buildingId: 'woodcutters', ...lugarLivre(base, 'woodcutters', LADO_A) }]]]), [LADO_B]: new Map() }, null);
    const a = rede.sessoes[LADO_A] as SessaoEmRede;
    const novos = (): number => a.estado.predios.ordem.length - base.predios.ordem.length;
    const quando: number[] = [];
    for (let i = 0; i < 20; i += 1) {
      rede.quadro();
      if (novos() > 0) quando.push(a.estado.tick);
    }
    // enfileirado com o estado no tick 5: vai no pacote do passo 6 (tick 6 + atraso = 8)
    expect(quando[0]).toBe(5 + 1 + ATRASO);
  });
});

// ---------- aceite 4 ----------

describe('J-SAVE-DOIS-JOGADORES-SEM-REDE — aceite 4: atraso de rede', () => {
  const TICKS = 3000;
  const base = doisHumanos();
  const roteiros = { [LADO_A]: roteiroDe(base, LADO_A, TICKS), [LADO_B]: roteiroDe(base, LADO_B, TICKS) };

  it('cada mensagem de 0 a 400 ms (sorteio semeado): os hashes continuam iguais', () => {
    let rng: RngState = createRng(20261018);
    const sorteio = (): number => {
      const r = nextFloat(rng);
      rng = r.rng;
      return Math.floor(r.value * 401);
    };
    const rede = montarRede(base, roteiros, sorteio);
    const pontos = jogar(rede, TICKS, TICKS * 12);
    expect(pontos[LADO_A]!.length).toBe(TICKS / 100);
    expect(pontos[LADO_B]).toEqual(pontos[LADO_A]);
    expect(referencia(base, rede.turnosDaMesa, TICKS)).toEqual(pontos[LADO_A]);
    const a = rede.sessoes[LADO_A] as SessaoEmRede;
    const b = rede.sessoes[LADO_B] as SessaoEmRede;
    // com 400 ms de atraso e 200 ms de folga, o jogo para de verdade: a espera e medida, nao zero
    expect(a.passosParados + b.passosParados).toBeGreaterThan(0);
    gravarEvidencia('J-SAVE-DOIS-JOGADORES-SEM-REDE', {
      ticks: TICKS,
      latenciaMs: [0, 400],
      passosParadosLadoA: a.passosParados,
      passosParadosLadoB: b.passosParados,
      tempoSimuladoMs: rede.agoraMs(),
      tempoSemEsperaMs: TICKS * MS_POR_TICK,
    });
  }, TETO);
});

// ---------- aceite 5 ----------

describe('J-SAVE-DOIS-JOGADORES-SEM-REDE — aceite 5: um lado some', () => {
  it('o lado 2 para de mandar no tick 300: o lado 0 nao passa do tick 302 e a mesa diz esperando [2]', () => {
    const base = doisHumanos();
    const rede = montarRede(base, { [LADO_A]: new Map(), [LADO_B]: new Map() }, null);
    const a = rede.sessoes[LADO_A] as SessaoEmRede;
    const b = rede.sessoes[LADO_B] as SessaoEmRede;
    for (let q = 0; q < 2000 && b.estado.tick < 300; q += 1) rede.quadro();
    expect(b.estado.tick).toBe(300);
    rede.ativos.delete(LADO_B);
    for (let q = 0; q < 200; q += 1) rede.quadro();
    // o ultimo turno completo e o 302 (o pacote do lado 2 para o tick 302 saiu no passo 300)
    expect(a.estado.tick).toBe(300 + ATRASO);
    const ultima = [...rede.saidasDaMesa].reverse().find((m) => m.t === 'esperando');
    expect(ultima).toEqual({ t: 'esperando', lados: [LADO_B] });
    expect(a.esperando).toEqual([LADO_B]);
    expect(a.passosParados).toBeGreaterThan(100);
    // o aviso "Esperando..." so depois de esperaAvisoMs
    expect(ladosParaAvisar(a, 0, multiplayer.esperaAvisoMs - 1, multiplayer.esperaAvisoMs)).toBeNull();
    expect(ladosParaAvisar(a, 0, multiplayer.esperaAvisoMs, multiplayer.esperaAvisoMs)).toEqual([LADO_B]);
    expect(ladosParaAvisar(a, null, 99_999, multiplayer.esperaAvisoMs)).toBeNull();
  }, TETO);
});

// ---------- aceite 6 ----------

describe('J-SAVE-DOIS-JOGADORES-SEM-REDE — aceite 6: desync', () => {
  it('alterar o estado de uma sessao no tick 1 000 faz a mesa emitir desync no primeiro checkpoint seguinte, e nenhum turno depois', () => {
    const base = doisHumanos();
    const rede = montarRede(base, { [LADO_A]: new Map(), [LADO_B]: new Map() }, null);
    const b = rede.sessoes[LADO_B] as SessaoEmRede;
    for (let q = 0; q < 3000 && b.estado.tick < 1000; q += 1) rede.quadro();
    expect(b.estado.tick).toBe(1000);
    // fora do protocolo: o rng de uma maquina anda um tick a frente
    b.substituir({ ...b.estado, rng: { ...b.estado.rng, cursor: b.estado.rng.cursor + 1 } });
    for (let q = 0; q < 200; q += 1) rede.quadro();
    const desync = rede.saidasDaMesa.find((m) => m.t === 'desync');
    expect(desync).toEqual({ t: 'desync', tick: 1000 + CADA });
    const depois = rede.saidasDaMesa.slice(rede.saidasDaMesa.findIndex((m) => m.t === 'desync') + 1);
    expect(depois).toEqual([]);
    // as sessoes param, e sabem em que tick
    for (const lado of LADOS) {
      const s = rede.sessoes[lado] as SessaoEmRede;
      expect(s.desync).toBe(1000 + CADA);
    }
    const parouEm = (rede.sessoes[LADO_A] as SessaoEmRede).estado.tick;
    for (let q = 0; q < 20; q += 1) rede.quadro();
    expect((rede.sessoes[LADO_A] as SessaoEmRede).estado.tick).toBe(parouEm);
  }, TETO);

  it('sem alteracao, o mesmo trecho nao da desync (a sonda tambem concorda onde deve)', () => {
    const base = doisHumanos();
    const rede = montarRede(base, { [LADO_A]: new Map(), [LADO_B]: new Map() }, null);
    for (let q = 0; q < 1400; q += 1) rede.quadro();
    expect(rede.saidasDaMesa.some((m) => m.t === 'desync')).toBe(false);
  }, TETO);
});
