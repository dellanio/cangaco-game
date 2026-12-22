/**
 * K-COMBATE-FECHO-DA-BATALHA, aceite 2 — duas partidas em rede, com o servidor de verdade, o juiz dele e dois clientes `ws`: as ordens dos
 * oito itens da batalha passam pela sala, e o estado e o mesmo nas duas pontas nos mesmos passos.
 *
 * A sala so abre com seis mil passos de paz e a tropa inicial. Para a batalha caber no teste, `criarPartidaEmRede` devolve a mesma
 * partida com a paz curta e tropa a mais; a troca vale igual para o juiz do servidor e para os dois clientes.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Command } from '../src/sim/commands';
import type { GameData } from '../src/sim/data/types';
import type { GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { distanciaEmTiles } from '../src/sim/combate';
import { classeDaUnidade } from '../src/sim/condicao';
import { alcancavelAPe } from '../src/sim/alcance';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { tileAndavel } from '../src/sim/pathfinding';
import { criarAmbiente, type SessaoDeTeste } from './helpers/ambiente-de-sala';
import { LESTE, OESTE, soldado } from './helpers/campo-de-batalha';
import { gravarEvidencia } from './helpers/evidence';

const FIM_DA_PAZ = 10;
const TROPA = [...Array<string>(6).fill('militia'), ...Array<string>(4).fill('axe_fighter'), ...Array<string>(4).fill('pikeman'), ...Array<string>(6).fill('bowman'), ...Array<string>(3).fill('scout')];

/** `tipos` em cinco fileiras, na direcao `passo` a partir de `inicio`, so onde se chega a pe da vila do lado 0. */
function enfileirar(s: GameState, dados: GameData, lado: number, tipos: readonly string[], inicio: { gx: number; gy: number }, passo: 1 | -1, direcao: number): GameState {
  const daVila = s.unidades.porId[s.unidades.ordem[0] as string] as Unidade;
  const porId = { ...s.unidades.porId };
  const ordem = [...s.unidades.ordem];
  const ocupado = new Set(ordem.map((id) => `${porId[id]?.gx},${porId[id]?.gy}`));
  let n = s.proximoId;
  let i = 0;
  for (const tipo of tipos) {
    for (; ; i += 1) {
      if (i > 4000) throw new Error('fixture: sem chao para a tropa');
      const tile = { gx: inicio.gx + passo * Math.floor(i / 5), gy: inicio.gy - 2 + (i % 5) };
      if (ocupado.has(`${tile.gx},${tile.gy}`) || !tileAndavel(s, tile, 'livre', dados) || !alcancavelAPe(s, daVila, tile, dados)) continue;
      ocupado.add(`${tile.gx},${tile.gy}`);
      porId[`u${n}`] = soldado(`u${n}`, tipo, lado, tile.gx, tile.gy, direcao);
      ordem.push(`u${n}`);
      n += 1;
      break;
    }
  }
  return { ...s, proximoId: n, unidades: { porId, ordem } };
}

/** O lugar da batalha: 14 tiles a leste do primeiro soldado do lado 0. */
function lugarDaBatalha(s: GameState): { gx: number; gy: number } {
  const u = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((x) => x?.lado === 0 && x.tipo === 'militia') as Unidade;
  return { gx: u.gx + 14, gy: u.gy };
}

vi.mock('../src/sim/cenario', async (original) => {
  const real = await original<typeof import('../src/sim/cenario')>();
  return {
    ...real,
    criarPartidaEmRede: (...args: Parameters<typeof real.criarPartidaEmRede>): GameState => {
      const s = { ...real.criarPartidaEmRede(...args), pazAteTick: FIM_DA_PAZ };
      const dados = args[3] as GameData;
      const la = lugarDaBatalha(s);
      const comA = enfileirar(s, dados, 0, TROPA, la, -1, LESTE);
      const comB = enfileirar(comA, dados, 1, TROPA, { gx: la.gx + 10, gy: la.gy }, 1, OESTE);
      // a IA ganha gente sem posicao de defesa: e ela que sai para o ataque em formacao
      return s.ia === undefined ? comB : enfileirar(comB, dados, 2, [...TROPA, ...TROPA], { gx: la.gx + 4, gy: la.gy + 22 }, 1, LESTE);
    },
  };
});

