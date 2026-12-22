/**
 * K-COMBATE-PERSEGUICAO — caiu o alvo, o bando segue contra o bando dele. Aceite no BUILD_PLAN.md (Fase K, bloco B2).
 * KaM: `CheckOrderDone`, src/units/KM_UnitGroup.pas:1041-1113, no 731a8a4.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { grupoDaUnidade } from '../src/sim/grupos';
import { descobertoInicial, unidadeNaVista } from '../src/sim/nevoa';
import { nosExpandidos, zerarEstatisticasDeBusca } from '../src/sim/pathfinding';
import type { GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado, SUL } from './helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 30, 12);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const homem = (id: string, dx: number, dy: number, tipo = 'militia', lado = 0, direcao = SUL): Unidade => soldado(id, tipo, lado, em(dx, dy).gx, em(dx, dy).gy, direcao);
const fila = (prefixo: string, n: number, dx: number, dy: number, tipo = 'militia', lado = 0, direcao = SUL): Unidade[] =>
  Array.from({ length: n }, (_, i) => homem(`${prefixo}${i}`, dx + i, dy, tipo, lado, direcao));
const duro = (u: Unidade): Unidade => ({ ...u, hp: 9999 });
const andar = (s: GameState, n: number, ...comandos: readonly Command[]): GameState => {
  let atual = step(s, comandos, gameData);
  for (let i = 1; i < n; i += 1) atual = step(atual, [], gameData);
  return atual;
};
const ids = (us: readonly Unidade[]): string[] => us.map((x) => x.id);
const doHomem = (s: GameState, id: string): GrupoMilitar => {
  const g = grupoDaUnidade(s, id);
  if (g === null) throw new Error(`${id} sem bando`);
  return g;
};
const u = (s: GameState, id: string): Unidade => {
  const x = s.unidades.porId[id];
  if (x === undefined) throw new Error(`${id} nao existe`);
  return x;
};
const sem = (s: GameState, ...fora: readonly string[]): GameState => ({
  ...s, unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => !fora.includes(id))), ordem: s.unidades.ordem.filter((id) => !fora.includes(id)) },
});
const atacar = (unidades: readonly string[], alvo: string): Command => ({ type: 'AttackUnit', unidades, alvo });
const alvoDe = (s: GameState, id: string): string | null => {
  const { ordem } = doHomem(s, id);
  return ordem?.tipo === 'atacar-unidade' ? ordem.alvo : null;
};

describe('K-COMBATE-PERSEGUICAO — do alvo ao bando dele', () => {
  const meus = fila('a', 6, 1, 5);

  it('morto o alvo, o corpo a corpo passa ao mais perto do lider, ate o bando acabar', () => {
    const deles = [homem('x0', 20, 5, 'militia', 1), homem('x1', 21, 5, 'militia', 1), homem('x2', 24, 5, 'militia', 1), homem('x3', 22, 6, 'militia', 1)];
    let s = andar(com(base, ...meus, ...deles), 10, atacar(ids(meus), 'x2'));
    expect(alvoDe(s, 'a0')).toBe('x2');
    s = andar(sem(s, 'x2'), 1);
    expect(alvoDe(s, 'a0'), 'o mais perto do lider').toBe('x0');
    expect(ids(meus).every((id) => u(s, id).fsm === 'indo_lutar' && u(s, id).fsmData.alvoUnidade === 'x0')).toBe(true);
    s = andar(sem(s, 'x0'), 1);
    expect(alvoDe(s, 'a0')).toBe('x1');
    s = andar(sem(s, 'x1', 'x3'), 1);
    expect(doHomem(s, 'a0').ordem).toBeUndefined();
  });

  it('uma ordem so acaba com o bando inteiro, e a tropa se refaz onde o lider esta', () => {
    const doze = fila('a', 12, 1, 5).map(duro);
    const deles = fila('x', 5, 18, 5, 'militia', 1);
    let s = andar(com(base, ...doze, ...deles), 1, atacar(ids(doze), 'x4'));
    let t = 0;
    for (; t < 1500 && ids(deles).some((id) => s.unidades.porId[id] !== undefined); t += 1) s = step(s, [], gameData);
    expect(ids(deles).filter((id) => s.unidades.porId[id] !== undefined), `depois de ${String(t)} passos`).toEqual([]);
    const onde = u(s, doHomem(s, 'a0').membros[0] as string);
    s = andar(s, 120);
    const g = doHomem(s, 'a0');
    expect(g.ordem).toBeUndefined();
    const homens = g.membros.map((id) => u(s, id));
    expect(homens.every((x) => x.fsm === 'ocioso' && x.direcao === g.direcao)).toBe(true);
    expect(Math.max(...homens.map((x) => Math.max(Math.abs(x.gx - onde.gx), Math.abs(x.gy - onde.gy))))).toBeLessThanOrEqual(4);
    expect(new Set(homens.map((x) => `${x.gx},${x.gy}`)).size).toBe(12);
  });

  it('quem atira para no alvo da ordem', () => {
    const arqueiros = fila('b', 4, 10, 1, 'bowman');
    let s = andar(com(base, ...arqueiros, duro(homem('x0', 11, 9, 'militia', 1)), duro(homem('x1', 26, 9, 'militia', 1))), 5, atacar(ids(arqueiros), 'x0'));
    expect(alvoDe(s, 'b0')).toBe('x0');
    s = andar(sem(s, 'x0'), 40);
    expect(doHomem(s, 'b0').ordem).toBeUndefined();
    expect(ids(arqueiros).every((id) => u(s, id).gy === em(0, 1).gy)).toBe(true);
  });

  it('a marcha interrompida continua depois da briga', () => {
    let s = andar(com(base, ...meus.map(duro), homem('x0', 14, 5, 'militia', 1, OESTE)), 1, { type: 'MoveUnits', unidades: ids(meus), destino: em(26, 5), direcao: LESTE, colunas: 2 });
    s = andar(s, 500);
    expect(s.unidades.porId['x0'], 'o inimigo caiu').toBeUndefined();
    expect(ids(meus).every((id) => u(s, id).gx >= em(22, 0).gx)).toBe(true);
  });
});

describe('K-COMBATE-PERSEGUICAO — quem foge', () => {
  it('o cavaleiro alcanca quem foge a pe', () => {
    const cav = fila('c', 3, 1, 5, 'knight').map(duro);
    let s = andar(com(base, ...cav, duro(homem('x', 8, 5, 'militia', 1))), 1, atacar(ids(cav), 'x'), { type: 'MoveUnits', unidades: ['x'], destino: em(28, 5), lado: 1 } as Command);
    let lutou = false;
    for (let t = 0; t < 120 && !lutou; t += 1) {
      s = step(s, [], gameData);
      lutou = ids(cav).some((id) => u(s, id).fsm === 'lutando');
    }
    expect(lutou).toBe(true);
  });

  it('de longe a rota se refaz menos vezes que de perto', () => {
    const custo = (distancia: number): number => {
      const s0 = andar(com(base, homem('a0', 1, 5), duro(homem('x', 1 + distancia, 5, 'militia', 1))), 1, atacar(['a0'], 'x'), { type: 'MoveUnits', unidades: ['x'], destino: em(1 + distancia + 3, 10), lado: 1 } as Command);
      let s = s0;
      let rotas = 0;
      let antes = u(s, 'a0').fsmData.alvoTile;
      for (let t = 0; t < 30; t += 1) {
        s = step(s, [], gameData);
        const agora = u(s, 'a0').fsmData.alvoTile;
        if (agora !== undefined && (agora.gx !== antes?.gx || agora.gy !== antes.gy)) rotas += 1;
        antes = agora;
      }
      return rotas;
    };
    const perto = custo(5);
    const longe = custo(22);
    expect(perto).toBeGreaterThan(longe);
    expect(longe, 'mas acompanha').toBeGreaterThanOrEqual(0);
  });

  it('alvo cercado pelos companheiros nao custa procura de caminho a cada passo', () => {
    // oito em volta do alvo, e o nono sem lugar
    const volta = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([dx, dy], i) => duro(homem(`a${i}`, 15 + (dx ?? 0), 5 + (dy ?? 0))));
    const nono = duro(homem('a8', 5, 5));
    let s = andar(com(base, ...volta, nono, duro(homem('x', 15, 5, 'militia', 1))), 60, atacar([...ids(volta), 'a8'], 'x'));
    zerarEstatisticasDeBusca();
    s = andar(s, 100);
    expect(ids(volta).filter((id) => u(s, id).fsm === 'lutando').length).toBe(8);
    expect(nosExpandidos(), 'nos do A* em 100 passos com o nono esperando').toBeLessThan(2000);
  });

  it('o alvo ja escolhido e seguido fora da vista; morto ele, o seguinte so entre os que se veem', () => {
    let s: GameState = com(base, duro(homem('a0', 1, 5)), duro(homem('x', 8, 5, 'scout', 1)), duro(homem('longe', 9, 5, 'scout', 1)));
    s = { ...s, descoberto: descobertoInicial(s, gameData) };
    s = andar(s, 1, atacar(['a0'], 'x'), { type: 'MoveUnits', unidades: ['x', 'longe'], destino: em(28, 5), lado: 1 } as Command);
    expect(alvoDe(s, 'a0')).toBe('x');
    s = andar(s, 60);
    expect(unidadeNaVista(s, 'x', gameData, 0), 'o caso vale: ele ja nao e visto').toBe(false);
    expect(alvoDe(s, 'a0')).toBe('x');
    expect(u(s, 'a0').fsm).toBe('indo_lutar');
    expect(unidadeNaVista(s, 'longe', gameData, 0)).toBe(false);
    s = andar(sem(s, 'x'), 2);
    expect(doHomem(s, 'a0').ordem).toBeUndefined();
  });
});
