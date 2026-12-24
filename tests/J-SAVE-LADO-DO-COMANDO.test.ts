/**
 * J-SAVE-LADO-DO-COMANDO (docs/specs/multiplayer/M1-lado-do-comando.md). Aceites:
 *  1 posse por tabela, para os 23 tipos, nos dois sentidos (lado 0 contra 2 e 2 contra 0);
 *  2 dois humanos jogando 2 000 ticks; 3 nevoa por lado; 4 vitoria por lado; 5 a guarda do import acusa;
 *  6 o solo nao mudou (a fixture do M0, sem os campos novos); 7 o save v4 carrega na v5.
 * O aceite 6 de tela (roteiros) esta no PROGRESS.
 */
import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import type { Gravacao } from '../src/gravacao';
import { canPlaceRoad, chaveDeTile } from '../src/sim/estradas';
import { canPlowField } from '../src/sim/campos';
import { canPlace } from '../src/sim/placement';
import type { Command, ComandoComLado } from '../src/sim/commands';
import { classeDaUnidade } from '../src/sim/condicao';
import { gameData } from '../src/sim/data';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { ehDescoberto } from '../src/sim/nevoa';
import { resultadoDaPartida } from '../src/sim/partida';
import { carregar, salvar, VERSAO_DO_SAVE } from '../src/sim/save';
import { centroDaVila } from '../src/sim/selectors';
import { createInitialState, ID_DA_ESCOLA, ID_DO_ARMAZEM, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameEvent, GameState, GrupoMilitar } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { doisHumanos, LADO_A, LADO_B, militaresDe, prediosDe, unidadesDe } from './helpers/dois-humanos';

// ---------- helpers ----------

const rejeicoesDePosse = (eventos: readonly GameEvent[]): GameEvent[] =>
  eventos.filter((e) => e.type === 'command-rejected' && e.motivo === 'nao-e-seu');

/** O primeiro lugar livre para `tipo` em volta da vila de `lado`. */
function lugarLivre(s: GameState, tipo: string, lado: number): { gx: number; gy: number } {
  const c = centroDaVila(s, gameData, lado);
  const cx = Math.round(c.gx);
  const cy = Math.round(c.gy);
  for (let raio = 3; raio < 30; raio += 1) {
    for (let dy = -raio; dy <= raio; dy += 1) {
      for (let dx = -raio; dx <= raio; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
        if (canPlace(s, tipo, cx + dx, cy + dy).ok) return { gx: cx + dx, gy: cy + dy };
      }
    }
  }
  throw new Error(`sem lugar para ${tipo} perto do lado ${lado}`);
}

/** Tres tiles em fila onde a rua (ou o rocado) e aceita, perto da vila de `lado`. */
function trechoLivre(s: GameState, lado: number, aceita: (tiles: Array<{ gx: number; gy: number }>) => boolean, de = 0): Array<{ gx: number; gy: number }> {
  const c = centroDaVila(s, gameData, lado);
  const cx = Math.round(c.gx);
  const cy = Math.round(c.gy);
  let achados = 0;
  for (let dy = 4; dy < 30; dy += 1) {
    for (let dx = -10; dx < 10; dx += 1) {
      const tiles = [0, 1, 2].map((i) => ({ gx: cx + dx + i, gy: cy + dy }));
      if (aceita(tiles)) {
        if (achados === de) return tiles;
        achados += 1;
      }
    }
  }
  throw new Error(`sem trecho livre perto do lado ${lado}`);
}
const trechoDeRua = (s: GameState, lado: number, de = 0) => trechoLivre(s, lado, (t) => {
  const r = canPlaceRoad(s, t, gameData);
  return r.ok && r.novos.length === t.length;
}, de);
const trechoDeRocado = (s: GameState, lado: number, de = 0) => trechoLivre(s, lado, (t) => {
  const r = canPlowField(s, 'corn', t, gameData);
  return r.ok && r.novos.length === t.length;
}, de);

const predioDe = (s: GameState, lado: number, tipo: string): string => {
  const id = prediosDe(s, lado).find((x) => s.predios.porId[x]?.tipo === tipo);
  if (id === undefined) throw new Error(`o lado ${lado} nao tem ${tipo}`);
  return id;
};

/** O comando de `lado`, com o carimbo. */
const como = (lado: number, c: Command): ComandoComLado => ({ ...c, lado });

/** O estado depois de UM tick com os comandos. */
const passo = (s: GameState, ...cs: ComandoComLado[]): GameState => step(s, cs, gameData);

/** O resto do mundo anda igual com e sem o comando: o hash do passo com o comando recusado = o do passo vazio. */
const igualAoPassoVazio = (s: GameState, depois: GameState): boolean => hashDoEstado(depois) === hashDoEstado(passo(s));

interface Caso {
  /** Prepara o estado (planta as ruas, enfileira o treino...) para `eu` e `outro`. */
  readonly preparar?: (s: GameState, eu: number, outro: number) => GameState;
  /** O comando de `eu` sobre o que e dele. */
  readonly proprio: (s: GameState, eu: number, outro: number) => Command;
  /** O comando de `eu` sobre o que e de `outro`. Ausente: o tipo nao mexe no que e alheio (nasce com o lado do autor). */
  readonly alheio?: (s: GameState, eu: number, outro: number) => Command;
  /** O comando proprio muda o mundo alem do passo vazio (afirmado; os demais so provam que a posse nao os barrou). */
  readonly muda: boolean;
}