const militaresDo = (s: GameState, lado: number): Unidade[] => s.unidades.ordem.map((id) => s.unidades.porId[id])
  .filter((u): u is Unidade => u !== undefined && u.lado === lado && classeDaUnidade(u.tipo) === 'militar');

const bandos = (s: GameState, lado: number, serve: (g: GrupoMilitar) => boolean): GrupoMilitar[] => (s.grupos?.lista ?? []).filter((g) => g.lado === lado && serve(g));

function inimigoPerto(s: GameState, lado: number, id: string): string | null {
  const eu = s.unidades.porId[id];
  if (eu === undefined) return null;
  const perto = s.unidades.ordem.map((x) => s.unidades.porId[x]).filter((u): u is Unidade => u !== undefined && u.lado !== lado && classeDaUnidade(u.tipo) === 'militar')
    .map((u) => ({ id: u.id, d: distanciaEmTiles(eu, u) })).sort((a, b) => a.d - b.d)[0];
  return perto === undefined || perto.d > 14 ? null : perto.id;
}

/** O que cada pessoa manda, lendo so o estado da propria ponta. */
function roteiro(sessao: SessaoDeTeste, lado: number): (tick: number) => Command[] {
  return (tick) => {
    const s = sessao.sessao.estado;
    const novos = militaresDo(s, lado).slice(-TROPA.length);
    const atacar = (ids: readonly string[]): Command[] => {
      const alvo = ids[0] === undefined ? null : inimigoPerto(s, lado, ids[0]);
      return alvo === null ? [] : [{ type: 'AttackUnit', unidades: ids, alvo }];
    };
    switch (tick) {
      case 15: return atacar(novos.map((u) => u.id));
      case 30: return [{ type: 'StormAttack', unidades: novos.filter((u) => u.tipo === 'militia' || u.tipo === 'axe_fighter').map((u) => u.id) }];
      case 160: return bandos(s, lado, (g) => g.membros.length > 2 && g.classe === 'distancia').slice(0, 1).map((g) => ({ type: 'HaltGroup', grupo: g.id }));
      case 180: return bandos(s, lado, (g) => g.membros.length > 3).slice(0, 1).map((g) => ({ type: 'SplitGroup', grupo: g.id }));
      case 200: {
        const [para, ...outros] = bandos(s, lado, (g) => g.classe === 'corpoACorpo');
        return para === undefined || outros[0] === undefined ? [] : [{ type: 'LinkGroups', de: outros[0].id, para: para.id }];
      }
      case 230: return bandos(s, lado, (g) => g.membros.length > 3).slice(0, 1).map((g) => {
        const lider = s.unidades.porId[g.membros[0] as string] as Unidade;
        return { type: 'MoveUnits', unidades: g.membros, destino: { gx: lider.gx, gy: lider.gy + 2 }, direcao: lado === 0 ? LESTE : OESTE, colunas: 4 };
      });
      default: return tick < 280 || tick % 40 !== 0 ? [] : bandos(s, lado, (g) => g.ordem === undefined && g.agressores === undefined).flatMap((g) => atacar(g.membros));
    }
  };
}

interface Partida { readonly hashes: readonly string[]; readonly eventos: Readonly<Record<string, number>>; readonly recusas: Readonly<Record<string, number>>; readonly vistos: Readonly<Record<string, number>> }

