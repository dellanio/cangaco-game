/**
 * K-COMBATE-PARAR-DIVIDIR-JUNTAR — as tres ordens que faltavam ao bando: `HaltGroup`, `SplitGroup` e `LinkGroups`. Aceite no
 * BUILD_PLAN.md (Fase K, bloco B2). A posse (bando de outro lado) esta na tabela de J-SAVE-LADO-DO-COMANDO.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { grupoDaUnidade } from '../src/sim/grupos';
import { completarObra } from '../src/sim/state';
import type { GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, eventosDe, LESTE, soldado, SUL } from './helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 30, 12);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const fila = (prefixo: string, n: number, dx: number, dy: number, tipo = 'militia', lado = 0, porFila = 6): Unidade[] =>
  Array.from({ length: n }, (_, i) => soldado(`${prefixo}${i}`, tipo, lado, em(dx + (i % porFila), dy).gx, em(dx, dy + Math.floor(i / porFila)).gy, SUL));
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
const homens = (s: GameState, g: GrupoMilitar): Unidade[] => g.membros.map((id) => u(s, id));
const ateParar = (s: GameState, quem: readonly string[], limite = 400): GameState => {
  let atual = s;
  for (let t = 0; t < limite && quem.some((id) => u(atual, id).fsm !== 'ocioso'); t += 1) atual = step(atual, [], gameData);
  return atual;
};
/** Ate ninguem ter ordem nem lugar a acertar. */
const ateArrumar = (s: GameState, limite = 400): GameState => {
  let atual = s;
  for (let t = 0; t < limite && (atual.grupos?.lista ?? []).some((g) => g.ordem !== undefined || g.arrumando !== undefined); t += 1) atual = step(atual, [], gameData);
  return atual;
};
/** Todos num retangulo de `colunas` por fileira, sem dois no mesmo tile; virado na diagonal, o retangulo tambem vira. */
const emFormacao = (s: GameState, g: GrupoMilitar): boolean => {
  const us = homens(s, g).map((x) => (g.direcao % 2 === 0 ? x : { gx: (x.gx + x.gy) / 2, gy: (x.gx - x.gy) / 2 }));
  const vao = (eixo: 'gx' | 'gy'): number => Math.max(...us.map((x) => x[eixo])) - Math.min(...us.map((x) => x[eixo])) + 1;
  const fileiras = Math.ceil(us.length / g.colunas);
  const lados = [vao('gx'), vao('gy')].sort((a, b) => a - b);
  const esperado = [Math.min(g.colunas, us.length), fileiras].sort((a, b) => a - b);
  return new Set(us.map((x) => `${x.gx},${x.gy}`)).size === us.length && lados.every((v, i) => v <= (esperado[i] ?? 0));
};
const recusas = (s: GameState): string[] => eventosDe(s.events, 'command-rejected').map((e) => e.motivo);

describe('K-COMBATE-PARAR-DIVIDIR-JUNTAR — parar', () => {
  // longe da borda do campo: a formacao vira para o alvo, e as fileiras dela precisam de chao livre em volta
  const seis = fila('a', 6, 1, 6);
  const gente = ids(seis);

  it('a marcha acaba onde o lider esta, e a tropa se junta em formacao ali', () => {
    let s = andar(com(base, ...seis), 40, { type: 'MoveUnits', unidades: gente, destino: em(27, 4), direcao: LESTE });
    const lider = doHomem(s, 'a0').membros[0] as string;
    const onde = u(s, lider).gx;
    s = ateParar(andar(s, 1, { type: 'HaltGroup', grupo: doHomem(s, 'a0').id }), gente);
    expect(Math.abs(u(s, lider).gx - onde), 'so termina o passo comecado').toBeLessThanOrEqual(1);
    expect(emFormacao(s, doHomem(s, 'a0'))).toBe(true);
    s = andar(s, 20);
    expect(doHomem(s, 'a0').ordem).toBeUndefined();
    expect(homens(s, doHomem(s, 'a0')).every((x) => x.fsm === 'ocioso' && x.gx < em(20, 0).gx)).toBe(true);
  });

  it.each<[string, (s: GameState) => GameState, Command]>([
    ['o ataque a unidade', (s) => com(s, { ...soldado('alvo', 'militia', 1, em(27, 6).gx, em(27, 6).gy), hp: 999 }), { type: 'AttackUnit', unidades: gente, alvo: 'alvo' }],
    ['o ataque a predio', (s) => {
      const torre = completarObra({ lado: 1, id: 'casa', tipo: 'woodcutters', ...em(26, 6), estado: 'obra', hp: 250, obra: { faltam: {}, nivelamento: 0 } }, gameData);
      return { ...s, predios: { porId: { ...s.predios.porId, casa: torre }, ordem: [...s.predios.ordem, 'casa'] } };
    }, { type: 'AttackBuilding', unidades: gente, predio: 'casa' }],
  ])('%s acaba, e ninguem volta a ele', (_nome, cena, ordem) => {
    let s = andar(cena(com(base, ...seis)), 40, ordem);
    expect(homens(s, doHomem(s, 'a0')).some((x) => x.fsm.startsWith('indo_'))).toBe(true);
    s = ateArrumar(ateParar(andar(s, 1, { type: 'HaltGroup', grupo: doHomem(s, 'a0').id }), gente));
    const depois = andar(s, 60);
    const onde = (e: GameState): unknown[] => gente.map((id) => [id, u(e, id).gx, u(e, id).gy, u(e, id).direcao, u(e, id).fsm]);
    expect(onde(depois)).toEqual(onde(s));
    expect(doHomem(depois, 'a0').ordem).toBeUndefined();
    expect(emFormacao(depois, doHomem(depois, 'a0'))).toBe(true);
  });
});

