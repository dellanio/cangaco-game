/**
 * K-MOVIMENTO-RODA-FECHADA (BUILD_PLAN.md) — tres ou mais militares, cada um no fim do passo para a celula do outro, entram juntos. Antes, cada
 * um via o da frente "saindo" e esperava para sempre, e nem ordem nova os soltava.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { custoDoPassoDaUnidade } from '../src/sim/carga';
import type { TileDeGrid } from '../src/sim/estradas';
import { LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, eventosDe, soldado } from './helpers/campo-de-batalha';
import { gravarEvidencia } from './helpers/evidence';
import { sobrepostos } from './helpers/militares';

const evidencia: Record<string, unknown> = {};
afterAll(() => gravarEvidencia('K-MOVIMENTO-RODA-FECHADA', evidencia));

const LADO_DO_INIMIGO = 1;
const vazio = campoVazio();
const canto = campoAberto(vazio, 24, 24);
/** Uma celula do campo livre, contada do canto dele. */
const em = (x: number, y: number): TileDeGrid => ({ gx: canto.gx + x, gy: canto.gy + y });
const TRES = [em(11, 11), em(12, 11), em(12, 12)];
const QUATRO = [em(11, 11), em(12, 11), em(12, 12), em(11, 12)];
const lugar = (s: GameState, id: string): string => `${s.unidades.porId[id]?.gx},${s.unidades.porId[id]?.gy}`;
const chave = (t: TileDeGrid): string => `${t.gx},${t.gy}`;

/** Cada soldado e um bando: assim o bando nao os rearruma no meio do teste. */
const comBandos = (s: GameState): GameState => ({
  ...s,
  grupos: {
    lista: s.unidades.ordem.map((id, i) => ({ id: `g${i + 1}`, lado: s.unidades.porId[id]?.lado ?? 0, classe: 'corpoACorpo' as const, membros: [id], colunas: 1, direcao: 4 })),
    proximo: s.unidades.ordem.length + 1,
  },
});

/** Quem esta em `tiles[i]` vai para `tiles[i + 1]`, e o ultimo para o primeiro. `falta`: quantos passos cada um ainda tem de andar. */
function roda(tiles: readonly TileDeGrid[], fsmData: (i: number) => Partial<Unidade['fsmData']>, fsm = 'marchando', falta: readonly number[] = [], tipo = 'militia'): Unidade[] {
  return tiles.map((t, i) => {
    const proximo = tiles[(i + 1) % tiles.length] as TileDeGrid;
    const u = soldado(`m${i + 1}`, tipo, LADO_DO_JOGADOR, t.gx, t.gy);
    return { ...u, fsm, fsmData: { ...fsmData(i), caminho: [proximo], progresso: custoDoPassoDaUnidade(vazio, u, proximo, gameData) - 1 - (falta[i] ?? 0) } } as Unidade;
  });
}
const LONGE = [em(20, 11), em(20, 20), em(3, 3), em(3, 20)];
const marchando = (i: number): Partial<Unidade['fsmData']> => ({ alvoTile: LONGE[i] as TileDeGrid, replanejar: true });

/** Anda ate `ate`, sem nunca deixar dois no mesmo tile, e diz em que passo cada um trocou de celula pela primeira vez. */
function correr(s0: GameState, ate: number): { readonly s: GameState; readonly mudou: Record<string, number> } {
  let s = s0;
  const mudou: Record<string, number> = {};
  const sobras: string[] = [];
  while (s.tick < s0.tick + ate) {
    s = step(s, [], gameData);
    sobras.push(...sobrepostos(s));
    for (const id of s.unidades.ordem) if (mudou[id] === undefined && lugar(s, id) !== lugar(s0, id)) mudou[id] = s.tick - s0.tick;
  }
  expect(sobras).toEqual([]);
  return { s, mudou };
}

