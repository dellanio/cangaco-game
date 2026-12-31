// O corpo na tela (src/three/sertao/gente/corpo.ts), sem navegador: a tela nunca corta a partida nem desmente a regra.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { andar, cair, clipeDe, nascer, NO_CHAO } from '../../src/three/sertao/gente/corpo';
import type { Clipes } from '../../src/three/sertao/gente/corpo';
import type { Gesto } from '../../src/three/sertao/gente/gesto';
import { lerPoses } from '../../src/three/sertao/gente/poses';

/** Os clipes de verdade, do arquivo que o jogo carrega. */
function clipesDe(familia: string): Clipes {
  const b = readFileSync(`public/sertao-novo/gente/${familia}.poses`);
  return lerPoses(new Uint8Array(b).buffer, familia).clipes;
}
const PE = clipesDe('pe');
const HZ = 10;
const gesto = (x: number, z: number, extra: Partial<Gesto> = {}): Gesto => ({ x, z, giro: null, clipe: null, carga: null, recarga: null, ferramenta: false, ...extra } as Gesto);
const pessoa = (jeito: string, x = 0, z = 0) => nascer('u1', 'serf', 1, 'pe', jeito, gesto(x, z), PE);

describe('K-ARTE-PILOTO-RECORTE o corpo na tela', () => {
  it('todo jeito tem clipe para toda acao que a tela pede', () => {
    const jeitos = [...new Set(Object.keys(PE).map((n) => n.split('.')[0]!))];
    expect(jeitos).toContain('civil');
    for (const jeito of jeitos) for (const acao of ['parado', 'andar', 'marchar', 'reagir', 'cair']) expect(clipeDe(PE, jeito, acao).clipe.segundos).toBeGreaterThan(0);
  });

  it('civil que sai do posto a mais de uma celula nao quebra nem dispara: alcanca a regra em passos curtos', () => {
    const c = pessoa('civil');
    const passos: number[] = [];
    for (let i = 0; i < 12; i += 1) { andar(c, gesto(1.8, 0), PE, HZ, false); passos.push(Math.hypot(c.x1 - c.x0, c.z1 - c.z0)); }
    expect(c.x1).toBeCloseTo(1.8, 6);
    expect(Math.max(...passos)).toBeLessThanOrEqual(0.36 + 1e-9);
    expect(c.nome).toBe('civil.parado');
  });

  it('conserva o pe de apoio ao passar de caminhada para marcha e corrida', () => {
    const c = pessoa('lamina');
    let z = 0;
    for (const distancia of [0.06, 0.15, 0.30, 0.15, 0.06]) {
      const anterior = c.fase1 % 1;
      const clipe = c.nome;
      andar(c, gesto(0, z += distancia), PE, HZ, false);
      expect(c.nome).not.toBe(clipe);
      if (z > 0.06) expect(c.fase0).toBeCloseTo(anterior, 6);
      andar(c, gesto(0, z += distancia), PE, HZ, false);
    }
  });

  it('salto de mais de duas celulas e meia e troca de lugar, nao corrida', () => {
    const c = pessoa('civil');
    andar(c, gesto(30, 4), PE, HZ, false);
    expect([c.x0, c.z0, c.x1, c.z1]).toEqual([30, 4, 30, 4]);
  });

  it('o fim de um passo e o comeco do seguinte, em lugar, giro e peso', () => {
    const c = pessoa('lamina');
    let x = 0;
    for (let i = 0; i < 40; i += 1) {
      const antes = { x: c.x1, z: c.z1, giro: c.g1 };
      const passo = i > 20 ? 0.2 / Math.SQRT2 : 0.2;  // a dois tiles por segundo tambem na diagonal
      x += passo;
      andar(c, gesto(x, i > 20 ? (i - 20) * passo : 0), PE, HZ, false);
      expect(c.x0).toBe(antes.x); expect(c.z0).toBe(antes.z);
      expect(Math.abs(Math.sin(c.g0 - antes.giro))).toBeLessThan(1e-9);
    }
    expect(c.nome).toBe(clipeDe(PE, 'lamina', 'marchar').nome);
  });

  it('vira no maximo 45 graus por passo', () => {
    const c = pessoa('lamina');
    for (let i = 1; i <= 5; i += 1) andar(c, gesto(i * 0.2, 0), PE, HZ, false);
    andar(c, gesto(0.8, 0), PE, HZ, false);
    expect(Math.abs(c.g1 - c.g0)).toBeLessThanOrEqual(Math.PI / 4 + 1e-9);
  });

  it('o golpe do desenho cai no passo em que a recarga zera', () => {
    const c = pessoa('lamina');
    const { clipe } = clipeDe(PE, 'lamina', 'atacar');
    let recarga = 12;
    for (let i = 0; i < 12; i += 1) { recarga -= 1; andar(c, gesto(0, 0, { clipe: 'atacar', recarga, giro: 0 }), PE, HZ, false); }
    expect(c.nome).toBe('lamina.atacar');
    expect(c.fase1).toBeCloseTo(clipe.golpe ?? 0.5, 6);
  });

  it('quem cai fica no chao, afunda e some; nunca volta', () => {
    const c = pessoa('civil');
    expect(cair(c, PE, HZ, 0)).toBe(true);
    expect(cair(c, PE, HZ, NO_CHAO.fica)).toBe(true);
    expect(c.afundou).toBe(0);
    expect(cair(c, PE, HZ, NO_CHAO.fica + NO_CHAO.afunda)).toBe(true);
    expect(c.afundou).toBeGreaterThan(0.3);
    expect(cair(c, PE, HZ, NO_CHAO.fica + NO_CHAO.afunda + 1)).toBe(false);
  });
});
