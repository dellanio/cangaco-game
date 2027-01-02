import { acompanharRua } from '../../src/three/sertao/gente/camada';
import { comidasConhecidas } from '../../src/sim/bodega';
import { gameData } from '../../src/sim/data';
import { expect, it, vi } from 'vitest';
import { completarObra } from '../../src/sim/state';
import type { Predio } from '../../src/sim/state';
import { JEITO } from '../../src/three/sertao/efeitos/particulas';
import { campoAberto, campoVazio } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';

it('RV42 • a chaminé da Bodega acompanha o atendimento sem exigir produção industrial', () => {
  const base = campoVazio();
  const { gx, gy } = campoAberto(base, 12, 12);
  const t = abrirTela(0, gx + 2, gy + 2);
  const obra = { id: 'casa', tipo: 'inn', gx, gy, lado: 0, estado: 'obra', hp: gameData.predios.find(p => p.id === 'inn')!.hp, obra: { faltam: {}, nivelamento: 0 } } as const;
  const vazia = completarObra(obra);
  const casa = { ...vazia, estoque: { entrada: { [comidasConhecidas()[0]!]: 2 }, saida: {} } };
  const nascer = vi.spyOn(t.mundo.efeitos.particulas, 'nascer');
  let tick = 0;
  function contar(p: Predio) {
    nascer.mockClear();
    t.passo({ ...base, tick, predios: { ordem: ['casa'], porId: { casa: p } } });
    for (let i = 0; i < 12; i++) t.quadro();
    tick += 12;
    return nascer.mock.calls.filter(([, tipo, x]) => tipo === JEITO.chamine && Math.abs(x - (gx + 3.31)) < 0.05).length;
  }
  try {
    expect(contar(vazia)).toBe(0);
    expect(contar(obra)).toBe(0);
    expect(contar(casa)).toBeGreaterThan(0);
    expect(contar({ ...casa, pausado: true })).toBe(0);
    expect(contar(casa)).toBeGreaterThan(0);
    expect(contar({ ...casa, hp: 100 })).toBe(0);
    expect(contar({ ...casa, lado: 1 })).toBe(0);
  } finally {
    nascer.mockRestore();
    t.mundo.descartar();
  }
});

it('RV42 • quem cruza a rua em sentidos opostos se separa e volta ao eixo na parada', () => {
  for (const sinal of [-1, 1]) {
    const c = { x0: 3.5 - sinal * .2, z0: 4.5, x1: 3.5, z1: 4.5, dx0: 0, dz0: 0, dx1: 0, dz1: 0 };
    acompanharRua(c, {});
    expect(c.dz1).toBe(0);
    for (let i = 0; i < 8; i++) {
      acompanharRua(c, { '3,4': true });
      c.dz0 = c.dz1;
    }
    expect(c.dz1 * sinal).toBeGreaterThan(.17);
    expect(Math.abs(c.dz1)).toBeLessThan(.19);
    expect(c.z1).toBe(4.5);
    c.x0 = c.x1;
    acompanharRua(c, { '3,4': true });
    expect(Math.abs(c.dz1)).toBeLessThan(Math.abs(c.dz0));
  }
});
