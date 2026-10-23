import * as T from 'three';

interface Entry { readonly meshes: readonly T.Mesh[]; readonly triangles: number; cast: boolean | null }
export interface UnitShadowCache {
  /** Geometry/hierarchy is immutable after load. Call forget before a real hierarchy/geometry change. */
  triangles(root: T.Object3D): number;
  set(root: T.Object3D, cast: boolean): void;
  forget(root: T.Object3D): void;
  stats(): { scans: number; writes: number };
}

/** Weak keys never retain removed presentations. Count every mesh conservatively, including hidden
 * descendants: animated bounds/frustum/material visibility can only reduce submitted shadow work. */
export function createUnitShadowCache(): UnitShadowCache {
  const entries = new WeakMap<T.Object3D, Entry>();
  let scans = 0, writes = 0;
  function entry(root: T.Object3D): Entry {
    let e = entries.get(root);
    if (e) return e;
    const meshes: T.Mesh[] = [];
    let triangles = 0;
    root.traverse(object => {
      if (!(object instanceof T.Mesh)) return;
      meshes.push(object);
      const g = object.geometry;
      const count = g.index?.count ?? g.attributes.position?.count ?? 0;
      const start = Math.max(0, g.drawRange.start), end = Math.min(count, start + g.drawRange.count);
      // Multi-material meshes submit each group separately (including overlapping groups).
      const ranges = Array.isArray(object.material) ? g.groups : [{ start: 0, count }];
      for (const range of ranges) {
        const indices = Math.max(0, Math.min(end, range.start + range.count) - Math.max(start, range.start));
        triangles += Math.floor(indices / 3) * (object instanceof T.InstancedMesh ? object.count : 1);
      }
    });
    e = { meshes, triangles, cast: null }; entries.set(root, e); scans++;
    return e;
  }
  return {
    triangles: root => entry(root).triangles,
    set(root, cast) { const e = entry(root); if (e.cast === cast) return; for (const mesh of e.meshes) { mesh.castShadow = cast; writes++; } e.cast = cast; },
    forget(root) { entries.delete(root); },
    stats: () => ({ scans, writes }),
  };
}
