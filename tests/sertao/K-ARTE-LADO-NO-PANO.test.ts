// K-ARTE-LADO-NO-PANO — a cor do bando vai num pano so, do pescoco aos dois ombros e em ponta na frente e nas costas; quem cai a perde.
import type { BufferAttribute, BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { classeDaUnidade } from '../../src/sim/condicao';
import { gameData } from '../../src/sim/data';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import { campoAberto, campoVazio, com, LESTE, soldado } from '../helpers/campo-de-batalha';
import { abrirTela, bytes, recursos } from './apoio';

const TROPA = recursos.filter((r) => r.grupo === 'gente' && r.arquivo.endsWith('.glb') && classeDaUnidade(r.nome, gameData) === 'militar' && r.nome !== 'priest')
  .map((r) => [r.nome, lerGlb(bytes(r.arquivo).buffer as ArrayBuffer, r.id)] as const);
/** `H_CORPO` em tools/sertao/blender/poses.py. */
const PRIMEIRO_OSSO_DO_CAVALO = 18;
type Ponto = readonly [number, number, number];

/** Os pedacos de pano do bando, soldados por posicao. O cavalo fica de fora: o pano dele e outro. */
function panos(g: BufferGeometry): Ponto[][] {
  const [p, marca, dados, ossos] = ['position', 'aMarca', 'aDados', 'aOssos'].map((n) => g.getAttribute(n)) as [BufferAttribute, BufferAttribute, BufferAttribute, BufferAttribute];
  const pai = new Map<string, string>(); const onde = new Map<string, Ponto>();
  const raiz = (k: string): string => { let r = k; while (pai.get(r) !== r) r = pai.get(r)!; return r; };
  for (let i = 0; i < g.index!.count; i += 3) {
    const v = [0, 1, 2].map((k) => g.index!.getX(i + k));
    if (marca.getY(v[0]!) < 0.5 || dados.getY(v[0]!) > 0.5 || ossos.getX(v[0]!) >= PRIMEIRO_OSSO_DO_CAVALO) continue;
    const ks = v.map((k) => {
      const q: Ponto = [p.getX(k), p.getY(k), p.getZ(k)]; const chave = q.map((n) => n.toFixed(3)).join();
      if (!pai.has(chave)) { pai.set(chave, chave); onde.set(chave, q); }
      return chave;
    });
    pai.set(raiz(ks[1]!), raiz(ks[0]!)); pai.set(raiz(ks[2]!), raiz(ks[0]!));
  }
  const juntos = new Map<string, Ponto[]>();
  for (const k of pai.keys()) { const r = raiz(k); juntos.set(r, [...(juntos.get(r) ?? []), onde.get(k)!]); }
  return [...juntos.values()];
}

describe('K-ARTE-LADO-NO-PANO', () => {
  it('nenhum combatente tem bola no ombro: um pano so cobre os dois ombros e cai em ponta na frente e nas costas', () => {
    expect(TROPA.length).toBeGreaterThanOrEqual(14);
    const ruins: string[] = [];
    for (const [id, m] of TROPA) m.niveis.forEach((g, n) => {
      const noOmbro = (q: Ponto, x: number): boolean => q[0] * x > 0.13 && q[1] > 0.61 && q[1] < 0.76;
      const todos = panos(g);
      // a bola: um pedaco que mora inteiro num ombro so. A faixa que cruza o peito passa pelo ombro e desce ate o outro lado
      const bolas = todos.filter((c) => [1, -1].some((x) => c.every((q) => q[0] * x > 0.04 && q[1] > 0.6)));
      const doOmbro = todos.filter((c) => c.some((q) => noOmbro(q, 1)) && c.some((q) => noOmbro(q, -1)));
      const um = bolas.length === 0 && doOmbro.length === 1;
      const ponta = (lado: number): boolean => doOmbro[0]!.some((q) => q[2] * lado > 0.08 && q[1] < 0.61);
      if (!um || !ponta(1) || !ponta(-1)) ruins.push(`${id} nivel ${String(n)}: ${String(bolas.length)} bolas, ${String(doOmbro.length)} panos de ombro a ombro`);
    });
    expect(ruins).toEqual([]);
  });

  it('quem cai acende, e depois escurece e apaga a cor do bando', () => {
    const base = campoVazio(); const canto = campoAberto(base, 28, 14);
    let s = step(com(base, soldado('a', 'militia', 0, canto.gx + 4, canto.gy + 7, LESTE)), []);
    const t = abrirTela(0, canto.gx + 4, canto.gy + 7);
    t.passo(s);
    const corpo = t.mundo.gente.vivos.get('a')!;
    expect(corpo.clarao).toBeGreaterThanOrEqual(0);
    const { a: _a, ...resto } = s.unidades.porId;
    s = { ...s, tick: s.tick + 1, events: [{ type: 'unit-killed', unidade: 'a', tipo: 'militia', lado: 0 } as GameState['events'][number]], unidades: { ...s.unidades, porId: resto, ordem: s.unidades.ordem.filter((id) => id !== 'a') } };
    const vistos: number[] = [];
    for (let i = 0; i < 25; i += 1) { t.passo(s); vistos.push(corpo.clarao); s = { ...s, tick: s.tick + 1 }; }
    expect(vistos[0]).toBeGreaterThan(0);
    expect(vistos.at(-1)).toBeLessThanOrEqual(-0.9);
    for (let i = 1; i < vistos.length; i += 1) expect(vistos[i]).toBeLessThanOrEqual(vistos[i - 1]!);
  });
});
