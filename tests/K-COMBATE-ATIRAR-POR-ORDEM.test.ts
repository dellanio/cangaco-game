/**
 * K-COMBATE-ATIRAR-POR-ORDEM — `AttackUnit` com quem atira: anda ate alcancar, para, vira, atira e acompanha o recuo.
 * Aceite no BUILD_PLAN.md (Fase K, bloco B2).
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { distanciaEmTiles, noAlcance, noArco } from '../src/sim/combate';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { carregar, salvar } from '../src/sim/save';
import type { GameState, GrupoMilitar, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, eventosDe, LESTE, NORTE, OESTE, soldado, SUL } from './helpers/campo-de-batalha';
import { gravarEvidencia } from './helpers/evidence';

const A = gameData.combate.aDistancia;
const min = A.alcanceMinimo_tiles;
const max = A.alcanceMaximo_tiles;
const base = campoVazio();
const canto = campoAberto(base, 30, 9);
/** O tile (dx, dy) do campo aberto. */
const em = (dx: number, dy = 4): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const arqueiro = (id: string, dx: number, dy = 4, direcao = NORTE, tipo = 'bowman'): Unidade => soldado(id, tipo, 0, em(dx, dy).gx, em(dx, dy).gy, direcao);
/** O alvo aguenta muito: quem se mede e o atirador. */
const alvoEm = (dx: number, dy = 4, extra: Partial<Unidade> = {}): Unidade => ({ ...soldado('alvo', 'militia', 1, em(dx, dy).gx, em(dx, dy).gy, OESTE), hp: 999, ...extra });
const u = (s: GameState, id: string): Unidade => s.unidades.porId[id] as Unidade;
const atacar = (unidades: readonly string[], alvo = 'alvo'): Command => ({ type: 'AttackUnit', unidades, alvo });
/** Os bandos que cumprem uma ordem. */
const comOrdem = (s: GameState): readonly GrupoMilitar[] => (s.grupos?.lista ?? []).filter((g) => g.ordem !== undefined);
const conferir = gameData.combate.grupo.ticksParaConferirAOrdem;

interface Corrida { readonly s: GameState; readonly tiros: number; readonly primeiroTiro: number | null; readonly menorDistancia: number }

/** `ticks` passos; mede os tiros de `id` e a menor distancia dele ao alvo. `mexer` muda o estado entre os passos. */
function correr(inicio: GameState, comandos: readonly Command[], ticks: number, id = 'arq', mexer: (s: GameState, t: number) => GameState = (s) => s): Corrida {
  let s = step(inicio, comandos, gameData);
  let tiros = 0;
  let primeiroTiro: number | null = null;
  let menorDistancia = Number.POSITIVE_INFINITY;
  const olhar = (t: number): void => {
    const n = eventosDe(s.events, 'projectile-fired').filter((e) => e.de === id).length;
    tiros += n;
    if (n > 0 && primeiroTiro === null) primeiroTiro = t;
    if (u(s, 'alvo') !== undefined && u(s, id) !== undefined) menorDistancia = Math.min(menorDistancia, distanciaEmTiles(u(s, id), u(s, 'alvo')));
  };
  olhar(0);
  for (let t = 1; t < ticks; t += 1) {
    s = step(mexer(s, t), [], gameData);
    olhar(t);
  }
  return { s, tiros, primeiroTiro, menorDistancia };
}

