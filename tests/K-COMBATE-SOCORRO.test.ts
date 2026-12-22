/**
 * K-COMBATE-SOCORRO — quem esta a toa no bando atacado acode. Aceite no BUILD_PLAN.md (Fase K, bloco B2).
 * KaM: `CheckForFight` e `OffendersPrune`, src/units/KM_UnitGroup.pas:853-987, no 731a8a4.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { grupoDaUnidade } from '../src/sim/grupos';
import type { GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado, SUL } from './helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 30, 12);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const homem = (id: string, dx: number, dy: number, tipo = 'militia', lado = 0, direcao = SUL): Unidade => soldado(id, tipo, lado, em(dx, dy).gx, em(dx, dy).gy, direcao);
const fila = (prefixo: string, n: number, dx: number, dy: number, tipo = 'militia', lado = 0, direcao = SUL): Unidade[] =>
  Array.from({ length: n }, (_, i) => homem(`${prefixo}${i}`, dx + i, dy, tipo, lado, direcao));
/** Aguenta a briga inteira: o teste olha quem luta, nao quem morre. */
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
/** Quem lutou em algum passo. */
const quemLuta = (s: GameState, n: number, quem: readonly string[]): { readonly s: GameState; readonly lutaram: Set<string> } => {
  const lutaram = new Set<string>();
  let atual = s;
  for (let t = 0; t < n; t += 1) {
    atual = step(atual, [], gameData);
    for (const id of quem) if (atual.unidades.porId[id]?.fsm === 'lutando') lutaram.add(id);
  }
  return { s: atual, lutaram };
};

describe('K-COMBATE-SOCORRO — corpo a corpo', () => {
  const seis = fila('a', 6, 8, 5).map(duro);

  it('fila de seis atacada na ponta: todos entram na luta', () => {
    const inimigo = duro(homem('x', 14, 5, 'militia', 1, OESTE));
    const { lutaram, s } = quemLuta(com(base, ...seis, inimigo), 120, ids(seis));
    expect([...lutaram].sort()).toEqual(ids(seis));
    expect(doHomem(s, 'a0').agressores).toEqual(['x']);
  });

  it('morto o agressor, cada um volta para o lugar que tinha', () => {
    const inimigo = duro(homem('x', 14, 5, 'militia', 1, OESTE));
    const formados = andar(com(base, ...seis), 60, { type: 'MoveUnits', unidades: ids(seis), destino: em(10, 5), direcao: SUL, colunas: 6 });
    const lugares = new Set(ids(seis).map((id) => `${u(formados, id).gx},${u(formados, id).gy}`));
    const naLuta = andar(com(formados, { ...inimigo, gx: Math.max(...ids(seis).map((id) => u(formados, id).gx)) + 1, gy: em(0, 5).gy }), 60);
    expect(new Set(ids(seis).map((id) => `${u(naLuta, id).gx},${u(naLuta, id).gy}`))).not.toEqual(lugares);
    const depois = andar(sem(naLuta, 'x'), 80);
    expect(new Set(ids(seis).map((id) => `${u(depois, id).gx},${u(depois, id).gy}`))).toEqual(lugares);
    expect(ids(seis).every((id) => u(depois, id).fsm === 'ocioso' && u(depois, id).direcao === SUL)).toBe(true);
    expect(doHomem(depois, 'a0').agressores).toBeUndefined();
  });

  it('atacado na marcha, o bando luta junto e depois retoma o caminho', () => {
    const inimigo = duro(homem('x', 16, 5, 'militia', 1, OESTE));
    let s = andar(com(base, ...fila('a', 6, 1, 5).map(duro), inimigo), 1, { type: 'MoveUnits', unidades: ids(seis), destino: em(26, 5), direcao: LESTE, colunas: 2 });
    const r = quemLuta(s, 160, ids(seis));
    expect(r.lutaram.size, 'a coluna inteira entrou na luta').toBe(6);
    s = andar(sem(r.s, 'x'), 160);
    expect(ids(seis).every((id) => u(s, id).gx >= em(22, 0).gx && u(s, id).fsm === 'ocioso')).toBe(true);
    expect(doHomem(s, 'a0').ordem).toBeUndefined();
  });

  it('flecha de longe nao puxa a tropa', () => {
    const arqueiros = fila('b', 4, 10, 11, 'bowman', 1, 0);
    const s0 = com(base, ...fila('a', 6, 8, 3).map(duro), ...arqueiros);
    const { s, lutaram } = quemLuta(s0, 120, ids(seis));
    expect(ids(seis).reduce((soma, id) => soma + 9999 - (u(s, id).hp ?? 9999), 0), 'as flechas acertam').toBeGreaterThan(0);
    expect(lutaram.size).toBe(0);
    expect(ids(seis).map((id) => [u(s, id).gx, u(s, id).gy])).toEqual(ids(seis).map((id) => [u(s0, id).gx, u(s0, id).gy]));
    expect(doHomem(s, 'a0').agressores).toBeUndefined();
  });

  it('de dois bandos na memoria, fica o que troca golpe agora', () => {
    const perto = fila('p', 2, 14, 5, 'militia', 1, OESTE).map(duro);
    const longe = fila('l', 2, 14, 11, 'lance_carrier', 1, OESTE).map(duro);
    let s = andar(com(base, ...seis, ...perto, ...longe), 20);
    const g = doHomem(s, 'a0');
    expect(g.agressores).toContain('p0');
    // o outro bando e um bodoqueiro entram na memoria a forca: nenhum dos dois troca golpe com a tropa
    const atirador = homem('t', 28, 11, 'bowman', 1, OESTE);
    s = com(s, atirador);
    s = { ...s, grupos: { ...s.grupos!, lista: s.grupos!.lista.map((x) => (x.id === g.id ? { ...x, agressores: [...(x.agressores ?? []), 'l0', 't'] } : x)) } };
    s = andar(s, gameData.combate.grupo.ticksParaSocorrer + 1);
    expect(doHomem(s, 'a0').agressores).not.toContain('l0');
    expect(doHomem(s, 'a0').agressores).not.toContain('t');
    expect(doHomem(s, 'a0').agressores).toContain('p0');
  });

  it('a ordem nova apaga a memoria: quem nao luta recua, e nao volta por causa do mesmo inimigo', () => {
    const inimigo = duro(homem('x', 14, 5, 'militia', 1, OESTE));
    let s = andar(com(base, ...seis, inimigo), 12);
    expect(doHomem(s, 'a0').agressores).toEqual(['x']);
    s = step(s, [{ type: 'MoveUnits', unidades: ids(seis), destino: em(3, 5), direcao: OESTE, colunas: 2 }], gameData);
    expect(doHomem(s, 'a0').agressores).toBeUndefined();
    // quem esta encostado no inimigo nao se solta dele (C6); os outros recuam, e ninguem mais volta
    const presos = ids(seis).filter((id) => Math.max(Math.abs(u(s, id).gx - u(s, 'x').gx), Math.abs(u(s, id).gy - u(s, 'x').gy)) <= 1);
    expect(presos.length).toBeLessThan(3);
    s = andar(s, 120);
    const longe = ids(seis).filter((id) => u(s, id).gx <= em(6, 0).gx);
    expect(longe.sort()).toEqual(ids(seis).filter((id) => !presos.includes(id)));
  });
});