const unidadesDoTipo = (s: GameState, lado: number, tipo: string): string[] =>
  unidadesDe(s, lado).filter((id) => s.unidades.porId[id]?.tipo === tipo);

/** Leva `quantas` militias de `lado` para perto do armazem de `alvoLado`, para a ordem de ataque passar pela nevoa. */
function tropaPerto(s: GameState, lado: number, alvoLado: number, quantas = 3): GameState {
  const alvo = s.predios.porId[predioDe(s, alvoLado, ID_DO_ARMAZEM)]!;
  const ids = unidadesDoTipo(s, lado, 'militia').slice(0, quantas);
  const porId = { ...s.unidades.porId };
  ids.forEach((id, i) => {
    porId[id] = { ...porId[id]!, gx: alvo.gx - 3 + i, gy: alvo.gy + 4 };
  });
  return { ...s, unidades: { ...s.unidades, porId } };
}

/** K-COMBATE-PARAR-DIVIDIR-JUNTAR — os bandos do lado, com mais de um homem primeiro (o `passo` que os forma vem no `preparar`). */
const bandosDe = (s: GameState, lado: number): GrupoMilitar[] =>
  (s.grupos?.lista ?? []).filter((g) => g.lado === lado).sort((a, b) => b.membros.length - a.membros.length);
/** Os dois lados com um bando dividido em dois da mesma classe: o que `LinkGroups` junta de novo. */
const divididos = (s: GameState, eu: number, outro: number): GameState => {
  const formados = passo(s);
  return passo(formados, ...[eu, outro].map((lado) => como(lado, { type: 'SplitGroup', grupo: bandosDe(formados, lado)[0]!.id })));
};
const parDe = (s: GameState, lado: number): readonly [string, string] => {
  const bandos = bandosDe(s, lado);
  for (const a of bandos) {
    const b = bandos.find((x) => x.id !== a.id && x.classe === a.classe);
    if (b !== undefined) return [a.id, b.id];
  }
  throw new Error(`o lado ${lado} nao tem dois bandos da mesma classe`);
};

