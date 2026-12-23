/**
 * K-COMBATE-RECOMPOSICAO — baixas nao deixam buraco na fileira. Aceite no BUILD_PLAN.md (Fase K, bloco B2).
 * KaM: `Member_Died` e `HungarianReorderMembers`, src/units/KM_UnitGroup.pas:791-829 e 2071-2115, no 731a8a4.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { distribuir } from '../src/sim/formacao';
import { grupoDaUnidade } from '../src/sim/grupos';
import { createRng, nextInt } from '../src/sim/rng';
import type { GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado, SUL } from './helpers/campo-de-batalha';

interface Ponto { readonly gx: number; readonly gy: number }
const d2 = (a: Ponto, b: Ponto): number => (a.gx - b.gx) ** 2 + (a.gy - b.gy) ** 2;

describe('K-COMBATE-RECOMPOSICAO — quem vai para qual lugar', () => {
  /** 200 formacoes: de 2 a 30 homens espalhados, para fileiras de 1 a 8. */
  const casos = (): { readonly homens: Ponto[]; readonly lugares: Ponto[] }[] => {
    let rng = createRng(20261222);
    const sorteio = (min: number, max: number): number => {
      const r = nextInt(rng, min, max + 1);
      rng = r.rng;
      return r.value;
    };
    return Array.from({ length: 200 }, () => {
      const n = sorteio(2, 30);
      const colunas = sorteio(1, 8);
      const usados = new Set<string>();
      const homens: Ponto[] = [];
      while (homens.length < n) {
        const p = { gx: sorteio(0, 14), gy: sorteio(0, 14) };
        if (usados.has(`${p.gx},${p.gy}`)) continue;
        usados.add(`${p.gx},${p.gy}`);
        homens.push(p);
      }
      const canto = { gx: sorteio(0, 14), gy: sorteio(0, 14) };
      return { homens, lugares: Array.from({ length: n }, (_, i) => ({ gx: canto.gx + (i % colunas), gy: canto.gy + Math.floor(i / colunas) })) };
    });
  };

  it('cada lugar tem um homem so, o lider no primeiro, e nenhuma dupla melhora trocando entre si', () => {
    for (const [k, { homens, lugares }] of casos().entries()) {
      const vai = distribuir(homens, lugares);
      expect([...vai].sort((a, b) => a - b), `caso ${String(k)}`).toEqual(homens.map((_, i) => i));
      expect(vai[0]).toBe(0);
      const custo = (h: number, l: number): number => d2(homens[h] as Ponto, lugares[l] as Ponto);
      const teto = Math.max(...vai.slice(1).map((l, h) => custo(h + 1, l)));
      for (let a = 1; a < homens.length; a += 1) {
        for (let b = a + 1; b < homens.length; b += 1) {
          const [la, lb] = [vai[a] as number, vai[b] as number];
          const [trocaA, trocaB] = [custo(a, lb), custo(b, la)];
          const melhora = Math.max(trocaA, trocaB) <= teto && trocaA + trocaB < custo(a, la) + custo(b, lb);
          expect(melhora, `caso ${String(k)}: ${String(a)} com ${String(b)}`).toBe(false);
        }
      }
    }
  });

  it('o maior caminho e o menor possivel: igual a forca bruta em bandos de ate 7', () => {
    const permutar = (n: number): number[][] => (n === 0 ? [[]] : permutar(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
    const pequenos = casos().filter((c) => c.homens.length <= 7);
    expect(pequenos.length).toBeGreaterThan(20);
    for (const { homens, lugares } of pequenos) {
      const resto = homens.slice(1);
      const maior = (p: readonly number[]): number => Math.max(...resto.map((h, i) => d2(h, lugares[(p[i] as number) + 1] as Ponto)));
      const melhor = Math.min(...permutar(resto.length).map(maior));
      expect(maior(distribuir(homens, lugares).slice(1).map((l) => l - 1))).toBe(melhor);
    }
  });

  it('a ordem em que os homens chegam nao muda quem vai para onde', () => {
    for (const { homens, lugares } of casos()) {
      const direto = distribuir(homens, lugares);
      const virados = [homens[0] as Ponto, ...homens.slice(1).reverse()];
      const outro = distribuir(virados, lugares);
      const mapa = (hs: readonly Ponto[], v: readonly number[]): Record<string, number> => Object.fromEntries(hs.map((h, i) => [`${h.gx},${h.gy}`, v[i] as number]));
      expect(mapa(virados, outro)).toEqual(mapa(homens, direto));
    }
  });
});

