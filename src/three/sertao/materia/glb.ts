// Le os GLB que `tools/sertao/blender/malha.py` grava: um no por nivel de detalhe, atributos em blocos proprios, sem
// extensao alem da quantizacao. Qualquer outra coisa e erro com nome, nunca caixa no lugar da peca.
import { BufferAttribute, BufferGeometry } from 'three';

export interface Ancora { readonly x: number; readonly y: number; readonly z: number }
export interface Parte { readonly nome: string; readonly pivo: readonly [number, number, number]; readonly eixo: readonly [number, number, number] }
export interface Modelo {
  readonly id: string;
  /** Do mais perto para o mais longe. */
  readonly niveis: readonly BufferGeometry[];
  readonly ancoras: Readonly<Record<string, Ancora>>;
  readonly partes: Readonly<Record<string, Parte>>;
  readonly lote: readonly [number, number] | null;
  /** So na gente: a que esqueleto pertence e que clipes usa. */
  readonly familia: string | null;
  readonly jeito: string | null;
}

const NOMES: Readonly<Record<string, string>> = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'aTom', _DADOS: 'aDados', _MARCA: 'aMarca', _OSSOS: 'aOssos', _PESOS: 'aPesos' };
const TAMANHO: Readonly<Record<string, number>> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

interface Acesso { bufferView: number; componentType: number; count: number; type: string; normalized?: boolean; min?: number[]; max?: number[] }
interface Documento {
  accessors: Acesso[]; bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  nodes: { name: string; mesh: number }[]; meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[];
  scenes: { extras?: { id?: string; lote?: [number, number]; ancoras?: Record<string, Ancora>; partes?: Record<string, Parte>; familia?: string; jeito?: string } }[];
}

export function lerGlb(dados: ArrayBuffer, nome: string): Modelo {
  const v = new DataView(dados);
  if (dados.byteLength < 28 || v.getUint32(0, true) !== 0x46546c67) throw new Error(`modelo ${nome}: nao e um GLB`);
  const texto = v.getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(dados, 20, texto))) as Documento;
  const corpo = 20 + texto + 8;
  function ler(i: number): BufferAttribute {
    const a = doc.accessors[i];
    const b = a === undefined ? undefined : doc.bufferViews[a.bufferView];
    const n = a === undefined ? undefined : TAMANHO[a.type];
    if (a === undefined || b === undefined || n === undefined) throw new Error(`modelo ${nome}: acesso ${i} invalido`);
    const de = corpo + (b.byteOffset ?? 0);
    const conta = a.count * n;
    const normal = a.normalized === true;
    switch (a.componentType) {
      case 5126: return new BufferAttribute(new Float32Array(dados.slice(de, de + conta * 4)), n, normal);
      case 5125: return new BufferAttribute(new Uint32Array(dados.slice(de, de + conta * 4)), n, normal);
      case 5123: return new BufferAttribute(new Uint16Array(dados.slice(de, de + conta * 2)), n, normal);
      case 5121: return new BufferAttribute(new Uint8Array(dados.slice(de, de + conta)), n, normal);
      case 5120: {
        // a normal vem de quatro em quatro bytes, com um de folga
        const passo = b.byteStride ?? n;
        const bruto = new Int8Array(dados, de, a.count * passo);
        const junto = new Int8Array(a.count * 4);
        for (let k = 0; k < a.count; k += 1) for (let c = 0; c < n; c += 1) junto[k * 4 + c] = bruto[k * passo + c]!;
        return new BufferAttribute(junto, 4, normal);
      }
      default: throw new Error(`modelo ${nome}: componente ${a.componentType}`);
    }
  }
  const niveis = doc.nodes.map((no) => {
    const p = doc.meshes[no.mesh]?.primitives[0];
    if (p === undefined) throw new Error(`modelo ${nome}: ${no.name} sem malha`);
    const g = new BufferGeometry();
    for (const [semantica, i] of Object.entries(p.attributes)) g.setAttribute(NOMES[semantica] ?? semantica.toLowerCase(), ler(i));
    g.setIndex(ler(p.indices));
    return g;
  });
  if (niveis.length === 0) throw new Error(`modelo ${nome}: sem nivel de detalhe`);
  const e = doc.scenes[0]?.extras ?? {};
  return { id: e.id ?? nome, niveis, ancoras: e.ancoras ?? {}, partes: e.partes ?? {}, lote: e.lote ?? null, familia: e.familia ?? null, jeito: e.jeito ?? null };
}

export async function carregarModelo(url: string, nome: string): Promise<Modelo> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`modelo ${nome}: ${r.status} em ${url}`);
  return lerGlb(await r.arrayBuffer(), nome);
}