const CASOS: Record<Command['type'], Caso> = {
  PlaceBlueprint: {
    proprio: (s, eu) => ({ type: 'PlaceBlueprint', buildingId: 'woodcutters', ...lugarLivre(s, 'woodcutters', eu) }),
    muda: true,
  },
  PlaceRoad: {
    proprio: (s, eu) => ({ type: 'PlaceRoad', tiles: trechoDeRua(s, eu) }),
    muda: true,
  },
  PlowField: {
    proprio: (s, eu) => ({ type: 'PlowField', recurso: 'corn', tiles: trechoDeRocado(s, eu) }),
    muda: true,
  },
  UnplanField: {
    preparar: (s, eu, outro) => passo(s,
      como(eu, { type: 'PlowField', recurso: 'corn', tiles: trechoDeRocado(s, eu) }),
      como(outro, { type: 'PlowField', recurso: 'corn', tiles: trechoDeRocado(s, outro) })),
    proprio: (s, eu) => ({ type: 'UnplanField', tiles: Object.keys(s.camposPlanejados).filter((k) => (s.donoDoTile?.[k] ?? LADO_DO_JOGADOR) === eu).map(deChave) }),
    alheio: (s, eu) => ({ type: 'UnplanField', tiles: Object.keys(s.camposPlanejados).filter((k) => (s.donoDoTile?.[k] ?? LADO_DO_JOGADOR) !== eu).map(deChave) }),
    muda: true,
  },
  DemolishRoad: {
    preparar: (s, eu, outro) => passo(s,
      como(eu, { type: 'PlaceRoad', tiles: trechoDeRua(s, eu) }),
      como(outro, { type: 'PlaceRoad', tiles: trechoDeRua(s, outro) })),
    proprio: (s, eu) => ({ type: 'DemolishRoad', tiles: Object.keys(s.estradasPlanejadas).filter((k) => (s.donoDoTile?.[k] ?? LADO_DO_JOGADOR) === eu).map(deChave) }),
    alheio: (s, eu) => ({ type: 'DemolishRoad', tiles: Object.keys(s.estradasPlanejadas).filter((k) => (s.donoDoTile?.[k] ?? LADO_DO_JOGADOR) !== eu).map(deChave) }),
    muda: true,
  },
  DemolishBuilding: {
    proprio: (s, eu) => ({ type: 'DemolishBuilding', predio: predioDe(s, eu, ID_DA_ESCOLA) }),
    alheio: (s, _eu, outro) => ({ type: 'DemolishBuilding', predio: predioDe(s, outro, ID_DA_ESCOLA) }),
    muda: true,
  },
  EnqueueTraining: {
    proprio: (s, eu) => ({ type: 'EnqueueTraining', predio: predioDe(s, eu, ID_DA_ESCOLA), unidade: 'laborer' }),
    alheio: (s, _eu, outro) => ({ type: 'EnqueueTraining', predio: predioDe(s, outro, ID_DA_ESCOLA), unidade: 'laborer' }),
    muda: true,
  },
  CancelTraining: {
    preparar: (s, eu, outro) => passo(s,
      como(eu, { type: 'EnqueueTraining', predio: predioDe(s, eu, ID_DA_ESCOLA), unidade: 'laborer' }),
      como(outro, { type: 'EnqueueTraining', predio: predioDe(s, outro, ID_DA_ESCOLA), unidade: 'laborer' })),
    proprio: (s, eu) => {
      const escola = predioDe(s, eu, ID_DA_ESCOLA);
      return { type: 'CancelTraining', predio: escola, item: s.treino[escola]![0]!.id };
    },
    alheio: (s, _eu, outro) => {
      const escola = predioDe(s, outro, ID_DA_ESCOLA);
      return { type: 'CancelTraining', predio: escola, item: s.treino[escola]![0]!.id };
    },
    muda: true,
  },
  SetBuildingPaused: {
    proprio: (s, eu) => ({ type: 'SetBuildingPaused', predio: predioDe(s, eu, ID_DO_ARMAZEM), pausado: true }),
    alheio: (s, _eu, outro) => ({ type: 'SetBuildingPaused', predio: predioDe(s, outro, ID_DO_ARMAZEM), pausado: true }),
    muda: true,
  },
  SetBuildingMode: {
    proprio: (s, eu) => ({ type: 'SetBuildingMode', predio: predioDe(s, eu, ID_DO_ARMAZEM), modo: 'cortar' }),
    alheio: (s, _eu, outro) => ({ type: 'SetBuildingMode', predio: predioDe(s, outro, ID_DO_ARMAZEM), modo: 'cortar' }),
    muda: false,
  },
  SetProductionQuota: {
    proprio: (s, eu) => ({ type: 'SetProductionQuota', predio: predioDe(s, eu, ID_DO_ARMAZEM), cota: {} }),
    alheio: (s, _eu, outro) => ({ type: 'SetProductionQuota', predio: predioDe(s, outro, ID_DO_ARMAZEM), cota: {} }),
    muda: false,
  },
  SetBuildingRepair: {
    proprio: (s, eu) => ({ type: 'SetBuildingRepair', predio: predioDe(s, eu, ID_DO_ARMAZEM), ligado: true }),
    alheio: (s, _eu, outro) => ({ type: 'SetBuildingRepair', predio: predioDe(s, outro, ID_DO_ARMAZEM), ligado: true }),
    muda: true,
  },
  SetStorehouseAccept: {
    proprio: (s, eu) => ({ type: 'SetStorehouseAccept', predio: predioDe(s, eu, ID_DO_ARMAZEM), mercadoria: 'stone', aceita: false }),
    alheio: (s, _eu, outro) => ({ type: 'SetStorehouseAccept', predio: predioDe(s, outro, ID_DO_ARMAZEM), mercadoria: 'stone', aceita: false }),
    muda: true,
  },
  SetTrade: {
    proprio: (s, eu) => ({ type: 'SetTrade', predio: predioDe(s, eu, ID_DO_ARMAZEM), da: 'stone', para: 'timber', quantidade: 1 }),
    alheio: (s, _eu, outro) => ({ type: 'SetTrade', predio: predioDe(s, outro, ID_DO_ARMAZEM), da: 'stone', para: 'timber', quantidade: 1 }),
    muda: false,
  },
  TrainSoldier: {
    proprio: (s, eu) => ({ type: 'TrainSoldier', predio: predioDe(s, eu, ID_DO_ARMAZEM), tipo: 'militia' }),
    alheio: (s, _eu, outro) => ({ type: 'TrainSoldier', predio: predioDe(s, outro, ID_DO_ARMAZEM), tipo: 'militia' }),
    muda: false,
  },
  HireMercenary: {
    proprio: (s, eu) => ({ type: 'HireMercenary', predio: predioDe(s, eu, ID_DO_ARMAZEM), tipo: 'knight' }),
    alheio: (s, _eu, outro) => ({ type: 'HireMercenary', predio: predioDe(s, outro, ID_DO_ARMAZEM), tipo: 'knight' }),
    muda: false,
  },
  ConvertUnit: {
    proprio: (s, eu, outro) => ({ type: 'ConvertUnit', padre: militaresDe(s, eu)[0]!, alvo: militaresDe(s, outro)[0]! }),
    alheio: (s, eu, outro) => ({ type: 'ConvertUnit', padre: militaresDe(s, outro)[0]!, alvo: militaresDe(s, eu)[0]! }),
    muda: false,
  },
  MoveUnits: {
    proprio: (s, eu) => ({ type: 'MoveUnits', unidades: militaresDe(s, eu).slice(0, 4), destino: alvoDeMarcha(s, eu) }),
    alheio: (s, eu, outro) => ({ type: 'MoveUnits', unidades: militaresDe(s, outro).slice(0, 4), destino: alvoDeMarcha(s, eu) }),
    muda: true,
  },
  StormAttack: {
    proprio: (s, eu) => ({ type: 'StormAttack', unidades: unidadesDoTipo(s, eu, 'militia').slice(0, 4) }),
    alheio: (s, _eu, outro) => ({ type: 'StormAttack', unidades: unidadesDoTipo(s, outro, 'militia').slice(0, 4) }),
    muda: true,
  },
  FeedUnits: {
    proprio: (s, eu) => ({ type: 'FeedUnits', unidades: militaresDe(s, eu).slice(0, 4) }),
    alheio: (s, _eu, outro) => ({ type: 'FeedUnits', unidades: militaresDe(s, outro).slice(0, 4) }),
    muda: false,
  },
  AttackUnit: {
    preparar: (s, eu, outro) => tropaPerto(s, eu, outro),
    proprio: (s, eu, outro) => ({ type: 'AttackUnit', unidades: unidadesDoTipo(s, eu, 'militia').slice(0, 3), alvo: unidadesDe(s, outro)[0]! }),
    alheio: (s, eu, outro) => ({ type: 'AttackUnit', unidades: unidadesDoTipo(s, outro, 'militia').slice(0, 3), alvo: unidadesDe(s, eu)[0]! }),
    muda: false,
  },
  AttackBuilding: {
    preparar: (s, eu, outro) => tropaPerto(s, eu, outro),
    proprio: (s, eu, outro) => ({ type: 'AttackBuilding', unidades: unidadesDoTipo(s, eu, 'militia').slice(0, 3), predio: predioDe(s, outro, ID_DO_ARMAZEM) }),
    alheio: (s, eu, outro) => ({ type: 'AttackBuilding', unidades: unidadesDoTipo(s, outro, 'militia').slice(0, 3), predio: predioDe(s, eu, ID_DO_ARMAZEM) }),
    muda: true,
  },
  SetWareDistribution: {
    proprio: (_s, _eu) => ({ type: 'SetWareDistribution', mercadoria: 'corn', tipo: 'mill', quantidade: 2 }),
    muda: true,
  },
  HaltGroup: {
    preparar: (s) => passo(s),
    proprio: (s, eu) => ({ type: 'HaltGroup', grupo: bandosDe(s, eu)[0]!.id }),
    alheio: (s, _eu, outro) => ({ type: 'HaltGroup', grupo: bandosDe(s, outro)[0]!.id }),
    muda: true,
  },
  SplitGroup: {
    preparar: (s) => passo(s),
    proprio: (s, eu) => ({ type: 'SplitGroup', grupo: bandosDe(s, eu)[0]!.id }),
    alheio: (s, _eu, outro) => ({ type: 'SplitGroup', grupo: bandosDe(s, outro)[0]!.id }),
    muda: true,
  },
  LinkGroups: {
    preparar: divididos,
    proprio: (s, eu) => ({ type: 'LinkGroups', de: parDe(s, eu)[0], para: parDe(s, eu)[1] }),
    alheio: (s, eu, outro) => ({ type: 'LinkGroups', de: bandosDe(s, eu)[0]!.id, para: bandosDe(s, outro)[0]!.id }),
    muda: true,
  },
  // J-ENTREGA-SERVIDOR-DE-SALA: sem alvo, nada a conferir na posse; vale para o lado do turno
  Surrender: {
    proprio: () => ({ type: 'Surrender' }),
    muda: true,
  },
};