describe('K-COMBATE-ATIRAR-POR-ORDEM — um atirador', () => {
  it.each([
    ['abaixo do minimo', min - 1, false], ['no minimo', min, true], ['no meio', 7, true], ['no maximo', max, true],
  ])('%s, a %i tiles e de costas: vira sem sair do lugar, e so atira se alcanca', (_nome, distancia, atira) => {
    const s0 = com(base, arqueiro('arq', 2, 4, OESTE), alvoEm(2 + distancia));
    const r = correr(s0, [atacar(['arq'])], 60);
    expect([u(r.s, 'arq').gx, u(r.s, 'arq').gy]).toEqual([em(2).gx, em(2).gy]);
    expect(u(r.s, 'arq').direcao).toBe(LESTE);
    expect(r.tiros > 0).toBe(atira);
  });

  it('acima do maximo: anda ate o primeiro tile que alcanca, para, vira e atira; nunca chega perto do minimo', () => {
    const s0 = com(base, arqueiro('arq', 1, 4, NORTE), alvoEm(24));
    const r = correr(s0, [atacar(['arq'])], 160);
    const d = distanciaEmTiles(u(r.s, 'arq'), u(r.s, 'alvo'));
    expect(d).toBeLessThanOrEqual(max);
    expect(d).toBeGreaterThan(max - 1.5);
    expect(noArco(u(r.s, 'arq'), u(r.s, 'alvo'))).toBe(true);
    expect(r.tiros).toBeGreaterThan(1);
    expect(r.menorDistancia).toBeGreaterThanOrEqual(min);
    gravarEvidencia('K-COMBATE-ATIRAR-POR-ORDEM', { distanciaFinal: d, primeiroTiro: r.primeiroTiro, tiros: r.tiros, menorDistancia: r.menorDistancia });
  });

  it('o alvo recua: a tropa acompanha e volta a parar ao alcance', () => {
    const s0 = com(base, arqueiro('arq', 1, 4, LESTE), alvoEm(10));
    // o alvo foge para o fim do campo, andando de verdade
    let s = step(s0, [atacar(['arq'])], gameData);
    s = step(s, [{ type: 'MoveUnits', unidades: ['alvo'], destino: em(28), lado: 1 }], gameData);
    let longe = false;
    let r = 0;
    for (let t = 0; t < 400; t += 1) {
      s = step(s, [], gameData);
      if (!noAlcance(u(s, 'arq'), u(s, 'alvo'))) longe = true;
      else if (longe) r += eventosDe(s.events, 'projectile-fired').length;
    }
    expect(longe, 'o alvo saiu do alcance no meio do caminho').toBe(true);
    expect(noAlcance(u(s, 'arq'), u(s, 'alvo'))).toBe(true);
    expect(u(s, 'arq').gx).toBeGreaterThan(em(1).gx);
    expect(r, 'voltou a atirar depois de acompanhar').toBeGreaterThan(0);
  });

  it('o alvo vem ao encontro: o atirador para onde alcanca, e nao segue ate o lugar marcado', () => {
    const s0 = com(base, arqueiro('arq', 1, 4, LESTE), alvoEm(28));
    let s = step(s0, [atacar(['arq'])], gameData);
    s = step(s, [{ type: 'MoveUnits', unidades: ['alvo'], destino: em(12), lado: 1 }], gameData);
    let parouEm: number | null = null;
    for (let t = 0; t < 200 && parouEm === null; t += 1) {
      s = step(s, [], gameData);
      if (u(s, 'arq').fsm === 'atirando') parouEm = u(s, 'arq').gx - canto.gx;
    }
    expect(parouEm).not.toBeNull();
    expect(parouEm as number).toBeLessThan(28 - max);
    expect(noAlcance(u(s, 'arq'), u(s, 'alvo'))).toBe(true);
  });

  it.each<[string, (s: GameState) => GameState]>([
    ['morre', (s) => ({ ...s, unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => id !== 'alvo')), ordem: s.unidades.ordem.filter((id) => id !== 'alvo') } })],
    ['vira aliado', (s) => ({ ...s, times: { '0': 0, '1': 0 } })],
  ])('o alvo %s no meio da marcha: a ordem acaba e a tropa fica onde esta', (_nome, mudar) => {
    let s = step(com(base, arqueiro('arq', 1, 4, NORTE), alvoEm(28)), [atacar(['arq'])], gameData);
    for (let t = 0; t < 12; t += 1) s = step(s, [], gameData);
    expect(u(s, 'arq').fsm).toBe('marchando');
    const onde = u(s, 'arq').gx;
    s = mudar(s);
    for (let t = 0; t < 30; t += 1) s = step(s, [], gameData);
    expect(u(s, 'arq').fsm).toBe('ocioso');
    expect(u(s, 'arq').gx - onde).toBeLessThanOrEqual(1);
    expect(comOrdem(s)).toEqual([]);
  });

  it('o alvo sai da vista do jogador: a tropa segue o alvo ja escolhido', () => {
    // com `descoberto`, a nevoa vale: o alvo a 27 tiles so e visto pelo vigia encostado nele
    const cheio: GameState = { ...base, descoberto: { '0': Array<number>(Math.ceil(gameData.mapa.largura * gameData.mapa.altura / 32)).fill(0) } };
    let s = step(com(cheio, arqueiro('arq', 1, 4, NORTE), alvoEm(28), arqueiro('vigia', 22, 4, OESTE)), [atacar(['arq'])], gameData);
    expect(eventosDe(s.events, 'command-rejected')).toEqual([]);
    expect(comOrdem(s)).toHaveLength(1);
    s = { ...s, unidades: { porId: { arq: u(s, 'arq'), alvo: u(s, 'alvo') }, ordem: ['arq', 'alvo'] } };
    const onde = u(s, 'arq').gx;
    for (let t = 0; t < conferir * 3; t += 1) s = step(s, [], gameData);
    expect(comOrdem(s)).toHaveLength(1);
    expect(u(s, 'arq').gx).toBeGreaterThan(onde);
  });

  it('a ordem nova tira o homem do bando: ele marcha para onde mandaram', () => {
    let s = step(com(base, arqueiro('arq', 1, 4, NORTE), arqueiro('outro', 1, 6, NORTE), alvoEm(28)), [atacar(['arq', 'outro'])], gameData);
    s = step(s, [{ type: 'MoveUnits', unidades: ['arq'], destino: em(1, 1) }], gameData);
    expect(comOrdem(s).filter((g) => g.ordem?.tipo === 'atacar-unidade').map((g) => g.membros)).toEqual([['outro']]);
    for (let t = 0; t < 40; t += 1) s = step(s, [], gameData);
    expect([u(s, 'arq').gx, u(s, 'arq').gy]).toEqual([em(1, 1).gx, em(1, 1).gy]);
    expect(u(s, 'outro').gx).toBeGreaterThan(em(1).gx);
  });
});

