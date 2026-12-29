// K-ARTE-REDONDO-NO-ZOOM — a volta grande tem lados que bastam em cada nivel de detalhe, e so a alvenaria caiada leva o desgaste de muro.
import type { BufferAttribute, BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { MURO } from '../../src/three/sertao/mundo/cenario';
import { PECAS } from '../../src/three/sertao/mundo/paisagem';
import { acervoDoDisco } from './apoio';

const PISO = [14, 14, 9] as const;
/** Em celulas da tela: x para leste, z para o sul. `eixo`: a volta em pe gira em torno do z, a deitada em torno do y. */
const VOLTAS = [
  { nome: 'forno da padaria', grupo: 'predios', id: 'bakery', eixo: 'y', c: [0.84, 0.07], r: 0.5, altura: [0.30, 0.52] },
  { nome: 'cadinho da fundicao', grupo: 'predios', id: 'metallurgists', eixo: 'y', c: [0.66, 0.06], r: 0.66, altura: [0.15, 0.60] },
  { nome: 'roda do moinho', grupo: 'predios', id: 'mill', eixo: 'z', c: [0.84, 0.72], r: 0.6, altura: [0.45, 0.67] },
  { nome: 'guarita do forte', grupo: 'cenario', id: 'quina', eixo: 'y', c: [0, 0.22], r: 0.62, altura: [1.0, 1.3] },
] as const;

/** Quantos rumos diferentes tem os vertices que moram nessa volta: um por lado dela. */
function ladosDaVolta(g: BufferGeometry, v: (typeof VOLTAS)[number]): number {
  const p = g.getAttribute('position') as BufferAttribute; const rumos: number[] = [];
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [a, b, alto] = v.eixo === 'y' ? [x - v.c[0], z - v.c[1], y] : [x - v.c[0], y - v.c[1], z];
    // o empeno da casa de mao tira o ponto do lugar em ate tres centesimos
    if (Math.abs(Math.hypot(a, b) - v.r) > 0.045 || alto < v.altura[0] || alto > v.altura[1]) continue;
    const rumo = Math.atan2(b, a);
    if (!rumos.some((q) => Math.abs(Math.atan2(Math.sin(q - rumo), Math.cos(q - rumo))) < 0.14)) rumos.push(rumo);
  }
  return rumos.length;
}

describe('K-ARTE-REDONDO-NO-ZOOM', () => {
  const acervo = acervoDoDisco();
  it.each(VOLTAS)('$nome: quatorze lados de perto e do meio, nove de longe, dentro do teto', (v) => {
    const modelo = acervo[v.grupo].get(v.id)!;
    const lados = modelo.niveis.map((g) => ladosDaVolta(g, v));
    lados.forEach((n, nivel) => { expect(n, `nivel ${nivel}: ${lados.join(', ')}`).toBeGreaterThanOrEqual(PISO[nivel]!); });
    const conta = manifesto.recursos.find((r) => r.id === `${v.grupo}/${v.id}`)!.triangulos!;
    [5000, 1200, 200].forEach((teto, i) => { expect(conta[i]!).toBeLessThanOrEqual(teto); });
  });

  it('muro, quina e umbral levam a altura da capa; casa e objeto de rua, nunca', () => {
    const comCapa = Object.entries(PECAS).filter(([, p]) => p.capa !== undefined).map(([nome]) => nome).sort();
    expect(comCapa).toEqual(['muro', 'muro-fino', 'muro-gasto', 'muro-gigante', 'quina', 'umbral']);
    for (const nome of comCapa) expect(PECAS[nome]!.capa!).toBeLessThan(PECAS[nome]!.alto);
    // longe dos outros sentidos do quarto numero: 0 e casa, de 1 a 2 e planta, 3 e a planta na mao
    expect(MURO).toBeGreaterThan(0.25); expect(MURO).toBeLessThan(0.75);
  });
});
