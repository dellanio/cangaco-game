// Um resumo de tudo o que iria para a placa: malhas a mostra, os numeros de cada copia e as texturas que o estado pinta. A ordem em
// que cada lote nasceu nao conta, so o que ele mostra. Para teste e diagnostico: nada do jogo depende daqui.
import { DataUtils, HalfFloatType } from 'three';
import type { BufferAttribute, DataTexture, InstancedBufferGeometry, Mesh, Scene, Texture, WebGLRenderer } from 'three';
import type { Ambiente } from '../materia/ambiente';
import type { Fileiras } from '../materia/lote-unico';

/** Dois FNV-1a de 32 bits com partidas diferentes: basta para dizer se os bytes sao os mesmos. */
export function marcaDosBytes(a: ArrayBufferView): string {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let h = 0x811c9dc5; let g = 0x9e3779b9;
  for (const x of b) { h = Math.imul(h ^ x, 0x01000193); g = Math.imul(g ^ x, 0x01000193) ^ (g >>> 13); }
  return `${(h >>> 0).toString(16).padStart(8, '0')}${(g >>> 0).toString(16).padStart(8, '0')}`;
}

/** Quantos pontos da textura que esta NA PLACA diferem dos numeros daqui; -1 se ela ainda nao subiu. O resumo la embaixo le os bytes
 *  deste lado, e por isso nao viu os retalhos de altura que caiam no lugar errado: so a placa conta isso. */
export function pontosErradosNaPlaca(renderer: WebGLRenderer, t: DataTexture): number {
  const dona = (renderer.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture;
  if (dona === undefined) return -1;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const { width: w, height: h } = t.image; const daqui = t.image.data as unknown as Uint8Array | Uint16Array;
  const meia = t.type === HalfFloatType; const canais = daqui.length / (w * h);
  const de = meia ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4);
  const quadro = gl.createFramebuffer();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, quadro);
  gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dona, 0);
  gl.readPixels(0, 0, w, h, gl.RGBA, meia ? gl.FLOAT : gl.UNSIGNED_BYTE, de);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  gl.deleteFramebuffer(quadro);
  renderer.resetState();
  let errados = 0;
  for (let i = 0; i < w * h; i += 1) for (let c = 0; c < canais; c += 1) {
    const certo = daqui[i * canais + c]!;
    if (de[i * 4 + c] !== (meia ? DataUtils.fromHalfFloat(certo) : certo)) { errados += 1; break; }
  }
  return errados;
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
