import { sombrearMapa } from '../../src/three/sertao/interface/arte-do-minimapa';
import { expect, it } from 'vitest';
import { acervoDoDisco, bytes } from './apoio';
import { lerPoses } from '../../src/three/sertao/gente/poses';
import { abrirEsqueleto, distancia, OSSO } from './esqueleto';
import { lerGlb } from '../../src/three/sertao/materia/glb';

const pe = acervoDoDisco().poses.pe;
const fonte = lerPoses(bytes('gente/pe.poses').buffer as ArrayBuffer, 'pe');
it.each(['haste.atacar', 'lamina.atacar'])('%s mantém os dois contatos e a mão ao abrir a guarda', nome => {
  const a = abrirEsqueleto(fonte), b = abrirEsqueleto(pe);
  const antigo = fonte.clipes[nome]!, novo = pe.clipes[nome]!;
  expect(novo).toEqual(antigo);
  const arma = OSSO.arma, raiz = b.pivo(arma);
  for (const t of [novo.golpe!, novo.golpe! + 0.5]) {
    expect(b.noClipe(novo, t, arma, [0, 1, 0])).toEqual(a.noClipe(antigo, t, arma, [0, 1, 0]));
  }
  expect(b.linha(novo.de, arma)).not.toEqual(a.linha(antigo.de, arma));
  expect(b.linha(novo.de, arma)).toEqual(b.linha(novo.de + novo.quadros, arma));
  for (let i = 0; i <= novo.quadros; i++) {
    const t = i / novo.quadros;
    expect(distancia(b.noClipe(novo, t, arma, raiz), a.noClipe(antigo, t, arma, raiz))).toBeLessThan(0.002);
    expect(b.linha(novo.de + i, OSSO.maoD)).toEqual(a.linha(antigo.de + i, OSSO.maoD));
  }
});

it.each(['inn', 'storehouse', 'farm', 'mill', 'bakery', 'sawmill'])('limites dos beirais de %s', id => {
  const modelo = lerGlb(new Uint8Array(bytes('predios/' + id + '.glb')).buffer, id);
  expect(modelo.niveis).toHaveLength(3);
  for (const [i, g] of modelo.niveis.entries()) {
    expect(g.index!.count / 3).toBeLessThanOrEqual([5000, 1200, 200][i]!);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y).toBeGreaterThan(1);
  }
});

it('o fundo cartográfico diferencia margem e água funda sem consultar unidades ou edifícios', () => {
  const t = { tipos: ['agua', 'grama'] as const, largura: 4, altura: 1, cores: ['#0000ff', '#805b32'], codigos: new Uint8Array([0, 0, 0, 1]) };
  const pixels = new Uint8ClampedArray(16).fill(255);
  sombrearMapa(t, 'sertão', pixels);
  expect(pixels[6]).toBeLessThan(pixels[10]!);
  expect(pixels[2]).toBeLessThan(pixels[10]!);
  expect(pixels[2]).toBeGreaterThan(pixels[0]!);
  expect(Array.from(pixels.filter((_, i) => i % 4 === 3))).toEqual([255, 255, 255, 255]);
  expect(Array.from(t.codigos)).toEqual([0, 0, 0, 1]);
});
