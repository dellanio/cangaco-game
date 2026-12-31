import { sombrasDosPredios } from '../../src/three/sertao/mundo/sombra-de-telhado';
import { readFileSync, readdirSync } from 'node:fs';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { it, expect } from 'vitest';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import { curvarTelhas } from '../../tools/sertao/arte/telhas';
import { criarMascaraDeJuncos, ESCALA_JUNCO } from '../../src/three/sertao/mundo/juncos';
import { aberturaDaMesa } from '../../src/three/sertao/visao/abertura';
import { projetar, INCLINACAO } from '../../src/three/sertao/visao/camera';

it('cria cristas na telha sem alterar o original, a palha ou o nível distante', () => {
  const original = new BufferGeometry();
  original.setAttribute('position', new Float32BufferAttribute([0,0,0, 1,0,0, 1,1,-1, 0,1,-1], 3));
  original.setAttribute('normal', new Float32BufferAttribute(Array(4).fill([0,0.8,0.6]).flat(), 3));
  original.setAttribute('uv', new Float32BufferAttribute([0,0, 1,0, 1,1, 0,1], 2));
  original.setAttribute('aDados', new Float32BufferAttribute(Array(4).fill([11,0.5,1,1]).flat(), 4));
  original.setIndex([0,1,2,0,2,3]);
  const curva = curvarTelhas(original, 1);
  expect(original.index!.count).toBe(6);
  expect(curva.index!.count).toBe(60);
  expect(curva.getAttribute('position').getY(4)).toBeGreaterThan(curva.getAttribute('position').getY(6));
  expect(curvarTelhas(original, 2)).toBe(original);
  original.getAttribute('aDados').setX(0, 12);
  expect(curvarTelhas(original, 0)).toBe(original);
});

it('confere o orçamento e os atributos dos telhados gravados', () => {
  const pasta = 'public/sertao-novo/predios';
  let alterados = 0;
  for (const nome of readdirSync(pasta).filter(f => f.endsWith('.glb'))) {
    const bytes = readFileSync(pasta + '/' + nome);
    const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
    if (!doc.asset.extras?.telhas) continue;
    alterados++;
    const m = lerGlb(new Uint8Array(bytes).buffer, nome);
    for (const [nivel, curva] of m.niveis.slice(0, 2).entries()) {
      expect(curva.index!.count / 3, nome).toBeLessThanOrEqual(nivel === 0 ? 5000 : 1200);
      const n = curva.getAttribute('position').count;
      expect(curva.index!.array.every(i => i < n)).toBe(true);
      for (const atributo of Object.values(curva.attributes)) {
        expect(atributo.count).toBe(n);
        expect(atributo.array.every(Number.isFinite)).toBe(true);
      }
    }
    expect(curvarTelhas(m.niveis[2]!, 2)).toBe(m.niveis[2]);
  }
  expect(alterados).toBeGreaterThanOrEqual(16);
});

it('projeta a sombra a norte e o reflexo a sul sem reter o canteiro anterior', () => {
  const m = criarMascaraDeJuncos(4, 4);
  const a = m.textura.image.data;
  m.por(2, 2, 3);
  const amostra = (z: number, canal: number) => a[2 * (12 + z * 4 * ESCALA_JUNCO) + canal]!;
  expect(amostra(10, 0)).toBeGreaterThan(amostra(10, 1));
  expect(amostra(14, 1)).toBeGreaterThan(amostra(14, 0));
  m.limpar();
  expect(a.every(x => x === 0)).toBe(true);
  m.por(0, 0, 4);
  expect(a[a.length - 1]).toBe(0);
  m.textura.dispose();
});

it.each([[1366, 768, 560], [1920, 1080, 886]])('mantém os dois extremos da vila em %i × %i', (largura, altura, topo) => {
  const v = { largura, altura, inclinacao: INCLINACAO.min, pxPorCelula: 44, x: 31, z: 32 };
  const cantos = [{ gx: 15, gy: 30 }, { gx: 44, gy: 32 }, { gx: 27, gy: 16 }, { gx: 34, gy: 43 }];
  const foco = aberturaDaMesa(v, cantos, topo)!;
  const cam = { ...v, x: foco.gx + 0.5, z: foco.gy + 0.5, pxPorCelula: foco.zoom };
  expect(projetar(cam, 27, 3, 16).y).toBeGreaterThan(0);
  expect(projetar(cam, 34, 0, 44).y).toBeLessThan(topo);
  expect(foco.zoom).toBeGreaterThan(largura === 1366 ? 23 : 37);
});

it('a máscara segue a inclinação do telhado e ignora os escombros', () => {
  const modelo = lerGlb(new Uint8Array(readFileSync('public/sertao-novo/predios/bakery.glb')).buffer, 'padaria');
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0,1,0, 1,1,0, 0,1,1], 3));
  g.setAttribute('aDados', new Float32BufferAttribute(Array(3).fill([11,0.5,1,1]).flat(), 4));
  g.setIndex([0,1,2]);
  const ruina = g.clone();
  ruina.getAttribute('aDados').setY(0, 0);
  const mapa = sombrasDosPredios(new Map([
    ['telha', { ...modelo, niveis: [g] }],
    ['ruina', { ...modelo, niveis: [ruina] }],
  ]));
  const pixels = mapa.textura.image.data, linha = mapa.textura.image.width;
  expect(mapa.indices.get('telha')).toBe(1);
  expect(pixels[55 * linha + 50]).toBe(255);
  expect(pixels[55 * linha + 63]).toBe(0);
  expect(pixels[55 * linha + 50 + 96]).toBe(0);
  mapa.textura.dispose();
});
