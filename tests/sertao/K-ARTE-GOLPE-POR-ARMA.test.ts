// K-ARTE-GOLPE-POR-ARMA — cada arma deixa a marca dela, quem apanha e empurrado, e o corpo fica sobre terra revolvida.
import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { JEITO } from '../../src/three/sertao/efeitos/particulas';
import { marcaDoGolpe } from '../../src/three/sertao/efeitos/golpes';
import { diametroNaTela, MIUDO_ENTRE, RECEITA } from '../../src/three/sertao/efeitos/receitas';
import { andar, nascer } from '../../src/three/sertao/gente/corpo';
import type { Gesto } from '../../src/three/sertao/gente/gesto';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { abrirTela, acervoDoDisco } from './apoio';
import type { Tela } from './apoio';

describe('K-ARTE-GOLPE-POR-ARMA a marca de cada arma', () => {
  it.each([
    ['facao', 'corpo', 'lamina', 'talho'], ['cavaleiro', 'corpo', 'monta', 'talho'], ['haste', 'corpo', 'haste', 'estocada'],
    ['tiro', 'virote', 'besta', 'pancada'], ['flecha', 'flecha', 'arco', 'pedrada'], ['pedra da funda', 'funda', 'funda', 'pedrada'], ['pedra da torre', 'pedra', null, 'pedrada'],
    ['quem bateu ja saiu da vista', 'corpo', null, 'talho'],
  ] as const)('%s', (_nome, arma, jeito, marca) => { expect(marcaDoGolpe(arma, jeito)).toBe(marca); });

  it('as formas sao diferentes entre si e da do erro, e se veem em todo zoom em que aparecem', () => {
    // K-ARTE-IMPACTO-POR-ARMA: bala e pedra deixam de repetir a estrela do clarao
    const { talho, estocada, pancada, pedrada, erro, clarao } = RECEITA;
    expect(new Set([talho, estocada, pancada, pedrada, erro, clarao].map((r) => r.jeito)).size).toBe(6);
    expect([pancada.jeito, pedrada.jeito]).toEqual([JEITO.jato, JEITO.quebra]);
    for (const r of [talho, estocada, pancada, pedrada]) {
      expect(diametroNaTela(r, 44)).toBeGreaterThanOrEqual(14);
      expect(diametroNaTela(r, MIUDO_ENTRE[1])).toBeGreaterThanOrEqual(10);
    }
    expect(diametroNaTela(pedrada, 44)).toBeLessThan(diametroNaTela(pancada, 44) * 0.85);
  });
});

describe('K-ARTE-GOLPE-POR-ARMA quem apanha sente', () => {
  const clipes = acervoDoDisco().poses.pe.clipes;
  const luta: Gesto = { clipe: 'atacar', recarga: 5, x: 10.5, z: 10.5, giro: 0, carga: null, ferramenta: true };
  const deitado = Math.sin((52 * Math.PI) / 180);
  it.each([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)('empurrado no rumo (%i, %i), e de volta em ate quatro passos', (dx, dz) => {
    const c = nascer('x', 'militia', 0, 'pe', 'lamina', luta, clipes);
    andar(c, luta, clipes, 10, false);
    andar(c, luta, clipes, 10, true, false, { dx, dz });
    expect(Math.hypot(c.dx1 * 44, c.dz1 * 44 * deitado)).toBeGreaterThanOrEqual(5);
    expect(Math.sign(c.dx1 * dx + c.dz1 * dz)).toBe(1);
    for (let i = 0; i < 4; i += 1) andar(c, luta, clipes, 10, false);
    expect(Math.hypot(c.dx1, c.dz1)).toBe(0);
  });

  it('pancada em cima da esquiva nao tira o corpo mais de um quarto de celula do lugar', () => {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0.7, 0.7], [0, -1]] as const) for (const giro of [0, Math.PI / 2, Math.PI]) {
      const c = nascer('x', 'militia', 0, 'pe', 'lamina', { ...luta, giro }, clipes);
      for (let i = 0; i < 8; i += 1) { andar(c, { ...luta, giro }, clipes, 10, i % 2 === 0, true, { dx, dz }); expect(Math.hypot(c.dx1, c.dz1)).toBeLessThanOrEqual(0.25 + 1e-9); }
    }
  });
});

function terras(t: Tela): { readonly forca: number; readonly ordem: number; readonly sombra: number }[] {
  const lista: { forca: number; ordem: number; sombra: number }[] = [];
  t.cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry as InstancedBufferGeometry;
    const [forma, cor] = [g.getAttribute('iForma'), g.getAttribute('iCor')];
    if (forma === undefined || cor === undefined) return;
    for (let i = 0; i < g.instanceCount; i += 1) if (forma.getW(i) === MARCA.terra) lista.push({ forca: cor.getW(i), ordem: i, sombra: i + 1 < g.instanceCount ? forma.getW(i + 1) : -1 });
  });
  return lista;
}

describe('K-ARTE-GOLPE-POR-ARMA o corpo no chao', () => {
  it('cada corpo fica sobre a terra dele, com a sombra por cima, e a terra some com ele', () => {
    let s: GameState = step(tropasFrenteAFrente(40, MISTURADA), []);
    const lado = (l: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === l);
    s = step(s, [0, 1].map((l) => ({ type: 'AttackUnit' as const, unidades: lado(l), alvo: lado(1 - l)[0]!, lado: l })));
    const todos = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
    const t = abrirTela(0, todos.reduce((n, u) => n + u.gx, 0) / todos.length, todos.reduce((n, u) => n + u.gy, 0) / todos.length);
    t.passo(s);
    for (let i = 0; i < 400 && t.mundo.gente.mortos.length < 3; i += 1) { s = step(s, []); t.passo(s); t.quadro(); }
    expect(t.mundo.gente.mortos.length).toBeGreaterThanOrEqual(3);
    const vistas = terras(t);
    expect(vistas).toHaveLength(t.mundo.gente.mortos.length);
    for (const v of vistas) { expect(v.sombra).toBe(MARCA.mancha); expect(v.forca).toBeGreaterThan(0.4); }
    // parado o combate, os corpos afundam e a terra vai junto
    for (let i = 0; i < 160; i += 1) { t.passo({ ...s, tick: s.tick + 1 + i, events: [] }); t.quadro(); }
    expect(t.mundo.gente.mortos).toHaveLength(0);
    expect(terras(t)).toHaveLength(0);
  }, 60_000);
});