function deChave(chave: string): { gx: number; gy: number } {
  const [gx, gy] = chave.split(',').map(Number);
  return { gx: gx!, gy: gy! };
}
function alvoDeMarcha(s: GameState, eu: number): { gx: number; gy: number } {
  const c = centroDaVila(s, gameData, eu);
  return { gx: Math.round(c.gx) + 3, gy: Math.round(c.gy) + 6 };
}

// ---------- aceite 1 ----------

describe('J-SAVE-LADO-DO-COMANDO — aceite 1: posse por tabela', () => {
  const base = doisHumanos();

  it('a tabela cobre os 27 tipos do Command', () => {
    expect(Object.keys(CASOS)).toHaveLength(27);
  });

  for (const [eu, outro] of [[LADO_A, LADO_B], [LADO_B, LADO_A]] as const) {
    describe(`o lado ${eu} contra o lado ${outro}`, () => {
      for (const [tipo, caso] of Object.entries(CASOS)) {
        it(tipo, () => {
          const s = caso.preparar === undefined ? base : caso.preparar(base, eu, outro);
          // o comando proprio nao e barrado pela posse e (quando afirmado) muda o mundo
          const proprio = como(eu, caso.proprio(s, eu, outro));
          const depoisProprio = passo(s, proprio);
          expect(rejeicoesDePosse(depoisProprio.events), 'posse barrou o proprio').toEqual([]);
          if (caso.muda) expect(hashDoEstado(depoisProprio)).not.toBe(hashDoEstado(passo(s)));
          // o comando alheio e recusado com 'nao-e-seu' e o resto do mundo anda como se ele nao existisse
          if (caso.alheio !== undefined) {
            const alheio = como(eu, caso.alheio(s, eu, outro));
            const depoisAlheio = passo(s, alheio);
            expect(rejeicoesDePosse(depoisAlheio.events)).toEqual([
              { type: 'command-rejected', command: 'nao-e-seu', comando: tipo, lado: eu, motivo: 'nao-e-seu' },
            ]);
            expect(igualAoPassoVazio(s, depoisAlheio)).toBe(true);
          }
        });
      }
    });
  }

  it('PlaceBlueprint, PlaceRoad, PlowField e SetWareDistribution nascem com o lado do autor', () => {
    for (const eu of [LADO_A, LADO_B]) {
      const outro = eu === LADO_A ? LADO_B : LADO_A;
      const comPredio = passo(base, como(eu, CASOS.PlaceBlueprint.proprio(base, eu, outro)));
      const novo = comPredio.predios.ordem.filter((id) => !base.predios.ordem.includes(id));
      expect(novo.map((id) => comPredio.predios.porId[id]!.lado)).toEqual([eu]);
      const rua = passo(base, como(eu, CASOS.PlaceRoad.proprio(base, eu, outro)));
      const chaves = Object.keys(rua.estradasPlanejadas);
      expect(chaves.length).toBeGreaterThan(0);
      for (const k of chaves) expect(rua.donoDoTile?.[k] ?? LADO_DO_JOGADOR).toBe(eu);
      const roca = passo(base, como(eu, CASOS.PlowField.proprio(base, eu, outro)));
      for (const k of Object.keys(roca.camposPlanejados)) expect(roca.donoDoTile?.[k] ?? LADO_DO_JOGADOR).toBe(eu);
      const dist = passo(base, como(eu, CASOS.SetWareDistribution.proprio(base, eu, outro)));
      expect(Object.keys(dist.distribuicao ?? {})).toEqual([String(eu)]);
    }
  });

  it('uma lista com parte alheia segue sem a parte alheia; so a que ficaria vazia e recusada', () => {
    const minhas = militaresDe(base, LADO_A).slice(0, 3);
    const deles = militaresDe(base, LADO_B).slice(0, 2);
    const destino = alvoDeMarcha(base, LADO_A);
    const mista = passo(base, como(LADO_A, { type: 'MoveUnits', unidades: [...minhas, ...deles], destino }));
    const soMinhas = passo(base, como(LADO_A, { type: 'MoveUnits', unidades: minhas, destino }));
    expect(rejeicoesDePosse(mista.events)).toEqual([]);
    expect(hashDoEstado(mista)).toBe(hashDoEstado(soMinhas));
  });

  it('sem `lado`, o comando e do lado do jogador (o padrao do solo)', () => {
    const livre = createInitialState(1);
    const sem = step(livre, [{ type: 'PlaceBlueprint', buildingId: 'woodcutters', ...lugarLivre(livre, 'woodcutters', LADO_DO_JOGADOR) }], gameData);
    expect(sem.predios.ordem.filter((id) => !livre.predios.ordem.includes(id)).map((id) => sem.predios.porId[id]!.lado)).toEqual([LADO_DO_JOGADOR]);
  });
});

