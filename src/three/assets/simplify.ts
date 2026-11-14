import * as T from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';

/** Index-only simplification (meshoptimizer): vertices stay, so skinned meshes keep their weights and UVs.
 * Runs once per loaded model, before it is cloned or instanced, so every instance draws the lighter mesh. */
export const simplifierReady: Promise<void> = MeshoptSimplifier.ready;

const triangles = (g: T.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** Lowers `root` to about `maxTriangles` in total, each mesh by the same ratio. Returns the triangles after. */
export function simplifyModel(root: T.Object3D, maxTriangles: number): number {
  const meshes: T.Mesh[] = [];
  root.traverse((o) => { if (o instanceof T.Mesh) meshes.push(o); });
  const total = meshes.reduce((n, m) => n + triangles(m.geometry), 0);
  if (total <= maxTriangles || !MeshoptSimplifier.supported) return total;
  const ratio = maxTriangles / total;
  let after = 0;
  for (const m of meshes) {
    const g = m.geometry;
    const pos = g.getAttribute('position');
    const index = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: pos.count }, (_, i) => i);
    const positions = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { positions[i * 3] = pos.getX(i); positions[i * 3 + 1] = pos.getY(i); positions[i * 3 + 2] = pos.getZ(i); }
    const target = Math.max(3, Math.floor((index.length * ratio) / 3) * 3);
    const [simple] = MeshoptSimplifier.simplify(index, positions, 3, target, 0.02, ['LockBorder']);
    const next = g.clone();
    next.setIndex(new T.BufferAttribute(simple, 1));
    m.geometry = next;
    after += simple.length / 3;
  }
  return after;
}
