import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import { sombrasDosPredios } from '../../src/three/sertao/mundo/sombra-de-telhado';

it('separa o contato dos apoios da projeção da cobertura, inclusive com cache compartilhado', () => {
  const modelo = lerGlb(new Uint8Array(readFileSync('public/sertao-novo/predios/bakery.glb')).buffer, 'padaria');
  const modelos = new Map([['padaria', modelo]]);
  const a = sombrasDosPredios(modelos);
  const b = sombrasDosPredios(modelos);
  expect(a.textura).not.toBe(b.textura);
  // O WebGLRenderer só envia dados quando a versão da textura é positiva.
  expect(a.textura.version).toBeGreaterThan(0);
  expect(b.textura.version).toBeGreaterThan(0);
  expect(a.textura.image.data).toBe(b.textura.image.data);
  a.textura.dispose();
  const { data, width, height } = b.textura.image;
  const metade = width * height / 2;
  const sombra = data.subarray(0, metade), apoios = data.subarray(metade);
  expect(apoios.some(x => x === 255)).toBe(true);
  expect(apoios.some(x => x > 0 && x < 255)).toBe(true);
  expect(sombra.some((x, i) => x === 255 && apoios[i] === 0)).toBe(true);
  expect(apoios.every((x, i) => i % width < 96 || x === 0)).toBe(true);
  b.textura.dispose();
});
