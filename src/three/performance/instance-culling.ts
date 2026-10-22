import * as T from 'three';

/** MIG-007-I: per-instance culling for static asset InstancedMesh batches (trees).
 * The owning layer (vegetation) stays the source of truth: whenever it rewrites a mesh (version bump or a
 * count we did not set), the full instance list is snapshotted again. Each frame only the instances whose
 * bounding sphere intersects the camera frustum — plus the light frustum on frames that re-render the
 * shadow map — are compacted to the front of the buffer, in the original order. Off-frustum instances are
 * not visible, so the image does not change; only vertex work outside the view is skipped. */
export interface InstanceCullingStats {
  readonly enabled: boolean;
  readonly meshes: number;
  readonly source: number;
  readonly drawn: number;
  readonly rewrites: number;
}

export interface InstanceCulling {
  apply(camera: T.Camera, shadowFrustum: T.Frustum | null): void;
  stats(): InstanceCullingStats;
  /** Restore every tracked mesh to its full snapshot (used by perf=off at runtime and by dispose). */
  restore(): void;
}

interface Track { source: Float32Array; count: number; ownVersion: number; ownCount: number; drawn: readonly number[] }

export function createInstanceCulling(select: () => Iterable<T.InstancedMesh>, enabled = true): InstanceCulling {
  const tracks = new WeakMap<T.InstancedMesh, Track>();
  const live = new Set<T.InstancedMesh>();
  const frustum = new T.Frustum(), matrix = new T.Matrix4(), instance = new T.Matrix4(), sphere = new T.Sphere();
  let rewrites = 0, source = 0, drawn = 0;

  function track(mesh: T.InstancedMesh): Track {
    let t = tracks.get(mesh);
    const changedByOwner = !t || mesh.instanceMatrix.version !== t.ownVersion || mesh.count !== t.ownCount;
    if (changedByOwner) {
      t = { source: mesh.instanceMatrix.array.slice(0, mesh.count * 16) as Float32Array, count: mesh.count, ownVersion: mesh.instanceMatrix.version, ownCount: mesh.count, drawn: Array.from({ length: mesh.count }, (_, i) => i) };
      tracks.set(mesh, t);
    }
    return t!;
  }
  function write(mesh: T.InstancedMesh, t: Track, keep: readonly number[]): void {
    if (keep.length === t.drawn.length && keep.every((v, i) => v === t.drawn[i])) return;
    const array = mesh.instanceMatrix.array as Float32Array;
    keep.forEach((src, dst) => array.set(t.source.subarray(src * 16, src * 16 + 16), dst * 16));
    mesh.count = keep.length;
    mesh.instanceMatrix.needsUpdate = true;
    t.ownVersion = mesh.instanceMatrix.version; t.ownCount = mesh.count; t.drawn = keep;
    rewrites++;
  }
  return {
    apply(camera, shadowFrustum) {
      if (!enabled) return;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      source = 0; drawn = 0; live.clear();
      for (const mesh of select()) {
        live.add(mesh);
        const t = track(mesh);
        const geometry = mesh.geometry;
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        mesh.updateWorldMatrix(true, false);
        const keep: number[] = [];
        for (let i = 0; i < t.count; i++) {
          instance.fromArray(t.source, i * 16).premultiply(mesh.matrixWorld);
          sphere.copy(geometry.boundingSphere!).applyMatrix4(instance);
          if (frustum.intersectsSphere(sphere) || (shadowFrustum?.intersectsSphere(sphere) ?? false)) keep.push(i);
        }
        write(mesh, t, keep);
        source += t.count; drawn += keep.length;
      }
    },
    stats: () => ({ enabled, meshes: live.size, source, drawn, rewrites }),
    restore() {
      for (const mesh of live) { const t = tracks.get(mesh); if (t) write(mesh, t, Array.from({ length: t.count }, (_, i) => i)); }
    },
  };
}

/** Default selection: asset batches (not proxies: those carry per-instance colours) under the vegetation root. */
export function vegetationAssetBatches(scene: T.Object3D, rootName = 'mig-vegetation'): () => T.InstancedMesh[] {
  return () => {
    const root = scene.getObjectByName(rootName);
    if (!root) return [];
    return root.children.filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh && o.instanceColor === null && String(o.userData.migArt ?? '').startsWith('asset:'));
  };
}
