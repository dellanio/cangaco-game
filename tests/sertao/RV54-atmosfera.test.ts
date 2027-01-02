import { BufferAttribute, BufferGeometry } from 'three';
import { expect, it } from 'vitest';
import { distanciaDaOrla } from '../../src/three/sertao/mundo/nevoa';
import { afastarMesa } from '../../src/three/sertao/visao/mesa';
import { anexarPerfis, esculpirMilicia } from '../../src/three/sertao/gente/milicia';
import { acervoDoDisco } from './apoio';

it('RV54 • área desconhecida não herda a descoberta da outra ponta da linha', () => {
  const fonte = new Uint8Array(30);
  const d = new Uint8Array(30);
  distanciaDaOrla(fonte, 10, d);
  expect(d.every(x => x === 255)).toBe(true);
  fonte[9] = 1;
  distanciaDaOrla(fonte, 10, d);
  expect([d[9], d[8], d[18], d[10], d[29]]).toEqual([0, 32, 45, 255, 64]);
  fonte.fill(1);
  distanciaDaOrla(fonte, 10, d);
  expect(d.every(x => x === 0)).toBe(true);
});

it('RV54 • orla combina dois núcleos sem depender da ordem de varredura', () => {
  const fonte = new Uint8Array(81);
  fonte[9] = 1; fonte[68] = 1;
  const a = new Uint8Array(81), b = new Uint8Array(81);
  distanciaDaOrla(fonte, 9, a);
  distanciaDaOrla(fonte.reverse(), 9, b);
  expect(a).toEqual(b.reverse());
});

it('RV54 • mesa deixa a mira livre nos dois lados e retorna quando o destino sai', () => {
  for (const x of [498, 897]) {
    const desvio = afastarMesa({ x, y: 655 }, 700, 460, 600, 1366);
    expect(Math.abs(700 + desvio - x)).toBeGreaterThanOrEqual(266);
    expect(afastarMesa({ x, y: 430 }, 700, 460, 600, 1366)).toBe(0);
  }
});

it('RV54 • alternativas de milícia têm malhas próprias e preservam apoios, ossos e armas', () => {
  const niveis = acervoDoDisco().gente.get('militia')!.niveis;
  expect(niveis.length).toBe(3);
  for (const g of niveis) {
    const leve = esculpirMilicia(g, false), forte = esculpirMilicia(g, true);
    const original = g.getAttribute('position'), a = leve.getAttribute('position'), b = forte.getAttribute('position');
    expect(a.array).not.toBe(original.array);
    expect(b.array).not.toBe(a.array);
    const ossos = g.getAttribute('aOssos');
    expect(forte.getAttribute('aOssos').array).toEqual(ossos.array);
    let volume = 0, erro = 0;
    for (let i = 0; i < a.count; i++) {
      const delta = Math.hypot(a.getX(i) - b.getX(i), a.getZ(i) - b.getZ(i));
      if (original.getY(i) < 0.11 || ossos.getX(i) >= 15 || [5, 8].includes(ossos.getX(i))) erro = Math.max(erro, delta);
      volume += delta;
    }
    expect(volume).toBeGreaterThan(0);
    expect(erro).toBe(0);
  }
});

it('RV54 • os perfis ficam nos vértices da milícia, sem alterar o catálogo nem os outros ofícios', () => {
  const modelos = acervoDoDisco().gente;
  const tamanho = modelos.size;
  const malhas = [...modelos.values()].flatMap(m => m.niveis);
  const total = malhas.reduce((n, g) => n + g.getAttribute('position').count, 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3));
  anexarPerfis(g, modelos);
  expect(modelos.size).toBe(tamanho);
  const perfis = g.getAttribute('aPerfil');
  let i = 0;
  for (const [id, modelo] of modelos) for (const nivel of modelo.niveis) {
    let leve = 0, forte = 0;
    for (let j = 0; j < nivel.getAttribute('position').count; j++, i++) {
      leve += Math.abs(perfis.getX(i));
      forte += Math.abs(perfis.getZ(i));
    }
    expect(leve > 0).toBe(id === 'militia');
    expect(forte > 0).toBe(id === 'militia');
  }
  g.dispose();
});
