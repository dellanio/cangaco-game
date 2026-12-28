// O contorno de uma pessoa parada, como a camera do jogo a ve: a malha de perto, na pose de repouso, sem cor nem luz. So para os testes.
import type { Modelo } from '../../src/three/sertao/materia/glb';
import type { Esqueleto } from './esqueleto';
import type { Clipe } from '../../src/three/sertao/gente/poses';

const TILTE = (52 * Math.PI) / 180;
/** Meia-largura da folha, em celulas: cabe a haste mais comprida. */
const MEIA = 1.5;
/** Grupo da malha que so aparece com o tiro armado (`MOSTRA.projetil`). */
const PROJETIL = 2;

/** `px` pontos por celula; 1 onde ha corpo ou arma. O pe fica sempre no mesmo ponto da folha. */
export function silhueta(m: Modelo, e: Esqueleto, clipe: Clipe, giro: number, px: number, nivel = 0): Uint8Array {
  const g = m.niveis[nivel]!; const lado = Math.ceil(MEIA * 2 * px);
  const [pos, ossos, dados] = [g.attributes['position']!, g.attributes['aOssos']!, g.attributes['aDados']!];
  const [c, s] = [Math.cos(giro), Math.sin(giro)];
  const x = new Float64Array(pos.count); const y = new Float64Array(pos.count);
  for (let i = 0; i < pos.count; i += 1) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)] as const; const k = ossos.getZ(i);
    const a = e.noClipe(clipe, 0, ossos.getX(i), p); const b = k > 0.999 ? a : e.noClipe(clipe, 0, ossos.getY(i), p);
    const [qx, qy, qz] = a.map((v, j) => v * k + b[j]! * (1 - k)) as [number, number, number];
    x[i] = (c * qx + s * qz + MEIA) * px;
    y[i] = ((c * qz - s * qx) * Math.sin(TILTE) - qy * Math.cos(TILTE) + MEIA) * px;
  }
  const folha = new Uint8Array(lado * lado); const indice = g.index!;
  for (let t = 0; t < indice.count; t += 3) {
    const [a, b, d] = [indice.getX(t), indice.getX(t + 1), indice.getX(t + 2)];
    if (Math.round(dados.getY(a)) === PROJETIL) continue;
    const area = (x[b]! - x[a]!) * (y[d]! - y[a]!) - (x[d]! - x[a]!) * (y[b]! - y[a]!);
    if (Math.abs(area) < 1e-9) continue;
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(x[a]!, x[b]!, x[d]!))), Math.min(lado - 1, Math.ceil(Math.max(x[a]!, x[b]!, x[d]!)))];
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(y[a]!, y[b]!, y[d]!))), Math.min(lado - 1, Math.ceil(Math.max(y[a]!, y[b]!, y[d]!)))];
    for (let v = y0; v <= y1; v += 1) for (let u = x0; u <= x1; u += 1) {
      const [px0, py0] = [u + 0.5, v + 0.5];
      const w0 = ((x[b]! - px0) * (y[d]! - py0) - (x[d]! - px0) * (y[b]! - py0)) / area;
      const w1 = ((x[d]! - px0) * (y[a]! - py0) - (x[a]! - px0) * (y[d]! - py0)) / area;
      if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) folha[v * lado + u] = 1;
    }
  }
  return folha;
}

/** A parte que nao coincide, sobre a area da maior. */
export function diferenca(a: Uint8Array, b: Uint8Array): number {
  let [na, nb, fora] = [0, 0, 0];
  for (let i = 0; i < a.length; i += 1) { na += a[i]!; nb += b[i]!; if (a[i] !== b[i]) fora += 1; }
  return fora / Math.max(na, nb);
}