describe('K-COMBATE-ATIRAR-POR-ORDEM — o bando', () => {
  const nove = (): Unidade[] => Array.from({ length: 9 }, (_, i) => arqueiro(`a${i}`, 1 + (i % 3), 3 + Math.floor(i / 3), SUL));

  it('nove homens tomam posicao em fileiras, virados para o alvo, e a frente atira', () => {
    let s = step(com(base, ...nove(), alvoEm(26)), [atacar(nove().map((x) => x.id))], gameData);
    const quemAtirou = new Set<string>();
    for (let t = 0; t < 260; t += 1) {
      s = step(s, [], gameData);
      for (const e of eventosDe(s.events, 'projectile-fired')) quemAtirou.add(e.de);
    }
    const homens = nove().map((x) => u(s, x.id));
    expect(new Set(homens.map((h) => `${h.gx},${h.gy}`)).size, 'cada um no seu tile').toBe(9);
    expect(homens.every((h) => h.fsm !== 'marchando')).toBe(true);
    expect(homens.every((h) => noArco(h, u(s, 'alvo')))).toBe(true);
    expect(quemAtirou.size).toBeGreaterThanOrEqual(3);
    expect(Math.min(...homens.map((h) => distanciaEmTiles(h, u(s, 'alvo'))))).toBeGreaterThanOrEqual(min);
  });

  it('a lista mista nao e recusada: o corpo a corpo vai ao alvo e o atirador para ao alcance', () => {
    const s0 = com(base, { ...soldado('cabra', 'militia', 0, em(1, 2).gx, em(1, 2).gy), hp: 999 }, arqueiro('arq', 1), alvoEm(22));
    const r = correr(s0, [atacar(['cabra', 'arq'])], 220);
    expect(u(r.s, 'cabra').fsm).toBe('lutando');
    expect(noAlcance(u(r.s, 'arq'), u(r.s, 'alvo'))).toBe(true);
    expect(r.tiros).toBeGreaterThan(0);
  });

  it('sem caminho ate o alcance: a ordem so de atiradores e recusada com o motivo, e a tropa nao se mexe', () => {
    // o atirador fechado por agua dos quatro lados e nas quinas: dali nao se vai a lugar nenhum
    const preso = arqueiro('arq', 3);
    const cerco = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const)).filter(([dx, dy]) => dx !== 0 || dy !== 0);
    const linhas = [...gameData.mapa.linhas];
    const agua = Object.entries(gameData.mapa.legenda).find(([, tipo]) => tipo === 'agua')?.[0] as string;
    for (const [dx, dy] of cerco) {
      const y = preso.gy + dy;
      const x = preso.gx + dx;
      linhas[y] = `${(linhas[y] as string).slice(0, x)}${agua}${(linhas[y] as string).slice(x + 1)}`;
    }
    const ilhado = { ...gameData, mapa: { ...gameData.mapa, linhas } };
    const s0 = com(base, preso, alvoEm(28));
    const r = step(s0, [atacar(['arq'])], ilhado);
    expect(eventosDe(r.events, 'command-rejected')).toMatchObject([{ command: 'AttackUnit', motivo: 'sem-caminho' }]);
    expect(comOrdem(r)).toEqual([]);
    expect(u(r, 'arq')).toMatchObject({ gx: preso.gx, gy: preso.gy, fsm: 'ocioso' });
    // o mesmo atirador, sem a agua em volta, vai
    expect(eventosDe(step(s0, [atacar(['arq'])], gameData).events, 'command-rejected')).toEqual([]);
  });

  it('a mesma partida da o mesmo hash, e salvar no meio nao muda nada', () => {
    const jogar = (salvarNo: number | null): string => {
      let s = step(com(base, ...nove(), alvoEm(26)), [atacar(nove().map((x) => x.id))], gameData);
      for (let t = 0; t < 120; t += 1) {
        if (t === salvarNo) s = carregar(salvar(s));
        s = step(s, [], gameData);
      }
      return hashDoEstado(s);
    };
    const direto = jogar(null);
    expect(jogar(null)).toBe(direto);
    expect(jogar(37)).toBe(direto);
  });
});