// ---------- aceite 2 ----------

describe('J-SAVE-LADO-DO-COMANDO — aceite 2: dois humanos jogando', () => {
  const TICKS = 2000;
  const base = doisHumanos();

  /** O roteiro de `eu`: constroi, treina e marcha. */
  function roteiro(eu: number, outro: number): Map<number, Command[]> {
    const r = new Map<number, Command[]>();
    r.set(5, [{ type: 'PlaceBlueprint', buildingId: 'woodcutters', ...lugarLivre(base, 'woodcutters', eu) }]);
    r.set(8, [{ type: 'PlaceRoad', tiles: trechoDeRua(base, eu) }]);
    r.set(20, [{ type: 'EnqueueTraining', predio: predioDe(base, eu, ID_DA_ESCOLA), unidade: 'laborer' }]);
    r.set(300, [{ type: 'MoveUnits', unidades: militaresDe(base, eu).slice(0, 6), destino: alvoDeMarcha(base, eu) }]);
    void outro;
    return r;
  }
  const rA = roteiro(LADO_A, LADO_B);
  const rB = roteiro(LADO_B, LADO_A);

  /** Cada um por seus comandos; `hostil` acrescenta tentativas de B sobre o que e de A (e de A sobre B). */
  function jogar(hostil: boolean): GameState {
    let s = base;
    for (let t = 1; t <= TICKS; t += 1) {
      const cs: ComandoComLado[] = [
        ...(rA.get(t) ?? []).map((c) => como(LADO_A, c)),
        ...(rB.get(t) ?? []).map((c) => como(LADO_B, c)),
      ];
      if (hostil && t % 50 === 0) {
        cs.push(
          como(LADO_B, { type: 'MoveUnits', unidades: militaresDe(base, LADO_A).slice(0, 5), destino: alvoDeMarcha(base, LADO_B) }),
          como(LADO_B, { type: 'DemolishBuilding', predio: predioDe(base, LADO_A, ID_DA_ESCOLA) }),
          como(LADO_A, { type: 'StormAttack', unidades: unidadesDoTipo(base, LADO_B, 'militia').slice(0, 5) }),
          como(LADO_A, { type: 'SetBuildingPaused', predio: predioDe(base, LADO_B, ID_DO_ARMAZEM), pausado: true }),
        );
      }
      s = step(s, cs, gameData);
    }
    return s;
  }

  const limpo = jogar(false);
  const hostil = jogar(true);

  it('constroem, treinam e marcham: cada lado ganha o que pediu', () => {
    for (const eu of [LADO_A, LADO_B]) {
      const novos = limpo.predios.ordem.filter((id) => !base.predios.ordem.includes(id));
      expect(novos.some((id) => limpo.predios.porId[id]!.lado === eu), `lado ${eu} construiu`).toBe(true);
      const marchou = militaresDe(base, eu).slice(0, 6).some((id) => {
        const antes = base.unidades.porId[id]!;
        const agora = limpo.unidades.porId[id];
        return agora !== undefined && (agora.gx !== antes.gx || agora.gy !== antes.gy);
      });
      expect(marchou, `lado ${eu} marchou`).toBe(true);
    }
  });

  it('nenhum predio ou unidade muda de lado', () => {
    for (const s of [limpo, hostil]) {
      for (const id of base.predios.ordem) {
        const depois = s.predios.porId[id];
        if (depois !== undefined) expect(depois.lado).toBe(base.predios.porId[id]!.lado);
      }
      for (const id of base.unidades.ordem) {
        const depois = s.unidades.porId[id];
        if (depois !== undefined) expect(depois.lado).toBe(base.unidades.porId[id]!.lado);
      }
    }
  });

  it('o que um lado tenta sobre o outro nao muda a partida (nem um bit)', () => {
    expect(hashDoEstado(hostil)).toBe(hashDoEstado(limpo));
  });
});