describe('K-COMBATE-PARAR-DIVIDIR-JUNTAR — dividir', () => {
  it.each([2, 3, 6, 7, 9])('%i homens do mesmo tipo viram dois bandos, com no maximo um de diferenca', (n) => {
    const tropa = fila('a', n, 4, 3);
    let s = andar(com(base, ...tropa), 60, { type: 'MoveUnits', unidades: ids(tropa), destino: em(8, 4), direcao: SUL, colunas: 3 });
    const antes = doHomem(s, 'a0');
    s = andar(s, 1, { type: 'SplitGroup', grupo: antes.id });
    expect(recusas(s)).toEqual([]);
    const lista = s.grupos?.lista ?? [];
    expect(lista).toHaveLength(2);
    expect(Math.abs((lista[0]?.membros.length ?? 0) - (lista[1]?.membros.length ?? 0))).toBeLessThanOrEqual(1);
    expect(lista[0]?.membros[0], 'o lider antigo fica no bando antigo').toBe(antes.membros[0]);
    expect(lista.every((g) => g.colunas === antes.colunas && g.colunasFixas === true && g.direcao === SUL)).toBe(true);
    s = ateArrumar(ateParar(s, ids(tropa)));
    expect((s.grupos?.lista ?? []).every((g) => emFormacao(s, g))).toBe(true);
    expect(new Set(tropa.map((x) => `${u(s, x.id).gx},${u(s, x.id).gy}`)).size).toBe(n);
  });

  it('o bando misto separa os tipos', () => {
    // mesma classe (corpo a corpo), dois tipos
    const tropa = [...fila('a', 4, 4, 3), ...fila('g', 3, 4, 4, 'axe_fighter')];
    let s = andar(com(base, ...tropa), 60, { type: 'MoveUnits', unidades: ids(tropa), destino: em(8, 4), direcao: SUL });
    expect(s.grupos?.lista).toHaveLength(1);
    s = andar(s, 1, { type: 'SplitGroup', grupo: doHomem(s, 'a0').id });
    expect((s.grupos?.lista ?? []).map((g) => [...new Set(homens(s, g).map((x) => x.tipo))])).toEqual([['militia'], ['axe_fighter']]);
    expect((s.grupos?.lista ?? []).map((g) => g.membros.length)).toEqual([4, 3]);
  });

  it('os dois ficam com a ordem do original', () => {
    const tropa = fila('a', 8, 1, 3, 'militia', 0, 4);
    const cena = com(base, ...tropa, { ...soldado('alvo', 'militia', 1, em(27, 4).gx, em(27, 4).gy), hp: 999 });
    let s = andar(cena, 20, { type: 'AttackUnit', unidades: ids(tropa), alvo: 'alvo' });
    s = andar(s, 1, { type: 'SplitGroup', grupo: doHomem(s, 'a0').id });
    expect((s.grupos?.lista ?? []).filter((g) => g.lado === 0).map((g) => g.ordem)).toEqual([1, 2].map(() => ({ tipo: 'atacar-unidade', alvo: 'alvo', bando: doHomem(s, 'alvo').id })));
    // em marcha: os dois chegam
    s = andar(cena, 20, { type: 'MoveUnits', unidades: ids(tropa), destino: em(20, 6), direcao: SUL });
    s = andar(s, 1, { type: 'SplitGroup', grupo: doHomem(s, 'a0').id });
    expect((s.grupos?.lista ?? []).filter((g) => g.lado === 0).map((g) => g.ordem)).toEqual([{ tipo: 'marchar' }, { tipo: 'marchar' }]);
    s = ateParar(s, ids(tropa));
    expect(tropa.every((x) => Math.abs(u(s, x.id).gx - em(20, 6).gx) <= 4 && Math.abs(u(s, x.id).gy - em(20, 6).gy) <= 4)).toBe(true);
  });
});

