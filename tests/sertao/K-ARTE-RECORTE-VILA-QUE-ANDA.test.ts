// K-ARTE-RECORTE-VILA-QUE-ANDA — a vila de prova trabalha sem ordem nenhuma. Sem tela: so a regra e a cena.
import { beforeAll, describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { tileMaduro } from '../../src/sim/recursos';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';

const PASSOS = 3000;
const VIRADA = 1500;
const TETO_PARADO = 600;

describe('K-ARTE-RECORTE-VILA-QUE-ANDA a vila de prova trabalha enquanto se olha', () => {
  /** Mercadoria feita por tipo de casa, antes e depois da virada. */
  const feitas = { antes: new Map<string, number>(), depois: new Map<string, number>() };
  /** O maior periodo seguido que cada civil passou esperando insumo. */
  const espera = new Map<string, number>();
  let fim: GameState;

  beforeAll(() => {
    let s = criarRecorte(gameData.economia.estadoInicial.semente);
    const seguidos = new Map<string, number>();
    for (let i = 1; i <= PASSOS; i += 1) {
      s = step(s, [], gameData);
      const onde = i > VIRADA ? feitas.depois : feitas.antes;
      for (const e of s.events) if (e.type === 'goods-produced') {
        const tipo = s.predios.porId[e.predio]?.tipo ?? '?';
        onde.set(tipo, (onde.get(tipo) ?? 0) + 1);
      }
      for (const id of s.unidades.ordem) {
        const u = s.unidades.porId[id]!;
        if (u.lado !== 0) continue;
        const n = u.fsm === 'esperando_insumo' ? (seguidos.get(id) ?? 0) + 1 : 0;
        seguidos.set(id, n);
        if (n > (espera.get(`${u.tipo} ${id}`) ?? 0)) espera.set(`${u.tipo} ${id}`, n);
      }
    }
    fim = s;
  }, 60_000);

  it('o roceiro colhe na roca, dentro do alcance do Rocado', () => {
    expect(feitas.antes.get('farm') ?? 0).toBeGreaterThan(0);
    expect(feitas.depois.get('farm') ?? 0).toBeGreaterThan(0);
  });

  it('moinho e padaria fecham pelo menos tres ciclos cada depois da virada', () => {
    expect(feitas.depois.get('mill') ?? 0).toBeGreaterThanOrEqual(3);
    expect(feitas.depois.get('bakery') ?? 0).toBeGreaterThanOrEqual(3);
  });

  it('a serraria fica pronta e produz', () => {
    expect(fim.predios.ordem.map((id) => fim.predios.porId[id]!).find((p) => p.tipo === 'sawmill')?.estado).toBe('completo');
    expect(feitas.depois.get('sawmill') ?? 0).toBeGreaterThan(0);
  });

  it('ninguem passa o teto parado por falta de insumo', () => {
    expect([...espera].filter(([, n]) => n > TETO_PARADO)).toEqual([]);
  });

  it('a roca mostra as tres idades na abertura: broto, verde e no ponto', () => {
    const s = criarRecorte(1);
    const em = (gx: number, gy: number) => { const t = naVila(gx, gy); return s.recursos[`${String(t.gx)},${String(t.gy)}`]!; };
    expect(tileMaduro(s, em(24, 35), gameData)).toBe(true);
    expect(tileMaduro(s, em(27, 31), gameData)).toBe(false);
    expect(em(27, 31).semeadoEm).not.toBe(em(27, 33).semeadoEm);
  });
});