// ---------- aceite 3 ----------

describe('J-SAVE-LADO-DO-COMANDO — aceite 3: nevoa por lado', () => {
  it('o que so o lado 2 viu esta em descoberto[2] e nao em descoberto[0]', () => {
    const s = doisHumanos();
    const b = s.predios.porId[predioDe(s, LADO_B, ID_DO_ARMAZEM)]!;
    const a = s.predios.porId[predioDe(s, LADO_A, ID_DO_ARMAZEM)]!;
    expect(ehDescoberto(s, LADO_B, b.gx, b.gy)).toBe(true);
    expect(ehDescoberto(s, LADO_A, b.gx, b.gy)).toBe(false);
    expect(ehDescoberto(s, LADO_A, a.gx, a.gy)).toBe(true);
    expect(ehDescoberto(s, LADO_B, a.gx, a.gy)).toBe(false);
    // continua assim depois de andar: a visao de cada um nao vaza para o outro
    let atual = s;
    for (let t = 0; t < 100; t += 1) atual = step(atual, [], gameData);
    expect(ehDescoberto(atual, LADO_A, b.gx, b.gy)).toBe(false);
    expect(ehDescoberto(atual, LADO_B, a.gx, a.gy)).toBe(false);
  });

  it('a tropa de um lado que anda descobre so para ele', () => {
    let s = doisHumanos();
    const tropa = militaresDe(s, LADO_B).slice(0, 6);
    // contado de onde ela esta: um tile absoluto, no mundo deslocado, atravessa a tropa do lado A, que agora acode inteira
    const de = s.unidades.porId[tropa[0]!]!;
    const alvo = { gx: de.gx - 17, gy: de.gy - 17 };
    s = step(s, [como(LADO_B, { type: 'MoveUnits', unidades: tropa, destino: alvo })], gameData);
    for (let t = 0; t < 500; t += 1) s = step(s, [], gameData);
    const lider = s.unidades.porId[tropa[0]!]!;
    expect(Math.abs(lider.gx - de.gx)).toBeGreaterThan(5);
    expect(ehDescoberto(s, LADO_B, lider.gx, lider.gy)).toBe(true);
    expect(ehDescoberto(s, LADO_A, lider.gx, lider.gy)).toBe(false);
  }, 60_000);
});

// ---------- aceite 4 ----------