describe('K-COMBATE-RECOMPOSICAO — na partida', () => {
  const base = campoVazio();
  const canto = campoAberto(base, 30, 12);
  const em = (dx: number, dy: number): Ponto => ({ gx: canto.gx + dx, gy: canto.gy + dy });
  const doze = Array.from({ length: 12 }, (_, i) => soldado(`a${i}`, 'militia', 0, em(6 + (i % 4), 0).gx, em(0, 5 + Math.floor(i / 4)).gy, SUL));
  const gente = doze.map((x) => x.id);
  const andar = (s: GameState, n: number, ...comandos: readonly Command[]): GameState => {
    let atual = step(s, comandos, gameData);
    for (let i = 1; i < n; i += 1) atual = step(atual, [], gameData);
    return atual;
  };
  const bando = (s: GameState, id: string): GrupoMilitar => grupoDaUnidade(s, id) as GrupoMilitar;
  const homens = (s: GameState, g: GrupoMilitar): Unidade[] => g.membros.map((id) => s.unidades.porId[id] as Unidade);
  const sem = (s: GameState, ...fora: readonly string[]): GameState => ({
    ...s, unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => !fora.includes(id))), ordem: s.unidades.ordem.filter((id) => !fora.includes(id)) },
  });
  /** Buracos: a fileira da frente cheia, e so a ultima incompleta. */
  const porFileira = (s: GameState, g: GrupoMilitar): number[] => {
    const conta = new Map<number, number>();
    for (const x of homens(s, g)) conta.set(x.gy, (conta.get(x.gy) ?? 0) + 1);
    return [...conta.entries()].sort((a, b) => b[0] - a[0]).map(([, n]) => n); // virados para o sul: a frente e a de baixo
  };
  const formados = andar(com(base, ...doze), 60, { type: 'MoveUnits', unidades: gente, destino: em(8, 7), direcao: SUL, colunas: 4 });

  it('morrem tres da frente a toa: a fileira se fecha sozinha', () => {
    expect(porFileira(formados, bando(formados, 'a0'))).toEqual([4, 4, 4]);
    const lider = bando(formados, 'a0').membros[0] as string;
    const frente = homens(formados, bando(formados, 'a0')).filter((x) => x.gy === em(0, 7).gy && x.id !== lider).map((x) => x.id);
    const vivo = gente.find((id) => !frente.includes(id)) as string;
    const s = andar(sem(formados, ...frente), 60);
    expect(porFileira(s, bando(s, vivo))).toEqual([4, 4, 1]);
    expect(homens(s, bando(s, vivo)).every((x) => x.fsm === 'ocioso' && x.direcao === SUL)).toBe(true);
  });

  it('morre o lider: assume o mais perto dele, e a frente se fecha', () => {
    const g = bando(formados, 'a0');
    const [antigo] = homens(formados, g) as [Unidade];
    const s = andar(sem(formados, antigo.id), 60);
    const novo = bando(s, g.membros[1] as string);
    const lider = formados.unidades.porId[novo.membros[0] as string] as Unidade;
    expect(d2(lider, antigo)).toBe(1);
    expect(porFileira(s, novo)).toEqual([4, 4, 3]);
  });

  it('em luta, ninguem larga o adversario', () => {
    const inimigos = [0, 1, 2, 3].map((i) => ({ ...soldado(`x${i}`, 'militia', 1, em(7 + i, 0).gx, em(0, 8).gy, OESTE), hp: 9999 }));
    let s = andar(com(formados, ...inimigos), 15);
    const lutando = gente.filter((id) => s.unidades.porId[id]?.fsm === 'lutando');
    expect(lutando.length).toBeGreaterThan(2);
    const [cai, ...ficam] = lutando as [string, ...string[]];
    const antes = ficam.map((id) => s.unidades.porId[id]?.fsmData.alvoUnidade);
    s = andar(sem(s, cai), 1);
    expect(ficam.map((id) => s.unidades.porId[id]?.fsm)).toEqual(ficam.map(() => 'lutando'));
    expect(ficam.map((id) => s.unidades.porId[id]?.fsmData.alvoUnidade)).toEqual(antes);
  });
});

