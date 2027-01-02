import { trajeDe } from '../../src/three/sertao/gente/material';
import { expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import { modelarPredio, perfis } from '../../src/three/sertao/predios/perfis';
import { bytes } from './apoio';

const nomes = readdirSync('public/sertao-novo/predios').filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4));
it('RV52 • cobre o catálogo inteiro', () => {
  expect(Object.keys(perfis).sort()).toEqual(nomes.sort());
});
it.each(nomes)('RV52 • %s mantém lote, base, eixos e peças móveis nos níveis de detalhe', nome => {
  const original = lerGlb(bytes('predios/' + nome + '.glb').buffer as ArrayBuffer, nome);
  const antes = original.niveis.map(g => g.getAttribute('position').clone());
  const m = modelarPredio(original);
  expect(m.id).toBe(nome);
  expect(m.lote).toEqual(original.lote);
  expect(m.ancoras['porta']).toEqual(original.ancoras['porta']);
  for (const [id, parte] of Object.entries(m.partes)) {
    const p = original.partes[id]!;
    expect(parte.pivo.slice(0, 2)).toEqual(p.pivo.slice(0, 2));
    expect(parte.eixo).toEqual(p.eixo);
  }
  m.niveis.forEach((g, nivel) => {
    const p = g.getAttribute('position'), a = antes[nivel]!;
    const dados = g.getAttribute('aDados'), marca = g.getAttribute('aMarca');
    let erro = 0, mudancas = 0;
    for (let i = 0; i < p.count; i++) {
      erro = Math.max(erro, Math.abs(a.getX(i) - p.getX(i)), Math.abs(a.getZ(i) - p.getZ(i)));
      const id = marca.getX(i), dy = p.getY(i) - a.getY(i);
      if (dados.getY(i) === 0) erro = Math.max(erro, Math.abs(dy));
      else if (m.partes[id]) erro = Math.max(erro, Math.abs(dy - (m.partes[id]!.pivo[2] - original.partes[id]!.pivo[2])));
      else if (a.getY(i) <= 0.26) erro = Math.max(erro, Math.abs(dy));
      if (Math.abs(dy) > 0.001) mudancas++;
    }
    expect(erro).toBeLessThan(0.00001);
    expect(mudancas).toBeGreaterThan(0);
  });
});

it('RV52 • a tabuleta da Bodega recebe o letreiro na malha próxima e média', () => {
  const modelo = modelarPredio(lerGlb(bytes('predios/inn.glb').buffer as ArrayBuffer, 'inn'));
  for (const g of modelo.niveis.slice(0, 2)) {
    const dados = g.getAttribute('aDados'), uv = g.getAttribute('uv');
    const extremos = new Set<string>();
    for (let i = 0; i < dados.count; i++) {
      if (dados.getX(i) !== 9.25) continue;
      const x = uv.getX(i), y = uv.getY(i);
      if (Math.abs(x - 0.5) > 0.45 && Math.abs(y - 0.5) > 0.45) extremos.add(Math.round(x) + ',' + Math.round(y));
    }
    expect(extremos.size).toBe(4);
  }
});

it('RV52 • diversifica a formação sem alterar os bits de ação, classe ou carga', () => {
  const ids = Array.from({ length: 8 }, (_, i) => 'u' + String(i + 17));
  const trajes = ids.map(trajeDe);
  expect(new Set(trajes).size).toBe(4);
  expect(ids.reverse().map(trajeDe).reverse()).toEqual(trajes);
  for (const traje of trajes) expect(traje & 255).toBe(0);
});
