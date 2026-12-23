// Os arquivos de arte do sertao novo, lidos do disco como o jogo os le: orcamento por nivel de detalhe, malha sa, lote do
// predio, corpo da gente e a cor do bando a vista de quem olha de cima, tambem no nivel mais distante.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BufferAttribute, BufferGeometry } from 'three';
import gestos from '../../data/gesto-do-trabalho.json';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { classeDaUnidade } from '../../src/sim/condicao';
import { gameData } from '../../src/sim/data';
import { lerPoses } from '../../src/three/sertao/gente/poses';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import type { Modelo } from '../../src/three/sertao/materia/glb';
import { INCLINACAO_INICIAL } from '../../src/three/sertao/visao/camera';

interface Recurso { id: string; grupo: string; nome: string; arquivo: string; triangulos?: number[]; sha256: string; origem: string; ferramenta: string; licenca: string; creditos: number; script?: string; prompt?: string }
const recursos = manifesto.recursos as Recurso[];
const bytes = (arquivo: string): Uint8Array => new Uint8Array(readFileSync(`public/sertao-novo/${arquivo}`));
const LIMITE: Readonly<Record<string, readonly number[]>> = { pe: [1800, 600, 300], montado: [3200, 900, 450], predios: [5000, 1200, 200], plantas: [520, 160, 40], lavoura: [900, 330, 90], veio: [560, 260, 60] };
/** O §7 do pedido limita a ARVORE. Uma celula de lavoura traz nove pes, e a de minerio um monte de pedras: teto proprio, declarado. */
const daPlanta = (id: string): string => (/^(milho|cana)-/.test(id) ? 'lavoura' : ['carvao', 'ferro', 'ouro'].includes(id) ? 'veio' : 'plantas');
const doGrupo = (grupo: string): [string, Modelo][] => recursos.filter((r) => r.grupo === grupo && r.arquivo.endsWith('.glb')).map((r) => [r.nome, lerGlb(bytes(r.arquivo).buffer as ArrayBuffer, r.id)]);
const [GENTE, PREDIOS, PLANTAS, MERCADORIAS] = ['gente', 'predios', 'plantas', 'mercadorias'].map(doGrupo) as [[string, Modelo][], [string, Modelo][], [string, Modelo][], [string, Modelo][]];
const triangulos = (g: BufferGeometry): number => g.index!.count / 3;
const attr = (g: BufferGeometry, nome: string): BufferAttribute => g.getAttribute(nome) as BufferAttribute;
const caixa = (g: BufferGeometry): { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } => { g.computeBoundingBox(); return g.boundingBox!; };

/** Quanto do que a camera ve, em area na tela, e pano do bando. */
function parteDoBando(g: BufferGeometry): number {
  const p = attr(g, 'position'); const marca = attr(g, 'aMarca'); const dados = attr(g, 'aDados'); const i = g.index!;
  const a = (INCLINACAO_INICIAL * Math.PI) / 180;
  let tudo = 0; let bando = 0;
  for (let k = 0; k < i.count; k += 3) {
    const [u, v, w] = [i.getX(k), i.getX(k + 1), i.getX(k + 2)];
    // a arma e o projetil ficam de fora: nem sempre estao a mostra
    if (dados.getY(u) > 0.5) continue;
    const e1 = [p.getX(v) - p.getX(u), p.getY(v) - p.getY(u), p.getZ(v) - p.getZ(u)] as const;
    const e2 = [p.getX(w) - p.getX(u), p.getY(w) - p.getY(u), p.getZ(w) - p.getZ(u)] as const;
    const area = (e1[2] * e2[0] - e1[0] * e2[2]) * Math.sin(a) + (e1[0] * e2[1] - e1[1] * e2[0]) * Math.cos(a);
    if (area <= 0) continue;
    tudo += area;
    if (marca.getY(u) > 0.5) bando += area;
  }
  return bando / tudo;
}