describe('K-COMBATE-RECOMPOSICAO — acabada a briga', () => {
  // 24 brigas de seis contra cinco, com o ataque vindo do leste, do norte, do sudeste e do sudoeste
  it('quem ja estava no lugar dele tambem volta a olhar para a frente da fileira', () => {
    const base = campoVazio();
    const canto = campoAberto(base, 30, 24);
    const em = (dx: number, dy: number): Ponto => ({ gx: canto.gx + 4 + dx, gy: canto.gy + 5 + dy });
    const nossos = Array.from({ length: 6 }, (_, i) => soldado(`a${i}`, 'militia', 0, em(6 + (i % 2), 0).gx, em(0, 5 + Math.floor(i / 2)).gy, LESTE));
    const DE_ONDE = [[13, 0], [0, -5], [10, 9], [-1, 8]] as const;
    let conferidas = 0;
    for (let semente = 1; semente <= 24; semente += 1) {
      const [dx, dy] = DE_ONDE[semente % 4] as readonly [number, number];
      const deles = Array.from({ length: 5 }, (_, i) => soldado(`x${i}`, 'militia', 1, em(dx + (semente % 3) + (i % 2), 0).gx, em(0, 5 + dy + Math.floor(i / 2)).gy, OESTE));
      let s: GameState = { ...com(base, ...nossos, ...deles), rng: { seed: semente, cursor: 0 } };
      const vivos = (letra: string): Unidade[] => s.unidades.ordem.filter((id) => id.startsWith(letra)).map((id) => s.unidades.porId[id] as Unidade);
      s = step(s, [{ type: 'MoveUnits', unidades: nossos.map((x) => x.id), destino: em(8, 6), direcao: LESTE, colunas: 2 }], gameData);
      for (let i = 0; i < 40; i += 1) s = step(s, [], gameData);
      s = step(s, [{ type: 'AttackUnit', unidades: deles.map((x) => x.id), alvo: `a${semente % 6}`, lado: 1 }], gameData);
      const assentou = (): boolean => {
        const [um] = vivos('a');
        const g = um === undefined ? null : grupoDaUnidade(s, um.id);
        return vivos('x').length === 0 && g !== null && g.arrumando === undefined && g.agressores === undefined && g.ordem === undefined && vivos('a').every((x) => x.fsm === 'ocioso');
      };
      for (let i = 0; i < 900 && vivos('a').length > 0 && !assentou(); i += 1) s = step(s, [], gameData);
      if (vivos('a').length === 0) continue; // esta briga foi do outro lado
      expect(assentou(), `briga ${String(semente)}: a tropa parou`).toBe(true);
      const frente = grupoDaUnidade(s, (vivos('a')[0] as Unidade).id)?.direcao;
      expect(vivos('a').map((x) => [x.id, x.direcao]), `briga ${String(semente)}`).toEqual(vivos('a').map((x) => [x.id, frente]));
      conferidas += 1;
    }
    expect(conferidas).toBeGreaterThan(16);
  });
});
