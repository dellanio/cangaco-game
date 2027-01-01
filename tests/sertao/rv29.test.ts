import { expect, it } from 'vitest';
import { porteDaSeca } from '../../src/three/sertao/mundo/caatinga';
import { sombrasDosPredios } from '../../src/three/sertao/mundo/sombra-de-telhado';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import { readFileSync } from 'node:fs';

it('varia a bifurcação e o porte sem deslocar a moita para a célula vizinha', () => {
  const formas = new Set<number>();
  let moitas = 0;
  for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
    const p = porteDaSeca(x, z);
    expect(porteDaSeca(x, z)).toEqual(p);
    expect(Math.max(Math.abs(p.dx), Math.abs(p.dz)) + 0.12).toBeLessThan(0.5);
    expect(p.escala).toBeGreaterThanOrEqual(0.68);
    expect(p.escala).toBeLessThan(1.26);
    formas.add(Math.floor(p.abertura * 10));
    if (p.moita) moitas++;
  }
  expect(formas.size).toBeGreaterThan(7);
  expect(moitas).toBeGreaterThan(50);
  expect(moitas).toBeLessThan(200);
});

it('preserva o núcleo dos apoios e deixa a luz atravessar a borda difusa', () => {
  const casa = lerGlb(new Uint8Array(readFileSync('public/sertao-novo/predios/farm.glb')).buffer, 'fazenda');
  const { textura } = sombrasDosPredios(new Map([['fazenda', casa]]));
  const dados = textura.image.data;
  const contato = dados.subarray(dados.length / 2);
  expect(contato.includes(255)).toBe(true);
  expect(contato.some(v => v > 0 && v < 50)).toBe(true);
  expect(contato.filter(v => v >= 200).length).toBeLessThan(contato.filter(v => v > 0 && v < 200).length);
  textura.dispose();
});

it('reserva folga ao estoque ao enquadrar os lotes sem alterar o zoom manual', async () => {
  const { aberturaDaMesa } = await import('../../src/three/sertao/visao/abertura');
  const cantos = [{ gx: 15, gy: 30 }, { gx: 44, gy: 32 }, { gx: 27, gy: 16 }, { gx: 34, gy: 43 }];
  for (const [largura, altura, topo] of [[1366, 768, 565], [1920, 1080, 886]] as const) {
    const v = { largura, altura, x: 31, z: 32, inclinacao: 42, pxPorCelula: 44 };
    const alvo = aberturaDaMesa(v, cantos, topo)!;
    const seno = Math.sin(42 * Math.PI / 180);
    const centro = altura / 2 - (alvo.gy - 29.5) * seno * alvo.zoom;
    expect(centro - (14 * seno + 1.55) * alvo.zoom).toBeGreaterThan(5);
    expect(centro + 14 * seno * alvo.zoom).toBeLessThan(topo);
    expect(v.pxPorCelula).toBe(44);
  }
});
