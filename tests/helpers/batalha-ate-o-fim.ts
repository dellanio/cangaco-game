/**
 * K-COMBATE-FECHO-DA-BATALHA — duas tropas em campo aberto, mandadas uma contra a outra por comando, ate uma acabar.
 *
 * Cada lado tem um capitao que faz o que o jogador faz: a cada `COMPASSO` passos, manda o bando que ficou a toa contra o inimigo
 * mais perto. O vigia conta, por bando, os passos seguidos com ordem de ataque que da para cumprir e sem ninguem andar, golpear,
 * atirar ou recarregar: mais de `TETO_PARADO` e travamento, e a mensagem diz qual bando e por que.
 */
import { gameData } from '../../src/sim/data';
import type { ComandoComLado } from '../../src/sim/commands';
import { classeDaUnidade } from '../../src/sim/condicao';
import { distanciaEmTiles } from '../../src/sim/combate';
import { alcancavelAPe } from '../../src/sim/alcance';
import { grupoDaUnidade } from '../../src/sim/grupos';
import type { GameEvent, GameState, GrupoMilitar, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { campoAberto, campoVazio, com, NORTE, soldado, SUL } from './campo-de-batalha';

export const TETO_PARADO = 200;
const COMPASSO = 50;
const LARGURA = 34;
const FILEIRA = 15;

export interface Fecho {
  readonly passos: number;
  readonly vencedor: number | null;
  readonly vivos: readonly [number, number];
  readonly golpes: number;
  readonly tiros: number;
  readonly recusas: Readonly<Record<string, number>>;
  /** O maior tempo parado com ordem viavel, em passos, e de quem. */
  readonly maisParado: { readonly passos: number; readonly quem: string };
}

/** `porLado` homens de cada lado, os `tipos` em faixas: o primeiro na frente. */
export function tropasFrenteAFrente(porLado: number, tipos: readonly string[]): GameState {
  const base = campoVazio();
  const canto = campoAberto(base, LARGURA, LARGURA);
  const fileiras = Math.ceil(porLado / FILEIRA);
  const meio = canto.gy + LARGURA / 2;
  const gente: Unidade[] = [];
  for (const lado of [0, 1]) {
    for (let i = 0; i < porLado; i += 1) {
      const fila = Math.floor(i / FILEIRA);
      const tipo = tipos[Math.floor((i * tipos.length) / porLado)] as string;
      const gy = lado === 0 ? meio - 6 - fila : meio + 6 + fila;
      gente.push(soldado(`${lado === 0 ? 'a' : 'b'}${String(i).padStart(3, '0')}`, tipo, lado, canto.gx + 9 + (i % FILEIRA), gy, lado === 0 ? SUL : NORTE));
    }
  }
  if (fileiras + 6 > LARGURA / 2) throw new Error('fixture: a tropa nao cabe no campo');
  return com(base, ...gente);
}

const luta = (u: Unidade): boolean => classeDaUnidade(u.tipo, gameData) === 'militar' && u.tipo !== 'priest';
const doLado = (s: GameState, lado: number): Unidade[] =>
  s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u): u is Unidade => u !== undefined && u.lado === lado && luta(u));

function maisPerto(s: GameState, u: Unidade): Unidade | null {
  let melhor: { u: Unidade; d: number } | null = null;
  for (const o of doLado(s, 1 - u.lado)) {
    const d = distanciaEmTiles(u, o);
    if ((melhor === null || d < melhor.d) && alcancavelAPe(s, u, o, gameData)) melhor = { u: o, d };
  }
  return melhor?.u ?? null;
}

/** O que os dois capitaes mandam agora: no comeco, a tropa inteira; depois, so o bando sem ordem e sem briga. */
function ordens(s: GameState, comeco: boolean): ComandoComLado[] {
  if (comeco) {
    return [0, 1].flatMap((lado): ComandoComLado[] => {
      const tropa = doLado(s, lado);
      const alvo = tropa[0] === undefined ? null : maisPerto(s, tropa[0]);
      return alvo === null ? [] : [{ type: 'AttackUnit', unidades: tropa.map((u) => u.id), alvo: alvo.id, lado }];
    });
  }
  return (s.grupos?.lista ?? []).flatMap((g): ComandoComLado[] => {
    const lider = s.unidades.porId[g.membros[0] ?? ''];
    if (g.ordem !== undefined || g.agressores !== undefined || lider === undefined || !luta(lider)) return [];
    const alvo = maisPerto(s, lider);
    return alvo === null ? [] : [{ type: 'AttackUnit', unidades: g.membros, alvo: alvo.id, lado: g.lado }];
  });
}