/** Joga `ate` passos nas duas pontas, confere o hash das duas a cada 25 e conta o que aconteceu na primeira. */
function conferir(pontas: readonly SessaoDeTeste[], desync: boolean): Partida {
  const [a, b] = pontas as [SessaoDeTeste, SessaoDeTeste];
  const hashes: string[] = [];
  const porTick = new Map(b.estados.map((s) => [s.tick, s]));
  for (const s of a.estados.filter((x) => x.tick % 25 === 0)) {
    const deLa = porTick.get(s.tick);
    expect(deLa, `a outra ponta nao tem o passo ${s.tick}`).toBeDefined();
    const h = hashDoEstado(s);
    expect(hashDoEstado(deLa as GameState), `passo ${s.tick}`).toBe(h);
    hashes.push(h);
  }
  expect(desync).toBe(false);
  const conta = (xs: readonly string[]): Record<string, number> => xs.reduce<Record<string, number>>((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {});
  const grupos = a.estados.flatMap((s) => s.grupos?.lista ?? []);
  const daIA = new Set(Object.values((a.estados[0] as GameState).unidades.porId).filter((u) => u.lado === 2).map((u) => u.id));
  return {
    hashes,
    eventos: conta(a.eventos.map((e) => e.type).filter((t) => /unit-struck|unit-killed|projectile-fired|command-rejected/.test(t))),
    recusas: conta(a.eventos.flatMap((e) => (e.type === 'command-rejected' ? [`${e.command} ${'motivo' in e ? String(e.motivo) : ''}`] : []))),
    vistos: {
      comAgressor: grupos.filter((g) => g.agressores !== undefined).length,
      arrumando: grupos.filter((g) => g.arrumando !== undefined).length,
      alvoDoMesmoBando: grupos.filter((g) => g.ordem?.tipo === 'atacar-unidade' && g.ordem.bando !== undefined).length,
      investindo: a.estados.filter((s) => s.unidades.ordem.some((id) => s.unidades.porId[id]?.fsm === 'em_carga')).length,
      ataqueDaIA: a.estados.filter((s) => (s.grupos?.ataques ?? []).length > 0).length,
      golpesDaIA: a.eventos.filter((e) => (e.type === 'unit-struck' || e.type === 'building-attacked') && daIA.has(e.type === 'unit-struck' ? e.atacante : e.unidade)).length,
    },
  };
}

describe('K-COMBATE-FECHO-DA-BATALHA — duas partidas com o servidor de verdade', () => {
  it.each([
    ['dois jogadores', 0, 900],
    ['dois jogadores e uma IA que ataca em formacao', 1, 1100],
  ] as const)('%s: as ordens da batalha passam pela sala e o estado e o mesmo nas duas pontas', async (nome, ias, ate) => {
    const amb = await criarAmbiente();
    try {
      const sala = ias === 0 ? await amb.salaIniciada().then((x) => ({ clientes: [x.a, x.b], inicios: [x.inicioA, x.inicioB] }))
        : await amb.salaComVagas({ humanos: 2, ias, mapa: 'triangulo' });
      const pontas = sala.clientes.map((c, i) => amb.sessaoDoInicio(c, sala.inicios[i] as (typeof sala.inicios)[number]));
      const mandadas: Record<string, number> = {};
      await amb.jogar(pontas.map((p, lado) => ({
        sessao: p.sessao,
        roteiro: (tick: number): Command[] => {
          const cs = roteiro(p, lado)(tick);
          for (const c of cs) mandadas[c.type] = (mandadas[c.type] ?? 0) + 1;
          return cs;
        },
      })), ate, 170_000);
      const partida = conferir(pontas, pontas.some((p) => p.sessao.desync !== null) || sala.clientes.some((c) => c.recebidas.some((m) => m.t === 'desync')));
      gravarEvidencia(`K-COMBATE-FECHO-DA-BATALHA-rede-${ias}`, { nome, passos: ate, mandadas, ...partida, hashes: partida.hashes.length, ultimoHash: partida.hashes.at(-1) });
      // as ordens dos itens foram mandadas, e a sim fez o que elas pedem
      for (const tipo of ['AttackUnit', 'StormAttack', 'HaltGroup', 'SplitGroup', 'LinkGroups', 'MoveUnits']) expect(mandadas[tipo], tipo).toBeGreaterThan(0);
      for (const tipo of ['StormAttack', 'HaltGroup', 'SplitGroup', 'LinkGroups', 'MoveUnits']) {
        const recusadas = Object.entries(partida.recusas).filter(([k]) => k.startsWith(tipo)).reduce((n, [, v]) => n + v, 0);
        expect(recusadas, `${tipo}: todas recusadas, ${JSON.stringify(partida.recusas)}`).toBeLessThan(mandadas[tipo] as number);
      }
      for (const e of ['unit-struck', 'unit-killed', 'projectile-fired']) expect(partida.eventos[e], e).toBeGreaterThan(0);
      for (const v of ['comAgressor', 'arrumando', 'alvoDoMesmoBando', 'investindo'] as const) expect(partida.vistos[v], v).toBeGreaterThan(0);
      if (ias > 0) for (const v of ['ataqueDaIA', 'golpesDaIA'] as const) expect(partida.vistos[v], v).toBeGreaterThan(0);
    } finally {
      await amb.fechar();
    }
  }, 180_000);
});
