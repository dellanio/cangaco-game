/**
 * K-MOVIMENTO-INDICE-POR-TILE — as buscas por tile leem um indice derivado, e a partida sai identica.
 *
 *  1. cada busca responde, com o indice, o mesmo que a varredura inteira de `unidades.ordem`, em estados semeados com
 *     tiles repetidos, passos comecados, empates de distancia e ids fora da ordem do mapa;
 *  2. o mesmo depois de muitas trocas de unidade, pelos dois caminhos de escrita (no lugar e em mapa novo), e com o
 *     estado de antes da troca ainda perguntavel;
 *  3. a partida com o indice e a mesma partida so com a varredura, passo a passo: uma segunda copia da simulacao roda com o
 *     indice desligado, entao a conta vale para qualquer regra. (Ate o bloco B2 a comparacao era com os hashes gravados antes do
 *     indice, `tests/fixtures/hashes-da-base-b0.json`; foram iguais em `5f53e92a`, e as regras de batalha novas mudaram a partida);
 *  4. o indice nao mora no estado, e e montado poucas vezes por passo (contagem, nao relogio).
 */
import { describe, expect, it, vi } from 'vitest';
import {
  abrirIndice, fecharIndice, maisPertoNoRaio, montagensDoIndice, primeiroComLargada, primeiroDoTipo, primeiroEmVolta,
  primeiroNoTile, primeiroQueOcupa, todosNoEstado, todosQueOcupam, trocarUnidades,
} from '../src/sim/indice-por-tile';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { tileAndavel } from '../src/sim/pathfinding';
import { createRng, nextInt, type RngState } from '../src/sim/rng';
import { createInitialState, type GameState, type Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { abrirTickDeEscrita, comUnidade, fecharTickDeEscrita, novaEtapaDeEscrita } from '../src/sim/units/movimento';
import { A_CADA, criarCenarios, FASE } from '../tools/sertao/cenarios-sim.mjs';

const LADO = 24;
const TIPOS = ['militia', 'bowman', 'serf', 'laborer', 'priest'];
const ESTADOS = ['ocioso', 'marchando', 'lutando', 'atacando', 'indo_entregar'];

/** Sorteios em fila, com o RNG da simulacao. */
function dado(semente: number): (ate: number) => number {
  let rng: RngState = createRng(semente);
  return (ate) => { const r = nextInt(rng, 0, ate - 1); rng = r.rng; return r.value; };
}

function unidadeSorteada(id: string, base: Unidade, d: (ate: number) => number): Unidade {
  const gx = d(LADO);
  const gy = d(LADO);
  const andando = d(3) === 0;
  return {
    ...base, id, gx, gy, tipo: base.tipo, lado: d(3), fsm: ESTADOS[d(ESTADOS.length)] as string,
    fsmData: {
      ...(andando ? { caminho: [{ gx: Math.min(LADO - 1, gx + 1), gy }], progresso: d(3) } : {}),
      ...(d(6) === 0 ? { largada: true } : {}),
    },
  };
}

function estadoSorteado(semente: number, quantas: number): GameState {
  const d = dado(semente);
  const inicial = createInitialState(1);
  const modelo = inicial.unidades.porId[inicial.unidades.ordem[0] as string] as Unidade;
  const porId: Record<string, Unidade> = {};
  const ordem: string[] = [];
  for (let i = 0; i < quantas; i += 1) {
    const id = `x${(i * 7919) % 10007}`;
    porId[id] = unidadeSorteada(id, { ...modelo, tipo: TIPOS[d(TIPOS.length)] as string }, d);
    ordem.push(id);
  }
  return { ...inicial, unidades: { porId, ordem } };
}

const quem = (u: Unidade | null): string | null => (u === null ? null : u.id);
const doLado = (lado: number) => (u: Unidade): boolean => u.lado === lado;
const distancia = (gx: number, gy: number, lado: number) => (u: Unidade): number | null => {
  const d2 = (u.gx - gx) ** 2 + (u.gy - gy) ** 2;
  return u.lado === lado || d2 < 4 || d2 > 49 ? null : Math.sqrt(d2);
};

/** Todas as perguntas do modulo, em todo tile do quadrado, com e sem filtro. */
function perguntar(s: GameState): unknown[] {
  const r: unknown[] = [];
  for (let gy = 0; gy < LADO; gy += 1) {
    for (let gx = 0; gx < LADO; gx += 1) {
      for (const serve of [(): boolean => true, doLado(1)]) {
        r.push(quem(primeiroNoTile(s, gx, gy, serve)), quem(primeiroQueOcupa(s, gx, gy, serve)), quem(primeiroEmVolta(s, gx, gy, serve)));
        r.push(todosQueOcupam(s, gx, gy, serve).map((u) => u.id));
      }
      r.push(quem(maisPertoNoRaio(s, gx, gy, 7, distancia(gx, gy, 0))));
    }
  }
  for (const fsm of ESTADOS) r.push(todosNoEstado(s, fsm, doLado(2)).map((u) => u.id));
  for (const tipo of TIPOS) r.push(quem(primeiroDoTipo(s, tipo, doLado(1))));
  r.push(quem(primeiroComLargada(s, doLado(0))));
  return r;
}

/** As mesmas perguntas, com o indice aberto e com a varredura. */
function conferir(s: GameState, onde: string): void {
  const comIndice = perguntar(s);
  fecharIndice();
  const varrendo = perguntar(s);
  abrirIndice();
  expect(comIndice, onde).toEqual(varrendo);
}

describe('K-MOVIMENTO-INDICE-POR-TILE — a busca pelo indice e a varredura', () => {
  it('respondem igual em estados semeados, do vazio ao cheio de empates', () => {
    for (const [semente, quantas] of [[1, 0], [2, 1], [3, 40], [4, 300], [5, 900]] as const) {
      abrirIndice();
      conferir(estadoSorteado(semente, quantas), `semente ${semente}, ${quantas} unidades`);
      fecharIndice();
    }
  });

  it('respondem igual depois de cada leva de trocas, no lugar e em mapa novo, e o estado de antes continua certo', () => {
    let s = estadoSorteado(11, 220);
    const d = dado(12);
    abrirTickDeEscrita();
    try {
      conferir(s, 'antes das trocas');
      for (let leva = 0; leva < 12; leva += 1) {
        const antes = s;
        // monta o indice antes de trocar: sem isto nao haveria o que acompanhar, e a prova seria vazia
        primeiroNoTile(s, 0, 0, () => true);
        const montagens = montagensDoIndice();
        if (leva % 3 === 2) novaEtapaDeEscrita();
        for (let i = 0; i < 25; i += 1) {
          const id = s.unidades.ordem[d(s.unidades.ordem.length)] as string;
          const nova = unidadeSorteada(id, s.unidades.porId[id] as Unidade, d);
          s = leva % 2 === 0 ? comUnidade(s, nova) : trocarUnidades(s, nova);
        }
        // o indice foi retomado por `comUnidade`: reabrir o joga fora, entao a conferencia pergunta antes
        const comIndice = perguntar(s);
        expect(montagensDoIndice(), `leva ${leva}: acompanhou sem remontar`).toBe(montagens);
        const doAntes = leva % 3 === 2 ? perguntar(antes) : null;
        fecharIndice();
        expect(comIndice, `leva ${leva}`).toEqual(perguntar(s));
        if (doAntes !== null) expect(doAntes, `o estado de antes da leva ${leva}`).toEqual(perguntar(antes));
        abrirIndice();
      }
    } finally { fecharTickDeEscrita(); }
  });

  it('acompanha quem morre e quem nasce: outra `ordem`, outro indice', () => {
    const s = estadoSorteado(21, 120);
    abrirIndice();
    perguntar(s);
    const [morto, ...resto] = s.unidades.ordem as [string, ...string[]];
    const porId = { ...s.unidades.porId };
    delete porId[morto];
    conferir({ ...s, unidades: { porId, ordem: resto } }, 'sem o primeiro da ordem');
    const novo = { ...(s.unidades.porId[morto] as Unidade), id: 'novato', gx: 3, gy: 3 };
    conferir({ ...s, unidades: { porId: { ...porId, novato: novo }, ordem: [...resto, 'novato'] } }, 'com o recem-chegado');
    fecharIndice();
  });
});

describe('K-MOVIMENTO-INDICE-POR-TILE — a partida com o indice e a mesma da varredura', () => {
  const dados = dadosDaFase(FASE);
  // na suite do mundo deslocado o cenario anda com o mapa
  const k = process.env['CANGACO_MUNDO_VERSIONADO'] === undefined ? 0 : (JSON.parse(process.env['CANGACO_MUNDO_VERSIONADO']) as { k: number }).k;
  const cenarios = criarCenarios({ criarFase, tileAndavel, dados, k });

  /** Outra copia da simulacao, em que o indice nunca abre: toda busca varre `unidades.ordem`, como antes dele. */
  const simulacaoQueVarre = async (): Promise<{ passo: typeof step; montagens: () => number }> => {
    vi.resetModules();
    vi.doMock('../src/sim/indice-por-tile', async (original) => ({ ...await original<Record<string, unknown>>(), abrirIndice: () => undefined }));
    try {
      return { passo: (await import('../src/sim/tick')).step, montagens: (await import('../src/sim/indice-por-tile')).montagensDoIndice };
    } finally { vi.doUnmock('../src/sim/indice-por-tile'); vi.resetModules(); }
  };

  it.each(['mista-120', 'batalha-60x60', 'empates'])('%s: os mesmos hashes, passo a passo', async (nome) => {
    const montar = cenarios[nome];
    if (montar === undefined) throw new Error(`cenario ${nome} nao existe`);
    const varrendo = await simulacaoQueVarre();
    const { estado, comandos } = montar();
    let s = estado;
    let v = estado;
    let maisMontagens = 0;
    for (let i = 1; i <= 3 * A_CADA; i += 1) {
      const antes = s.unidades.ordem.length;
      s = step(s, comandos(i), dados);
      // cada morte refaz a `ordem`, e com ela o indice; fora isso, a conta por passo e fixa
      maisMontagens = Math.max(maisMontagens, montagensDoIndice() - Math.abs(antes - s.unidades.ordem.length));
      v = varrendo.passo(v, comandos(i), dados);
      if (i % 25 === 0) expect(hashDoEstado(s), `passo ${i}`).toBe(hashDoEstado(v));
    }
    expect(s.tick).toBe(estado.tick + 3 * A_CADA);
    expect(varrendo.montagens(), 'a copia varreu mesmo').toBe(0);
    expect(maisMontagens).toBeLessThanOrEqual(8);
    expect(maisMontagens).toBeGreaterThan(0);
  }, 60_000);

  it('o indice nao entra no estado: as chaves continuam as mesmas, e o estado volta do JSON com o mesmo hash', () => {
    const cenario = (cenarios['empates'] as () => { estado: GameState })();
    const s = step(cenario.estado, [], dados);
    expect(Object.keys(s.unidades).sort()).toEqual(['ordem', 'porId']);
    expect(hashDoEstado(JSON.parse(JSON.stringify(s)) as GameState)).toBe(hashDoEstado(s));
  });
});
