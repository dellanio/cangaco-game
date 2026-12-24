/**
 * K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA (BUILD_PLAN.md, Fase K) — a diagonal pede as duas quinas livres, em todo passo, e nao so na rota do A*.
 * O defeito: indo acudir, um cabra passou entre duas arvores e ficou preso num bolso cercado, e a tropa inteira esperou por ele.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { comPassoComecadoTerminado, sistemaDoEmpurrao } from '../src/sim/colisao';
import { passoAndavel, passoNovoAndavel, tileAndavel } from '../src/sim/pathfinding';
import type { TileDeGrid } from '../src/sim/estradas';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { dodgeDe } from '../src/sim/systems/marcha';
import { semContorno } from '../src/sim/units/movimento';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado } from './helpers/campo-de-batalha';
import { umaVez } from './helpers/uma-vez';

const base = campoVazio();
const canto = campoAberto(base, 26, 18);
const em = (x: number, y: number): TileDeGrid => ({ gx: canto.gx + x, gy: canto.gy + y });
const chave = (t: TileDeGrid): string => `${t.gx},${t.gy}`;
const comArvores = (s: GameState, ...ts: readonly TileDeGrid[]): GameState => ({
  ...s, recursos: { ...s.recursos, ...Object.fromEntries(ts.map((t) => [chave(t), { tipo: 'tree', quantidade: 4 }])) },
});
const homem = (id: string, x: number, y: number, lado = 0, direcao = LESTE): Unidade => { const t = em(x, y); return soldado(id, 'militia', lado, t.gx, t.gy, direcao); };
const u = (s: GameState, id: string): Unidade => s.unidades.porId[id] as Unidade;

/** Quem mudou de celula na diagonal com alguma quina fechada, de um passo do jogo para o outro. */
function cortes(antes: GameState, depois: GameState): string[] {
  const ruins: string[] = [];
  for (const id of depois.unidades.ordem) {
    const a = antes.unidades.porId[id]; const d = depois.unidades.porId[id];
    if (a === undefined || d === undefined || a.gx === d.gx || a.gy === d.gy) continue;
    if (![{ gx: d.gx, gy: a.gy }, { gx: a.gx, gy: d.gy }].every((q) => tileAndavel(depois, q, 'livre', gameData))) ruins.push(`${depois.tick}: ${id} ${a.fsm} ${a.gx},${a.gy} -> ${d.gx},${d.gy}`);
  }
  return ruins;
}