describe('J-SAVE-LADO-DO-COMANDO — aceite 4: vitoria por lado', () => {
  /** O lado 2 sem predio que segura e sem militar: caiu. */
  function ladoBCaido(s: GameState): GameState {
    const fora = new Set([...prediosDe(s, LADO_B), ...unidadesDe(s, LADO_B).filter((id) => ['militia', 'bowman'].includes(s.unidades.porId[id]!.tipo))]);
    return {
      ...s,
      predios: { porId: Object.fromEntries(Object.entries(s.predios.porId).filter(([id]) => !fora.has(id))), ordem: s.predios.ordem.filter((id) => !fora.has(id)) },
      unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => !fora.has(id))), ordem: s.unidades.ordem.filter((id) => !fora.has(id)) },
    };
  }

  it('em curso com os dois de pe', () => {
    const s = doisHumanos();
    expect(resultadoDaPartida(s, LADO_A)).toBe('em-curso');
    expect(resultadoDaPartida(s, LADO_B)).toBe('em-curso');
  });

  it('com o lado 2 caido, o 0 venceu e o 2 perdeu', () => {
    const e = ladoBCaido(doisHumanos());
    expect(resultadoDaPartida(e, LADO_A)).toBe('venceu');
    expect(resultadoDaPartida(e, LADO_B)).toBe('perdeu');
  });

  it('o step grava o fim da partida uma vez, com o evento', () => {
    const e = step(ladoBCaido(doisHumanos()), [], gameData);
    expect(e.partida).toEqual({ fim: 'vitoria', tick: e.tick });
    expect(e.events.filter((x) => x.type === 'match-ended')).toHaveLength(1);
  });

  it('o jogo livre (um lado so) nunca acaba', () => {
    const livre = createInitialState(1);
    expect(resultadoDaPartida(livre, LADO_DO_JOGADOR)).toBe('em-curso');
    expect(step(livre, [], gameData).partida).toBeUndefined();
  });
});

// ---------- aceite 5 ----------

// timeout so contra travar (CLAUDE.md §8): roda o ESLint de verdade e estourava 5 s sob a suite inteira
describe('J-SAVE-LADO-DO-COMANDO — aceite 5: a guarda do import acusa', { timeout: 20_000 }, () => {
  const eslint = new ESLint();
  const acusa = async (codigo: string, arquivo: string): Promise<string[]> => {
    const [r] = await eslint.lintText(codigo, { filePath: arquivo });
    return (r?.messages ?? []).filter((m) => m.ruleId === 'no-restricted-imports').map((m) => m.message);
  };

  it("importar LADO_DO_JOGADOR em src/sim/ reprova, de './state' e de '../state'", async () => {
    expect((await acusa("import { LADO_DO_JOGADOR } from './state';\nexport const x = LADO_DO_JOGADOR;\n", 'src/sim/zz-guarda.ts')).length).toBeGreaterThan(0);
    expect((await acusa("import { LADO_DO_JOGADOR } from '../state';\nexport const x = LADO_DO_JOGADOR;\n", 'src/sim/systems/zz-guarda.ts')).length).toBeGreaterThan(0);
    expect((await acusa("import { ID_DO_ARMAZEM, LADO_DO_JOGADOR } from '../state';\nexport const x = [ID_DO_ARMAZEM, LADO_DO_JOGADOR];\n", 'src/sim/units/zz-guarda.ts')).length).toBeGreaterThan(0);
  });

  it('o resto do mesmo modulo passa, e os arquivos da lista exata podem importar', async () => {
    expect(await acusa("import { ID_DO_ARMAZEM } from './state';\nexport const x = ID_DO_ARMAZEM;\n", 'src/sim/zz-guarda.ts')).toEqual([]);
    for (const arquivo of ['state', 'selectors', 'tick', 'save', 'cenario', 'fase']) {
      expect(await acusa("import { LADO_DO_JOGADOR } from './state';\nexport const x = LADO_DO_JOGADOR;\n", `src/sim/${arquivo}.ts`), arquivo).toEqual([]);
    }
  });

  it('as outras proibicoes de import da sim seguem valendo nos arquivos da lista', async () => {
    expect((await acusa("import Phaser from 'phaser';\nexport const x = Phaser;\n", 'src/sim/tick.ts')).length).toBeGreaterThan(0);
  });

  it('fora de src/sim/ a regra nao vale', async () => {
    expect(await acusa("import { LADO_DO_JOGADOR } from '../sim/state';\nexport const x = LADO_DO_JOGADOR;\n", 'src/render/zz-guarda.ts')).toEqual([]);
  });
});

// ---------- aceite 6 ----------

/** Os campos que o M1 e o K-COMBATE-GRUPO-PERMANENTE (`grupos`) acrescentaram ao estado: o hash do solo e calculado SEM eles (a
 *  fixture do M0 nao se regrava). */
const CAMPOS_NOVOS = ['ladosHumanos', 'donoDoTile', 'grupos'] as const;
const semOsCamposNovos = (s: GameState): GameState => {
  const copia: Record<string, unknown> = { ...s };
  for (const c of CAMPOS_NOVOS) copia[c] = undefined;
  return copia as unknown as GameState;
};

/** O tick da primeira ordem de marcha da gravacao: dali em diante a tropa anda pelas regras do bloco B2 da Fase K (bandos, fileiras),
 *  e o estado inteiro deixa de ser o do M0. */
const PRIMEIRA_MARCHA = 900;
/** A partida sem a tropa: civis, predios, estoques, estradas, sorteios e eventos. A nevoa sai junto, porque quem a abre e a tropa. */
const soAVila = (s: GameState): GameState => {
  const ordem = s.unidades.ordem.filter((id) => classeDaUnidade(s.unidades.porId[id]?.tipo ?? '', gameData) !== 'militar');
  const porId = Object.fromEntries(ordem.map((id) => [id, s.unidades.porId[id]]));
  return semOsCamposNovos({ ...s, unidades: { ordem, porId }, descoberto: undefined } as unknown as GameState);
};

