/**
 * K-COMBATE-GRUPO-PERMANENTE e K-COMBATE-PARAR-DIVIDIR-JUNTAR, a parte da tela: o clique escolhe o bando, e Parar, Dividir e
 * Juntar viram a ordem certa para o que esta na mao. A prova passa pelo `step`: a ordem que a tela monta a sim aceita.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { grupoDaUnidade } from '../src/sim/grupos';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { bandoDoSoldado, colunasDoBando, ordensDeDividir, ordensDeJuntar, ordensDeParar, restoDaDivisao } from '../src/ui/ordens-do-bando';
import { campoAberto, campoVazio, com, eventosDe, soldado, SUL } from './helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 34, 12);
const fila = (prefixo: string, n: number, dx: number, dy: number, tipo = 'militia'): Unidade[] =>
  Array.from({ length: n }, (_, i) => soldado(`${prefixo}${i}`, tipo, 0, canto.gx + dx + i, canto.gy + dy, SUL));
const ids = (us: readonly Unidade[]): string[] => us.map((x) => x.id);
const andar = (s: GameState, n: number, comandos: readonly Command[] = []): GameState => {
  let atual = step(s, comandos, gameData);
  for (let i = 1; i < n; i += 1) atual = step(atual, [], gameData);
  return atual;
};
const semRecusa = (s: GameState): void => { expect(eventosDe(s.events, 'command-rejected')).toEqual([]); };
const bandoDe = (s: GameState, id: string): string => grupoDaUnidade(s, id)?.id ?? '';

const A = fila('a', 6, 1, 2);
const B = fila('b', 4, 18, 2);
const T = fila('t', 4, 1, 9, 'bowman');
/** Dois bandos de cabras longe um do outro, e um de bodoqueiros. */
const s0 = andar(com(base, ...A, ...B, ...T), 2);

describe('o clique escolhe o bando', () => {
  it('um soldado traz o bando dele inteiro; quem nao tem bando vem sozinho', () => {
    expect([...bandoDoSoldado(s0, 'a3')].sort()).toEqual(ids(A));
    expect([...bandoDoSoldado(s0, 't1')].sort()).toEqual(ids(T));
    expect(bandoDoSoldado(s0, 'ninguem')).toEqual(['ninguem']);
  });
});

describe('Parar', () => {
  it('bando inteiro recebe HaltGroup; parte dele marcha para o tile do primeiro', () => {
    expect(ordensDeParar(s0, [...ids(A), ...ids(B)], gameData)).toEqual([
      { type: 'HaltGroup', grupo: bandoDe(s0, 'a0') }, { type: 'HaltGroup', grupo: bandoDe(s0, 'b0') },
    ]);
    const parte = ordensDeParar(s0, ['a2', 'a3'], gameData);
    expect(parte).toEqual([{ type: 'MoveUnits', unidades: ['a2', 'a3'], destino: { gx: canto.gx + 3, gy: canto.gy + 2 }, direcao: SUL }]);
    semRecusa(andar(s0, 1, parte));
    expect(ordensDeParar(s0, [], gameData)).toEqual([]);
  });

  it('em marcha, a ordem para o bando', () => {
    const marchando = andar(s0, 15, [{ type: 'MoveUnits', unidades: ids(A), destino: { gx: canto.gx + 28, gy: canto.gy + 5 } }]);
    const parado = andar(marchando, 60, ordensDeParar(marchando, ids(A), gameData));
    expect(ids(A).every((id) => parado.unidades.porId[id]?.fsm === 'ocioso')).toBe(true);
    expect(Math.max(...ids(A).map((id) => parado.unidades.porId[id]?.gx ?? 0))).toBeLessThan(canto.gx + 20);
  });
});

describe('Dividir', () => {
  it('so o bando inteiro de dois ou mais; depois a mao fica com a metade que guardou o nome', () => {
    expect(ordensDeDividir(s0, ['a0', 'a1'], gameData)).toEqual([]);
    const ordens = ordensDeDividir(s0, ids(A), gameData);
    expect(ordens).toEqual([{ type: 'SplitGroup', grupo: bandoDe(s0, 'a0') }]);
    const s1 = andar(s0, 1, ordens);
    semRecusa(s1);
    const ficam = restoDaDivisao(s1, [bandoDe(s0, 'a0')]);
    expect(ficam).toHaveLength(3);
    expect(new Set(ficam.map((id) => bandoDe(s1, id))).size).toBe(1);
  });
});

describe('Juntar', () => {
  it('dois bandos inteiros da mesma classe viram um; classe diferente nao entra', () => {
    const ordens = ordensDeJuntar(s0, [...ids(A), ...ids(B), ...ids(T)], gameData);
    expect(ordens).toEqual([{ type: 'LinkGroups', de: bandoDe(s0, 'b0'), para: bandoDe(s0, 'a0') }]);
    const s1 = andar(s0, 1, ordens);
    semRecusa(s1);
    expect(grupoDaUnidade(s1, 'b0')?.membros).toHaveLength(A.length + B.length);
    expect(bandoDe(s1, 't0')).toBe(bandoDe(s0, 't0'));
  });

  it('com parte de um bando, os escolhidos formam bando novo e o resto fica', () => {
    const ordens = ordensDeJuntar(s0, ['a4', 'a5', ...ids(B)], gameData);
    expect(ordens).toHaveLength(1);
    const s1 = andar(s0, 1, ordens);
    semRecusa(s1);
    expect([...(grupoDaUnidade(s1, 'a4')?.membros ?? [])].sort()).toEqual(['a4', 'a5', ...ids(B)]);
    expect(grupoDaUnidade(s1, 'a0')?.membros).toHaveLength(4);
  });

  it('um bando so, ou so classes diferentes: nada a juntar', () => {
    expect(ordensDeJuntar(s0, ids(A), gameData)).toEqual([]);
    expect(ordensDeJuntar(s0, [...ids(A), ...ids(T)], gameData)).toEqual([]);
  });
});

describe('o painel mostra quantos por fileira o bando usa', () => {
  it('o do bando, quando a mao tem um bando inteiro; senao nada', () => {
    const s1 = andar(s0, 1, [{ type: 'MoveUnits', unidades: ids(A), destino: { gx: canto.gx + 8, gy: canto.gy + 5 }, colunas: 3 }]);
    expect(colunasDoBando(s1, ids(A), gameData)).toBe(3);
    expect(colunasDoBando(s1, ['a0', 'a1'], gameData)).toBeNull();
    expect(colunasDoBando(s1, [...ids(A), ...ids(B)], gameData)).toBeNull();
  });
});