describe('K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA', () => {
  it('a pergunta do passo novo: reto como antes, diagonal so com as duas quinas livres', () => {
    const aqui = em(5, 5);
    expect(passoNovoAndavel(base, aqui, em(6, 5), 'livre', gameData)).toBe(true);
    expect(passoNovoAndavel(base, aqui, em(6, 6), 'livre', gameData)).toBe(true);
    for (const quina of [em(6, 5), em(5, 6)]) {
      const s = comArvores(base, quina);
      expect(passoAndavel(s, aqui, em(6, 6), 'livre', gameData)).toBe(true); // o passo ja comecado se termina
      expect(passoNovoAndavel(s, aqui, em(6, 6), 'livre', gameData), chave(quina)).toBe(false);
      expect(passoNovoAndavel(s, em(6, 6), aqui, 'livre', gameData), `volta, ${chave(quina)}`).toBe(false);
    }
    expect(passoNovoAndavel(comArvores(base, em(6, 5)), aqui, em(6, 5), 'livre', gameData)).toBe(false);
  });

  it('o desvio de quem esta preso atras de outro nao sai pela quina', () => {
    const preso = homem('a', 5, 5);
    const bolso = [em(5, 4), em(6, 5), em(5, 6), em(4, 5)];
    expect(semContorno(com(comArvores(base, ...bolso), preso), preso, em(9, 9), gameData)).toBe(true);
    // uma arvore a menos: ha saida reta, e o contorno existe
    expect(semContorno(com(comArvores(base, ...bolso.slice(1)), preso), preso, em(9, 9), gameData)).toBe(false);
  });

  it('o civil empurrado nao da o passo de lado pela quina', () => {
    const civil = (id: string, x: number, y: number, fsmData = {}): Unidade => ({ ...soldado(id, 'serf', 0, em(x, y).gx, em(x, y).gy), fsmData });
    const espera = civil('w', 4, 5, { caminho: [em(5, 5), em(6, 5)], progresso: 0, bloqueado: gameData.movimento.colisaoCivil.ticksEmpurrar });
    const para = (s: GameState): TileDeGrid | undefined => u(sistemaDoEmpurrao(com(s, civil('o', 5, 5), espera), gameData), 'o').fsmData.caminho?.[0];
    expect(para(base)).toEqual(em(5, 4)); // livre: o primeiro vizinho, para o norte
    expect(para(comArvores(base, em(5, 4)))).toEqual(em(6, 5)); // a nordeste corta a quina do norte: vai para leste
  });

  it('o civil que termina o passo e emenda a rota nova nao corta quina na emenda', () => {
    const indo = (caminho: readonly TileDeGrid[], progresso: number): Unidade => ({ ...soldado('o', 'serf', 0, em(5, 5).gx, em(5, 5).gy), fsm: 'indo_buscar', fsmData: { caminho, progresso } });
    const antes = indo([em(6, 5), em(7, 5)], 3);
    const emenda = (s: GameState): readonly TileDeGrid[] | undefined => u(comPassoComecadoTerminado(com(s, indo([em(5, 4), em(5, 3)], 0)), antes, gameData), 'o').fsmData.caminho;
    expect(emenda(base)).toEqual([em(6, 5), em(5, 4), em(5, 3)]);
    expect(emenda(comArvores(base, em(6, 4)))).toEqual([em(6, 5), em(5, 5), em(5, 4), em(5, 3)]); // volta pelo caminho que conhece
  });

  it('a investida para diante da quina fechada', () => {
    const NORDESTE = 1;
    const gente = ['a'];
    const correr = (s0: GameState): { s: GameState; ruins: string[] } => {
      let s = step(com(s0, homem('a', 5, 12, 0, NORDESTE)), [{ type: 'StormAttack', unidades: gente }], gameData); const ruins: string[] = [];
      for (let i = 0; i < 120; i += 1) { const antes = s; s = step(s, [], gameData); ruins.push(...cortes(antes, s)); }
      return { s, ruins };
    };
    const livre = correr(base);
    expect(u(livre.s, 'a').gx).toBeGreaterThan(em(7, 0).gx);
    const fechada = correr(comArvores(base, em(7, 11)));
    expect(fechada.ruins).toEqual([]);
    expect([u(fechada.s, 'a').gx, u(fechada.s, 'a').gy]).toEqual([em(6, 11).gx, em(6, 11).gy]);
  });

  it('a troca de lugar da marcha nao atravessa a quina', () => {
    const cena = (s: GameState): GameState => com(s,
      { ...homem('a', 5, 5), fsm: 'marchando', fsmData: { caminho: [em(6, 5), em(7, 5)], progresso: 0, bloqueado: gameData.movimento.ticksDodgeMilitar } },
      { ...homem('b', 6, 5), fsm: 'marchando', fsmData: { caminho: [em(6, 4)], progresso: 0, bloqueado: 1 } },
      { ...homem('c', 6, 4), fsm: 'marchando', fsmData: { caminho: [em(5, 5)], progresso: 0, bloqueado: 1 } });
    const aberta = cena(base);
    expect(dodgeDe(aberta, u(aberta, 'a'), gameData)?.fsmData.caminho?.[0]).toEqual(em(6, 4));
    const fechada = cena(comArvores(base, em(5, 4)));
    expect(dodgeDe(fechada, u(fechada, 'a'), gameData)).toBeNull();
  });

  /** Dois bandos de 16 com um capao de arvores soltas no meio: 700 passos. */
  const luta = umaVez(() => {
    const mata: TileDeGrid[] = [];
    for (let y = 0; y < 18; y += 1) for (let x = 7; x < 19; x += 1) if ((x * 5 + y * 3) % 7 < 2) mata.push(em(x, y));
    const nomes = (l: string): string[] => Array.from({ length: 16 }, (_, i) => `${l}${i}`);
    const A = nomes('a'); const B = nomes('b');
    let s = com(comArvores(base, ...mata), ...A.map((id, i) => homem(id, 1 + (i % 4), 5 + Math.floor(i / 4), 0, LESTE)), ...B.map((id, i) => homem(id, 21 + (i % 4), 5 + Math.floor(i / 4), 1, OESTE)));
    const ruins: string[] = []; let diagonais = 0;
    for (let i = 0; i < 700; i += 1) {
      const antes = s;
      s = step(s, i === 1 ? [{ type: 'AttackUnit', unidades: A, alvo: 'b0', lado: 0 }, { type: 'AttackUnit', unidades: B, alvo: 'a0', lado: 1 }] as never : [], gameData);
      ruins.push(...cortes(antes, s));
      for (const id of s.unidades.ordem) { const a = antes.unidades.porId[id]; const d = u(s, id); if (a !== undefined && a.gx !== d.gx && a.gy !== d.gy) diagonais += 1; }
    }
    return { ruins, diagonais, vivos: s.unidades.ordem.length };
  });
  it('na luta no meio das arvores ninguem corta quina', () => {
    const { ruins, diagonais, vivos } = luta();
    expect(diagonais).toBeGreaterThan(30); // houve passo na diagonal para conferir
    expect(vivos).toBeLessThan(32); // e houve luta
    expect(ruins).toEqual([]);
  });
});