describe('J-SAVE-LADO-DO-COMANDO — aceite 6: o solo nao mudou', () => {
  it('a gravacao de referencia do M0 reproduz os mesmos hashes, sem os campos novos; depois da marcha, os da vila', () => {
    const gravacao = JSON.parse(readFileSync('tests/fixtures/gravacao-solo-referencia.json', 'utf8')) as Gravacao;
    const esperado = (JSON.parse(readFileSync('tests/fixtures/gravacao-solo-referencia.hashes.json', 'utf8')) as string[]).map((l) => l.split(' ') as [string, string]);
    const porTick = new Map(gravacao.entradas.map((e) => [e.tick, e.comandos]));
    // na suite transladada (outro mapa) a gravacao e de outro mundo: o jogo a recusa pelo hash, e e o certo (como o D-SAVE-VILA-PRONTA)
    if (gravacao.hashDosDados !== gameData.mapa.hash) {
      expect(() => carregar(gravacao.inicial)).toThrow(/mudou desde o save/);
      return;
    }
    let s = carregar(gravacao.inicial);
    expect(s.ladosHumanos).toEqual([LADO_DO_JOGADOR]);
    // gravados com a simulacao de `5f53e92a`, antes das regras de batalha: a vila tem de andar igual ate o fim. Quatro linhas (2500, 2700,
    // 2900 e 3000) foram regravadas em K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA: no 2433 um civil cortava a quina de uma casa (PROGRESS, 2026-12-24)
    const daVila = (JSON.parse(readFileSync('tests/fixtures/gravacao-solo-referencia.hashes-da-vila.json', 'utf8')) as string[]).map((l) => l.split(' ') as [string, string]);
    const obtido: Array<[string, string]> = [];
    const vila: Array<[string, string]> = [];
    while (s.tick < 3000) {
      s = step(s, porTick.get(s.tick + 1) ?? [], gameData);
      if (s.tick % 100 !== 0) continue;
      vila.push([String(s.tick), hashDoEstado(soAVila(s))]);
      if (s.tick < PRIMEIRA_MARCHA) obtido.push([String(s.tick), hashDoEstado(semOsCamposNovos(s))]);
    }
    expect(obtido).toEqual(esperado.filter(([t]) => Number(t) < PRIMEIRA_MARCHA));
    expect(obtido.length).toBe(8);
    expect(vila).toEqual(daVila);
    expect(vila.length).toBe(30);
    // o solo nunca grava dono de tile
    expect(s.donoDoTile).toBeUndefined();
  }, 120_000);
});

// ---------- aceite 7 ----------

describe('J-SAVE-LADO-DO-COMANDO — aceite 7: o save', () => {
  it('um save da versao 4 carrega na de hoje, com ruas e rocados do lado do jogador', () => {
    expect(VERSAO_DO_SAVE).toBe(6);
    // um save v4 de verdade: a fixture do M0 e um save v4 do estado inicial
    const gravacao = JSON.parse(readFileSync('tests/fixtures/gravacao-solo-referencia.json', 'utf8')) as Gravacao;
    expect((JSON.parse(gravacao.inicial) as { versao: number }).versao).toBe(4);
    const com = passoVariosComRuaERocado();
    const v4 = JSON.parse(salvar(com)) as { versao: number; estado: Record<string, unknown> };
    v4.versao = 4;
    delete v4.estado['ladosHumanos'];
    delete v4.estado['donoDoTile'];
    const carregado = carregar(JSON.stringify(v4));
    expect(carregado.ladosHumanos).toEqual([LADO_DO_JOGADOR]);
    expect(Object.keys(carregado.estradasPlanejadas).length).toBeGreaterThan(0);
    expect(Object.keys(carregado.camposPlanejados).length).toBeGreaterThan(0);
    for (const k of [...Object.keys(carregado.estradasPlanejadas), ...Object.keys(carregado.camposPlanejados)]) {
      expect(carregado.donoDoTile?.[k] ?? LADO_DO_JOGADOR).toBe(LADO_DO_JOGADOR);
    }
    // e segue jogavel: um passo sem erro
    expect(() => step(carregado, [], gameData)).not.toThrow();
  });

  it('o save v5 ida e volta guarda os lados humanos e o dono do tile', () => {
    const b = doisHumanos();
    const s = passo(b, como(LADO_B, { type: 'PlaceRoad', tiles: trechoDeRua(b, LADO_B) }));
    const volta = carregar(salvar(s));
    expect(volta.ladosHumanos).toEqual([LADO_A, LADO_B]);
    expect(Object.values(volta.donoDoTile ?? {})).toEqual([LADO_B, LADO_B, LADO_B]);
    expect(hashDoEstado(volta)).toBe(hashDoEstado(s));
  });
});

function passoVariosComRuaERocado(): GameState {
  const livre = createInitialState(1);
  return step(livre, [
    { type: 'PlaceRoad', tiles: trechoDeRua(livre, LADO_DO_JOGADOR) },
    { type: 'PlowField', recurso: 'corn', tiles: trechoDeRocado(livre, LADO_DO_JOGADOR, 12) },
  ], gameData);
}
void chaveDeTile;
