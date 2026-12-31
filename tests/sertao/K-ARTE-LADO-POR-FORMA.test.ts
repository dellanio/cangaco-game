// K-ARTE-RECORTE-RODADAS — o bando se le pela forma, e nao so pela cor: cada militar a vista leva no chao o risco do lado dele.
import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { GameState, Unidade } from '../../src/sim/state';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { abrirTela } from './apoio';
import type { Tela } from './apoio';

interface Risco { readonly x: number; readonly z: number; readonly forma: number; readonly meia: readonly [number, number] }
function riscos(t: Tela): Risco[] {
  const achados: Risco[] = [];
  t.cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry as InstancedBufferGeometry;
    const forma = g.getAttribute('iForma'); const de = g.getAttribute('iDe'); const mais = g.getAttribute('iMais');
    if (forma === undefined || mais === undefined) return;
    for (let i = 0; i < g.instanceCount; i += 1) if (forma.getW(i) === MARCA.lado) achados.push({ x: de.getZ(i), z: de.getW(i), forma: mais.getX(i), meia: [forma.getX(i), forma.getY(i)] });
  });
  return achados;
}
const com = (s: GameState, ...novas: Unidade[]): GameState => ({ ...s, unidades: { porId: { ...s.unidades.porId, ...Object.fromEntries(novas.map((u) => [u.id, u])) }, ordem: [...s.unidades.ordem, ...novas.map((u) => u.id)] } });

describe('K-ARTE-RECORTE-RODADAS o lado tem forma', () => {
  const base = criarRecorte(1);
  const centro = naVila(36, 40);
  const quem = (id: string, tipo: string, lado: number, dx: number): Unidade => ({ id, tipo, lado, gx: centro.gx + dx, gy: centro.gy + 1, fsm: 'ocioso', fsmData: {}, condicao: 9000 } as Unidade);
  const estado = com(base, quem('x1', 'militia', 1, 0), quem('x2', 'bowman', 2, 1), quem('x3', 'knight', 3, 2), quem('x4', 'serf', 1, 3));

  it('um risco por militar a vista, no pe dele, com a forma do lado; civil nao leva nenhum', () => {
    const t = abrirTela(0, centro.gx, centro.gy);
    t.passo(estado); t.quadro();
    const achados = riscos(t);
    const civis = new Set(['serf', 'laborer', 'farmer', 'baker', 'miller', 'carpenter']);
    const militares = [...t.mundo.gente.vivos.values()].filter((c) => !civis.has(c.tipo));
    expect(militares.length).toBeGreaterThan(12);
    expect(achados).toHaveLength(militares.length);
    for (const c of militares) expect(achados.some((r) => r.x === c.x1 && Math.abs(r.z - c.z1) < 0.6 && r.forma === c.lado), `${c.id} do lado ${String(c.lado)}`).toBe(true);
    expect(new Set(achados.map((r) => r.forma))).toEqual(new Set([0, 1, 2, 3]));
  });

  // K-TELA-AMEACA-POR-CIMA: antes o risco ia para o sul da pata, e caia na sombra do cavalo. Agora o cavalo pisa nele
  it('o risco do cavalo fica debaixo dele nos oito rumos, e passa das patas para todo lado', () => {
    const risco = (direcao: number): { dx: number; dz: number; meia: readonly [number, number] } => {
      const t = abrirTela(0, centro.gx, centro.gy);
      const cavalo = { ...quem('x3', 'knight', 3, 2), direcao } as Unidade;
      for (let i = 0; i < 6; i += 1) t.passo({ ...com(base, cavalo), tick: i });
      t.quadro();
      const c = t.mundo.gente.vivos.get('x3')!;
      const r = riscos(t).find((q) => q.forma === 3)!;
      return { dx: r.x - c.x1, dz: r.z - c.z1, meia: r.meia };
    };
    for (let rumo = 0; rumo < 8; rumo += 1) {
      const { dx, dz, meia } = risco(rumo);
      expect(Math.hypot(dx, dz), String(rumo)).toBeLessThanOrEqual(0.12);
      expect(Math.min(...meia), String(rumo)).toBeGreaterThanOrEqual(0.4);
    }
  }, 20_000);

  it('quem sai da vista leva o risco junto', () => {
    const t = abrirTela(0, centro.gx, centro.gy);
    t.passo(estado); t.quadro();
    const antes = riscos(t).length;
    const { x1: _x1, ...porId } = estado.unidades.porId;
    t.passo({ ...estado, tick: estado.tick + 1, unidades: { porId, ordem: estado.unidades.ordem.filter((id) => id !== 'x1') } }); t.quadro();
    expect(riscos(t)).toHaveLength(antes - 1);
  });
});