/** O bando fez alguma coisa neste passo? Andou, golpeou, atirou, ou esta no tempo entre dois golpes. */
function agiu(antes: GameState, s: GameState, g: GrupoMilitar, eventos: readonly GameEvent[]): boolean {
  if (eventos.some((e) => (e.type === 'unit-struck' && g.membros.includes(e.atacante)) || (e.type === 'projectile-fired' && g.membros.includes(e.de)))) return true;
  return g.membros.some((id) => {
    const a = antes.unidades.porId[id];
    const u = s.unidades.porId[id];
    if (a === undefined || u === undefined) return true;
    return a.gx !== u.gx || a.gy !== u.gy || a.fsmData.progresso !== u.fsmData.progresso || a.fsmData.recarga !== u.fsmData.recarga || a.direcao !== u.direcao;
  });
}

function retrato(s: GameState, g: GrupoMilitar): string {
  const alvo = g.ordem?.tipo === 'atacar-unidade' ? s.unidades.porId[g.ordem.alvo] : undefined;
  const homens = g.membros.map((id) => s.unidades.porId[id]).filter((u) => u !== undefined);
  const estados = homens.slice(0, 6).map((u) => `${u.tipo} ${u.fsm}@${u.gx},${u.gy}`).join(' ');
  const longe = alvo === undefined || homens[0] === undefined ? '-' : distanciaEmTiles(homens[0], alvo).toFixed(1);
  return `bando ${g.id} (${g.classe}, lado ${g.lado}, ${g.membros.length} homens), alvo ${alvo?.id ?? '-'} a ${longe} tiles: ${estados}`;
}

const viavel = (s: GameState, g: GrupoMilitar): boolean => {
  const alvo = g.ordem?.tipo === 'atacar-unidade' ? s.unidades.porId[g.ordem.alvo] : undefined;
  const lider = s.unidades.porId[g.membros[0] ?? ''];
  return alvo !== undefined && lider !== undefined && alvo.lado !== g.lado && alcancavelAPe(s, lider, alvo, gameData);
};

export function lutarAteOFim(inicial: GameState, teto: number): Fecho {
  let s = inicial;
  const parados = new Map<string, number>();
  const recusas: Record<string, number> = {};
  let maisParado = { passos: 0, quem: '' };
  let golpes = 0;
  let tiros = 0;
  let t = 0;
  // o primeiro passo forma os bandos; a ordem dos dois lados vem no segundo
  s = step(s, [], gameData);
  for (; t < teto && doLado(s, 0).length > 0 && doLado(s, 1).length > 0; t += 1) {
    const antes = s;
    s = step(s, t === 0 ? ordens(s, true) : t % COMPASSO === 0 ? ordens(s, false) : [], gameData);
    for (const e of s.events) {
      if (e.type === 'unit-struck') golpes += 1;
      if (e.type === 'projectile-fired') tiros += 1;
      if (e.type === 'command-rejected') recusas[e.motivo] = (recusas[e.motivo] ?? 0) + 1;
    }
    for (const g of s.grupos?.lista ?? []) {
      const n = viavel(s, g) && !agiu(antes, s, g, s.events) ? (parados.get(g.id) ?? 0) + 1 : 0;
      parados.set(g.id, n);
      if (n > maisParado.passos) maisParado = { passos: n, quem: `passo ${t}: ${retrato(s, g)}` };
      if (n > TETO_PARADO) throw new Error(`travado ha ${n} passos com ordem que da para cumprir. ${maisParado.quem}`);
    }
  }
  const vivos: [number, number] = [doLado(s, 0).length, doLado(s, 1).length];
  return { passos: t, vencedor: vivos[0] === 0 ? (vivos[1] === 0 ? null : 1) : vivos[1] === 0 ? 0 : null, vivos, golpes, tiros, recusas, maisParado };
}

/** Todo soldado vivo esta em um bando, e so em um. */
export const semBando = (s: GameState): string[] =>
  s.unidades.ordem.filter((id) => classeDaUnidade(s.unidades.porId[id]?.tipo ?? '', gameData) === 'militar' && grupoDaUnidade(s, id) === null);

/** Os tipos da tropa misturada, da frente para tras: lanca e escudo, espada, tiro, cavalo. */
export const MISTURADA = ['pikeman', 'axe_fighter', 'sword_fighter', 'militia', 'bowman', 'crossbowman', 'scout', 'knight'] as const;
