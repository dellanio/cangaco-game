// Um resumo de tudo o que iria para a placa: malhas a mostra, os numeros de cada copia e as texturas que o estado pinta. A ordem em
// que cada lote nasceu nao conta, so o que ele mostra. Para teste e diagnostico: nada do jogo depende daqui.
import type { BufferAttribute, InstancedBufferGeometry, Mesh, Scene, Texture } from 'three';
import type { Ambiente } from '../materia/ambiente';
import type { Fileiras } from '../materia/lote-unico';

/** Dois FNV-1a de 32 bits com partidas diferentes: basta para dizer se os bytes sao os mesmos. */
export function marcaDosBytes(a: ArrayBufferView): string {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let h = 0x811c9dc5; let g = 0x9e3779b9;
  for (const x of b) { h = Math.imul(h ^ x, 0x01000193); g = Math.imul(g ^ x, 0x01000193) ^ (g >>> 13); }
  return `${(h >>> 0).toString(16).padStart(8, '0')}${(g >>> 0).toString(16).padStart(8, '0')}`;
}

export function resumoDaCena(cena: Scene, ambiente: Ambiente, chao: readonly Texture[]): Record<string, string> {
  const partes: Record<string, string> = {};
  const malhas: string[] = [];
  cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const unico = m.userData['copias'] as Fileiras | undefined;
    if (unico !== undefined) {
      unico.dados.forEach((d, i) => { const n = unico.quantas[i]!; if (n > 0) malhas.push(`lote unico, malha ${String(i)} x ${String(n)}: ${marcaDosBytes(d.subarray(0, n * unico.passo))}`); });
      return;
    }
    const g = m.geometry as InstancedBufferGeometry;
    const copias = g.isInstancedBufferGeometry ? g.instanceCount : 1;
    const numeros = Object.entries(g.attributes).filter(([, a]) => (a as { isInstancedBufferAttribute?: boolean }).isInstancedBufferAttribute === true)
      .map(([nome, a]) => { const b = a as BufferAttribute; return `${nome}:${marcaDosBytes((b.array as Float32Array).subarray(0, Math.min(copias, b.count) * b.itemSize))}`; });
    malhas.push(`${String(g.index?.count ?? 0)} indices x ${String(copias)}: ${numeros.join(' ')}`);
  });
  malhas.sort().forEach((m, i) => { partes[`malha ${String(i)}`] = m; });
  for (const [nome, u] of Object.entries(ambiente)) {
    const textura = (u as { value?: unknown }).value as Texture | undefined;
    if (textura?.isTexture && nome !== 'uCor' && nome !== 'uRelevo' && nome !== 'uRuido') partes[`textura ${nome}`] = marcaDosBytes((textura.image as { data: Uint8Array }).data);
  }
  partes['chao'] = chao.map((t) => marcaDosBytes((t.image as { data: Uint8Array }).data)).join(' ');
  return partes;
}