describe('K-COMBATE-SOCORRO — quem atira', () => {
  const alcance = gameData.combate.aDistancia.alcanceMaximo_tiles;

  it('atacados de longe, viram e respondem sem sair do lugar', () => {
    const meus = fila('a', 4, 10, 1, 'bowman', 0, 0).map(duro);   // de costas para o inimigo
    const deles = fila('x', 4, 10, 1 + Math.floor(alcance) - 1, 'bowman', 1, 0).map(duro);
    const s0 = com(base, ...meus, ...deles);
    let s = s0;
    let respostas = 0;
    for (let t = 0; t < 200; t += 1) {
      s = step(s, [], gameData);
      for (const e of s.events) if (e.type === 'projectile-fired' && e.de.startsWith('a')) respostas += 1;
      for (const id of ids(meus)) expect([u(s, id).gx, u(s, id).gy]).toEqual([u(s0, id).gx, u(s0, id).gy]);
    }
    expect(respostas).toBeGreaterThan(0);
    expect(ids(meus).every((id) => u(s, id).direcao === SUL)).toBe(true);
  });

  it('apanhando de perto, sem ninguem com o inimigo no alcance, ficam no lugar: a fileira so se refaz depois', () => {
    // um bloco de 3 x 2 com o lider no canto: arrumado, ele andaria para o lado
    const bloco = [...fila('b', 3, 8, 5, 'bowman', 0, OESTE), ...fila('c', 3, 8, 6, 'bowman', 0, OESTE)].map(duro);
    const inimigo = duro(homem('x', 7, 5, 'militia', 1, LESTE));
    let s = andar(com(base, ...bloco, inimigo), 1, { type: 'AttackUnit', unidades: ['x'], alvo: 'b0', lado: 1 } as Command);
    const antes = bloco.map((b) => [b.id, b.gx, b.gy]);
    let golpes = 0;
    for (let t = 0; t < 300; t += 1) {
      s = step(s, [], gameData);
      golpes += s.events.filter((e) => e.type === 'unit-struck').length;
      expect(bloco.map((b) => [b.id, u(s, b.id).gx, u(s, b.id).gy]), `passo ${t}`).toEqual(antes);
    }
    expect(golpes).toBeGreaterThan(5);
  });

  it('com um so vendo o inimigo, os que estao virados para o outro lado tambem atiram', () => {
    const meus = [homem('a0', 10, 1, 'bowman', 0, SUL), ...fila('b', 3, 11, 1, 'bowman', 0, 0)];
    const s0 = com(base, ...meus, duro(homem('x', 11, 9, 'militia', 1, 0)));
    const { s } = quemLuta(s0, gameData.combate.grupo.ticksParaSocorrer * 3, []);
    expect(new Set(ids(meus).map((id) => u(s, id).fsm))).toEqual(new Set(['atirando']));
  });
});