describe('K-MOVIMENTO-RODA-FECHADA', () => {
  it('aceite 1: a roda de tres e a de quatro giram juntas, e cada um segue ate onde ia', () => {
    for (const [nome, tiles] of [['tres', TRES], ['quatro', QUATRO]] as const) {
      const s0 = comBandos(com(vazio, ...roda(tiles, marchando)));
      const umPasso = step(s0, [], gameData);
      expect(tiles.map((_, i) => lugar(umPasso, `m${i + 1}`)), nome).toEqual(tiles.map((_, i) => chave(tiles[(i + 1) % tiles.length] as TileDeGrid)));
      const { s } = correr(s0, 260);
      expect(tiles.map((_, i) => lugar(s, `m${i + 1}`)), nome).toEqual(tiles.map((_, i) => chave(LONGE[i] as TileDeGrid)));
      evidencia[nome] = { chegaram: tiles.map((_, i) => lugar(s, `m${i + 1}`)) };
    }
  });

  it('aceite 1: vale para quem vai lutar e para quem vai atacar predio', () => {
    const inimigo = soldado('alvo', 'militia', LADO_DO_INIMIGO, em(22, 22).gx, em(22, 22).gy);
    const lutar = comBandos(com(vazio, inimigo, ...roda(TRES, () => ({ alvoUnidade: 'alvo', alvoTile: em(22, 22) }), 'indo_lutar')));
    const predio = vazio.predios.ordem[0] as string;
    const deles: GameState = { ...vazio, predios: { ...vazio.predios, porId: { ...vazio.predios.porId, [predio]: { ...(vazio.predios.porId[predio] as GameState['predios']['porId'][string]), lado: LADO_DO_INIMIGO } } } };
    const atacar = comBandos(com(deles, ...roda(TRES, () => ({ alvo: predio }), 'indo_atacar')));
    for (const [nome, s0] of [['lutar', lutar], ['atacar', atacar]] as const) {
      const s = step(s0, [], gameData);
      expect(TRES.map((_, i) => lugar(s, `m${i + 1}`)), nome).toEqual([chave(em(12, 11)), chave(em(12, 12)), chave(em(11, 11))]);
    }
  });

  it('aceite 2: a roda que nasce em jogo, com o alvo morto no meio do passo do primeiro, termina com os tres no destino', () => {
    const [f, s1, s2] = [em(12, 12), em(11, 12), em(11, 11)];
    const atras = (id: string, t: TileDeGrid, para: TileDeGrid): Unidade => ({
      ...soldado(id, 'militia', LADO_DO_JOGADOR, t.gx, t.gy), fsm: 'indo_lutar', fsmData: { alvoUnidade: 'alvo', alvoTile: em(20, 12), caminho: [para, em(13, 13)], progresso: 0 },
    });
    const daFrente: Unidade = { ...soldado('frente', 'militia', LADO_DO_JOGADOR, f.gx, f.gy), fsm: 'indo_lutar', fsmData: { alvoUnidade: 'alvo', alvoTile: em(20, 12), caminho: [em(13, 13), em(14, 13)], progresso: 2 } };
    const alvo: Unidade = { ...soldado('alvo', 'militia', LADO_DO_INIMIGO, em(20, 12).gx, em(20, 12).gy), hp: 1 };
    const quemMata: Unidade = { ...soldado('mata', 'militia', LADO_DO_JOGADOR, em(21, 12).gx, em(21, 12).gy), fsm: 'lutando', fsmData: { alvoUnidade: 'alvo', recarga: 1 } };
    const montado = com(vazio, atras('segundo', s1, f), atras('terceiro', s2, s1), quemMata, daFrente, alvo);
    // o golpe e sorteado: a primeira semente em que ele acerta logo no primeiro passo
    let s: GameState | null = null;
    for (let semente = 1; semente <= 60 && s === null; semente += 1) {
      const depois = step(comBandos({ ...montado, rng: { seed: semente, cursor: 0 } } as GameState), [], gameData);
      if (eventosDe(depois.events, 'unit-killed').some((e) => e.unidade === 'alvo')) s = depois;
    }
    if (s === null) throw new Error('fixture: nenhuma semente mata o alvo no primeiro passo');
    const destino = em(3, 3);
    s = step(s, [{ type: 'MoveUnits', unidades: ['frente', 'segundo', 'terceiro'], destino }], gameData);
    const { s: fim, mudou } = correr(s, 260);
    evidencia['em jogo'] = { mudou, fim: ['frente', 'segundo', 'terceiro'].map((id) => `${lugar(fim, id)} ${fim.unidades.porId[id]?.fsm}`) };
    for (const id of ['frente', 'segundo', 'terceiro']) {
      const u = fim.unidades.porId[id] as Unidade;
      expect(u.fsm, id).toBe('ocioso');
      expect(Math.max(Math.abs(u.gx - destino.gx), Math.abs(u.gy - destino.gy)), id).toBeLessThanOrEqual(2);
    }
  });

  it('aceite 3: quem ainda anda dentro da roda anda o passo inteiro antes, e os tres entram no mesmo passo', () => {
    const { mudou } = correr(comBandos(com(vazio, ...roda(TRES, marchando, 'marchando', [0, 3, 1]))), 12);
    expect(mudou).toEqual({ m1: 4, m2: 4, m3: 4 });
  });

  it('aceite 4: fila que termina em parado nao gira, nem roda com inimigo no meio', () => {
    const [a, b] = roda(TRES, marchando);
    const parado = soldado('m3', 'militia', LADO_DO_JOGADOR, em(12, 12).gx, em(12, 12).gy);
    const fila = step(comBandos(com(vazio, a as Unidade, b as Unidade, parado)), [], gameData);
    expect(TRES.map((_, i) => lugar(fila, `m${i + 1}`))).toEqual(TRES.map(chave));
    // os de tiro nao param a marcha para brigar com o encostado: a roda dura o passo inteiro
    const deTiro = roda(TRES, marchando, 'marchando', [], 'bowman');
    const misturada = deTiro.map((u, i) => (i === 1 ? { ...u, lado: LADO_DO_INIMIGO } : u));
    const s = step(comBandos(com(vazio, ...misturada)), [], gameData);
    expect(TRES.map((_, i) => lugar(s, `m${i + 1}`))).toEqual(TRES.map(chave));
  });
});