describe('K-ARTE-PILOTO-RECORTE os modelos no disco', () => {
  it('o manifesto confere com cada arquivo, e todo recurso diz de onde veio', () => {
    expect(new Set(recursos.map((r) => r.id)).size).toBe(recursos.length);
    for (const r of recursos) {
      expect(createHash('sha256').update(bytes(r.arquivo)).digest('hex'), r.id).toBe(r.sha256);
      expect(Boolean(r.origem && r.ferramenta && r.licenca && (r.script ?? r.prompt)), r.id).toBe(true);
      expect(r.creditos, r.id).toBeGreaterThanOrEqual(0);
    }
  });

  it('a gente e as mercadorias cobrem o catalogo inteiro, com a colheita que volta do campo nas costas; nada fora dele', () => {
    const { civis, militares, mercenarios } = gameData.unidades;
    expect(GENTE.map(([id]) => id).sort()).toEqual([...civis.tipos, ...militares.tipos, ...mercenarios.tipos].map((u) => u.id).sort());
    // a cana nao e mercadoria: volta do campo nas costas do roceiro e vira cachaca dentro da casa
    const cargas = new Set([...gameData.economia.mercadorias, ...Object.values(gestos.colheitaPorPredio)]);
    expect(MERCADORIAS.map(([id]) => id).sort()).toEqual([...cargas].sort());
    const catalogo = gameData.predios.map((p) => p.id);
    for (const [id] of PREDIOS) expect(catalogo).toContain(id);
  });

  it('cada peca tem tres niveis dentro do orcamento, do mais cheio ao mais leve', () => {
    const casos = [...GENTE.map(([id, m]) => [id, m, m.familia === 'montado' ? 'montado' : 'pe'] as const), ...PREDIOS.map(([id, m]) => [id, m, 'predios'] as const), ...PLANTAS.map(([id, m]) => [id, m, daPlanta(id)] as const)];
    const fora: string[] = [];
    for (const [id, m, limite] of casos) {
      expect(m.niveis, id).toHaveLength(3);
      const n = m.niveis.map(triangulos);
      expect(recursos.find((r) => r.arquivo.endsWith('.glb') && r.nome === id && ['gente', 'predios', 'plantas'].includes(r.grupo))?.triangulos, id).toEqual(n);
      n.forEach((t, i) => { if (t > LIMITE[limite]![i]!) fora.push(`${id} nivel ${String(i)}: ${String(t)}`); });
      if (n[0]! < n[1]! || n[1]! < n[2]!) fora.push(`${id}: ${n.join(' ')}`);
    }
    expect(fora).toEqual([]);
  });

  it('nenhuma malha tem ponto invalido, normal torta ou indice fora', () => {
    const ruins: string[] = [];
    for (const [id, m] of [...GENTE, ...PREDIOS, ...PLANTAS, ...MERCADORIAS]) for (const [n, g] of m.niveis.entries()) {
      const p = attr(g, 'position'); const no = attr(g, 'normal');
      for (let i = 0; i < p.count; i += 1) {
        const l = Math.hypot(no.getX(i), no.getY(i), no.getZ(i));
        if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)) || l < 0.9 || l > 1.1) { ruins.push(`${id} nivel ${String(n)} ponto ${String(i)}: normal ${l.toFixed(2)}`); break; }
      }
      for (let i = 0; i < g.index!.count; i += 1) if (g.index!.getX(i) >= p.count) { ruins.push(`${id} nivel ${String(n)}: indice fora`); break; }
    }
    expect(ruins).toEqual([]);
  });

  it('o predio cabe no lote da regra e deixa a frente da porta livre', () => {
    for (const [id, m] of PREDIOS) {
      const [largo = 0, fundo = 0] = gameData.predios.find((p) => p.id === id)!.tamanho;
      expect(m.lote, id).toEqual([largo, fundo]);
      const p = attr(m.niveis[0]!, 'position');
      const passa = { baixo: 0, beiral: 0 };
      for (let i = 0; i < p.count; i += 1) {
        const fora = Math.max(Math.abs(p.getX(i)) - largo / 2, Math.abs(p.getZ(i)) - fundo / 2);
        const onde = p.getY(i) < 0.95 ? 'baixo' : 'beiral';
        passa[onde] = Math.max(passa[onde], fora);
      }
      // a parede e os objetos do chao ficam no lote, que a rua encosta; o beiral, acima da cabeca, pode passar
      expect(passa.baixo, `${id} no chao`).toBeLessThanOrEqual(0.15);
      expect(passa.beiral, `${id} no beiral`).toBeLessThanOrEqual(0.4);
      const porta = m.ancoras['porta'];
      expect(porta, `${id} sem porta`).toBeDefined();
      for (const [nome, a] of Object.entries(m.ancoras)) if (/^(entrada|saida|estoque|obra)\d/.test(nome) && a.z > porta!.z) expect(Math.abs(a.x - porta!.x), `${id}: ${nome} na frente da porta`).toBeGreaterThan(0.3);
    }
  });

  it('a pessoa tem altura de gente, pesos que somam um e ossos que existem', () => {
    const poses = { pe: lerPoses(bytes('gente/pe.poses').buffer as ArrayBuffer, 'pe'), montado: lerPoses(bytes('gente/montado.poses').buffer as ArrayBuffer, 'montado') };
    for (const [id, m] of GENTE) for (const g of m.niveis) {
      const ossos = attr(g, 'aOssos'); const esqueleto = poses[m.familia === 'montado' ? 'montado' : 'pe'];
      for (let i = 0; i < ossos.count; i += 1) {
        if (ossos.getX(i) >= esqueleto.ossos || ossos.getY(i) >= esqueleto.ossos || ossos.getZ(i) < 0 || ossos.getZ(i) > 1.0001) throw new Error(`${id}: ponto ${String(i)} preso em osso ${String(ossos.getX(i))}/${String(ossos.getY(i))} com peso ${String(ossos.getZ(i))}`);
      }
      const { min } = caixa(g);
      expect(Math.abs(min.y), `${id} fora do chao`).toBeLessThan(0.05);
    }
  });

  it('quem luta mostra o bando de cima, nos tres niveis de detalhe', () => {
    const fracos: string[] = [];
    for (const [id, m] of GENTE) {
      if (classeDaUnidade(id, gameData) !== 'militar' || id === 'priest') continue;
      m.niveis.forEach((g, n) => { const k = parteDoBando(g); if (k < 0.12) fracos.push(`${id} nivel ${String(n)}: ${(k * 100).toFixed(1)}%`); });
    }
    expect(fracos).toEqual([]);
  });
});
