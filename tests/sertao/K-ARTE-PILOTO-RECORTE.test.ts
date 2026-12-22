// A vila de prova: tem tudo o que o aceite pede, com lotes que a regra aceita, e e a mesma para a mesma semente.
import { describe, expect, it } from 'vitest';
import { canPlace } from '../../src/sim/placement';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { especieNoTile } from '../../src/sim/caatinga';
import { terrenoDeRender } from '../../src/render/mapa';
import { gameData } from '../../src/sim/data';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { criarRecorte, RECORTE } from '../../src/three/sertao/recorte';

const s = criarRecorte(7);
const unidades = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
const predios = s.predios.ordem.map((id) => s.predios.porId[id]!);
const dentro = (gx: number, gy: number): boolean => gx >= RECORTE.gx && gx < RECORTE.gx + RECORTE.largura && gy >= RECORTE.gy && gy < RECORTE.gy + RECORTE.altura;

describe('K-ARTE-PILOTO-RECORTE a vila de prova', () => {
  it('mede 24 por 18 celulas e tem cada peca do aceite dentro dela', () => {
    expect([RECORTE.largura, RECORTE.altura]).toEqual([24, 18]);
    for (const tipo of ['storehouse', 'farm', 'mill', 'bakery']) {
      const p = predios.find((q) => q.tipo === tipo);
      expect(p?.estado, tipo).toBe('completo');
      expect(dentro(p!.gx, p!.gy), tipo).toBe(true);
    }
    expect(predios.filter((p) => p.estado !== 'completo')).toHaveLength(1);
    const nossos = unidades.filter((u) => u.lado === 0);
    const conta = (tipo: string): number => nossos.filter((u) => u.tipo === tipo).length;
    expect(conta('serf')).toBeGreaterThanOrEqual(3);
    expect([conta('militia'), conta('bowman'), conta('knight')]).toEqual([6, 6, 1]);
    expect(new Set(nossos.filter((u) => u.tipo === 'militia').map((u) => u.gy)).size).toBe(1);
    expect(new Set(nossos.filter((u) => u.tipo === 'bowman').map((u) => u.gy)).size).toBe(1);
    expect(unidades.filter((u) => u.lado === 1).length).toBeGreaterThan(0);
    expect(nossos.every((u) => dentro(u.gx, u.gy))).toBe(true);
  });

  it('tem juazeiro, mandacaru e agua a vista, e uma bifurcacao na rua', () => {
    const especies = Object.entries(s.recursos).filter(([k, r]) => { const [x, y] = k.split(',').map(Number) as [number, number]; return r.tipo === 'tree' && dentro(x, y); })
      .map(([k, r]) => { const [x, y] = k.split(',').map(Number) as [number, number]; return especieNoTile(x, y, r); });
    expect(especies.some((e) => e === 'presente' || String(e).includes('juazeiro'))).toBe(true);
    expect(especies.some((e) => String(e).includes('mandacaru'))).toBe(true);
    const { codigos, tipos } = terrenoDeRender;
    let agua = 0;
    for (let y = RECORTE.gy; y < RECORTE.gy + RECORTE.altura; y += 1) for (let x = RECORTE.gx; x < RECORTE.gx + RECORTE.largura; x += 1) if (tipos[codigos[y * gameData.mapa.largura + x]!] === 'agua') agua += 1;
    expect(agua).toBeGreaterThan(6);
    const vizinhas = (k: string): number => { const [x, y] = k.split(',').map(Number) as [number, number]; return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => `${String(x + dx!)},${String(y + dy!)}` in s.estradas).length; };
    expect(Object.keys(s.estradas).some((k) => vizinhas(k) >= 3)).toBe(true);
  });

  it('cada lote passa na regra de obra do jogo', () => {
    for (const p of predios) {
      // so o lugar esta em prova: a ordem em que a campanha libera cada tipo e outra regra
      const sem: GameState = { ...s, tiposJaConstruidos: gameData.predios.map((q) => q.id), predios: { porId: Object.fromEntries(predios.filter((q) => q.id !== p.id).map((q) => [q.id, q])), ordem: s.predios.ordem.filter((id) => id !== p.id) } };
      expect(canPlace(sem, p.tipo, p.gx, p.gy), p.tipo).toMatchObject({ ok: true });
    }
  });

  it('a mesma semente da o mesmo hash, tambem depois de andar', () => {
    let a = criarRecorte(7); let b = criarRecorte(7);
    expect(hashDoEstado(a)).toBe(hashDoEstado(b));
    for (let i = 0; i < 300; i += 1) { a = step(a, []); b = step(b, []); }
    expect(hashDoEstado(a)).toBe(hashDoEstado(b));
    expect(hashDoEstado(criarRecorte(8))).not.toBe(hashDoEstado(criarRecorte(7)));
  });
});