describe('K-COMBATE-PARAR-DIVIDIR-JUNTAR — juntar', () => {
  it('quem entra vai para o fim da lista e segue a ordem do bando que o recebe', () => {
    const tropa = [...fila('a', 4, 1, 1, 'militia', 0, 4), ...fila('b', 4, 1, 9, 'militia', 0, 4)];
    let s = andar(com(base, ...tropa), 5, { type: 'MoveUnits', unidades: ['a0', 'a1', 'a2', 'a3'], destino: em(18, 3), direcao: LESTE });
    const para = doHomem(s, 'a0');
    const de = doHomem(s, 'b0');
    expect(para.id).not.toBe(de.id);
    s = andar(s, 1, { type: 'LinkGroups', de: de.id, para: para.id });
    expect(recusas(s)).toEqual([]);
    const junto = doHomem(s, 'b0');
    expect(junto.id).toBe(para.id);
    expect(junto.membros[0], 'o lider e o do bando que recebe').toBe(para.membros[0]);
    expect(new Set(junto.membros)).toEqual(new Set(ids(tropa)));
    expect(s.grupos?.lista).toHaveLength(1);
    s = ateArrumar(s);
    expect(emFormacao(s, doHomem(s, 'a0'))).toBe(true);
    expect(u(s, para.membros[0] as string)).toMatchObject({ ...em(18, 3), direcao: LESTE });
  });

  it('juntar o que se dividiu refaz o bando', () => {
    const tropa = fila('a', 8, 4, 3, 'militia', 0, 4);
    let s = ateParar(andar(com(base, ...tropa), 1, { type: 'MoveUnits', unidades: ids(tropa), destino: em(10, 4), direcao: SUL }), ids(tropa));
    const antes = doHomem(s, 'a0');
    s = andar(s, 30, { type: 'SplitGroup', grupo: antes.id });
    const outro = (s.grupos?.lista ?? []).find((g) => g.id !== antes.id) as GrupoMilitar;
    s = ateParar(andar(s, 1, { type: 'LinkGroups', de: outro.id, para: antes.id }), ids(tropa));
    expect(doHomem(s, 'a0')).toMatchObject({ id: antes.id, colunas: antes.colunas });
    expect(doHomem(s, 'a0').membros).toHaveLength(8);
    expect(emFormacao(s, doHomem(s, 'a0'))).toBe(true);
  });
});

describe('K-COMBATE-PARAR-DIVIDIR-JUNTAR — as recusas', () => {
  const tropa = [...fila('a', 4, 4, 3, 'militia', 0, 4), ...fila('b', 3, 14, 3, 'bowman', 0, 3), soldado('so', 'knight', 0, em(20, 3).gx, em(20, 3).gy), ...fila('i', 3, 25, 3, 'militia', 1, 3)];
  const s0 = andar(com(base, ...tropa), 1);
  const g = (id: string): string => doHomem(s0, id).id;

  it.each<[string, Command, string]>([
    ['parar quem nao existe', { type: 'HaltGroup', grupo: 'g999' }, 'bando-inexistente'],
    ['dividir quem nao existe', { type: 'SplitGroup', grupo: 'g999' }, 'bando-inexistente'],
    ['juntar com quem nao existe', { type: 'LinkGroups', de: g('a0'), para: 'g999' }, 'bando-inexistente'],
    ['dividir um homem so', { type: 'SplitGroup', grupo: g('so') }, 'um-homem-so'],
    ['juntar classes diferentes', { type: 'LinkGroups', de: g('a0'), para: g('b0') }, 'classe-diferente'],
    ['juntar o bando com ele mesmo', { type: 'LinkGroups', de: g('a0'), para: g('a0') }, 'mesmo-bando'],
    ['parar o de outro lado', { type: 'HaltGroup', grupo: g('i0') }, 'nao-e-seu'],
    ['juntar ao de outro lado', { type: 'LinkGroups', de: g('a0'), para: g('i0') }, 'nao-e-seu'],
  ])('%s', (_nome, comando, motivo) => {
    const s = step(s0, [comando], gameData);
    expect(recusas(s)).toEqual([motivo]);
    const vazio = step(s0, [], gameData);
    expect({ ...s, events: [] }).toEqual({ ...vazio, events: [] });
  });

  it('com o lider em investida, nenhuma das tres vale', () => {
    const dois = andar(s0, 1, { type: 'SplitGroup', grupo: g('a0') });
    const outro = (dois.grupos?.lista ?? []).find((x) => x.lado === 0 && x.classe === 'corpoACorpo' && x.id !== g('a0')) as GrupoMilitar;
    const s = andar(dois, 2, { type: 'StormAttack', unidades: doHomem(dois, 'a0').membros });
    for (const comando of [{ type: 'HaltGroup', grupo: g('a0') }, { type: 'SplitGroup', grupo: g('a0') },
      { type: 'LinkGroups', de: g('a0'), para: outro.id }, { type: 'LinkGroups', de: outro.id, para: g('a0') }] as const) {
      expect(recusas(step(s, [comando], gameData)), JSON.stringify(comando)).toEqual(['em-investida']);
    }
  });
});
