import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { simplifierReady, simplifyModel } from './simplify';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AssetInstance, AssetProvider } from './catalog';

/** MIG-007-I: single shared asset cache for the Three renderer.
 * - one GLB load per type (in-flight and completed loads deduplicated; a failed load can be retried);
 * - geometry, materials and textures are SHARED by every instance (SkeletonUtils.clone shares them);
 * - each instance owns its skeleton (its own pose/bone texture), released by `release`;
 * - `dispose` frees the shared GPU resources exactly once, after every instance/layer is gone. */
export interface AssetLoaderOptions {
  /** type → file name under `baseUrl`. */
  readonly files: Readonly<Record<string, string>>;
  readonly baseUrl: string;
  /** Injected for tests; defaults to GLTFLoader.loadAsync. */
  readonly loadGltf?: (url: string) => Promise<Pick<GLTF, 'scene' | 'animations'>>;
  /** Called once per successful load (composition counts loaded models). */
  readonly onLoaded?: (type: string) => void;
  /** Triangle budget per type: a model above it is simplified once, on load (`simplify.ts`). */
  readonly maxTriangles?: (type: string) => number | undefined;
}

export interface AssetLoaderStats {
  readonly types: number;
  readonly liveInstances: number;
  readonly sharedGeometries: number;
  readonly sharedMaterials: number;
  readonly sharedTextures: number;
  readonly releasedSkeletons: number;
}

export interface AssetLoader extends AssetProvider {
  /** Stop/uncache the mixer (if any), dispose the instance-owned skeletons and detach the object.
   * Shared geometry/material/texture stay in the cache. Idempotent. */
  release(object: T.Object3D, mixer?: T.AnimationMixer | null): void;
  stats(): AssetLoaderStats;
}

type Loaded = Pick<GLTF, 'scene' | 'animations'>;

function sharedResources(cache: Iterable<Loaded>) {
  const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>(), textures = new Set<T.Texture>();
  for (const asset of cache) asset.scene.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(m);
      for (const value of Object.values(m)) if (value instanceof T.Texture) textures.add(value);
    }
  });
  return { geometries, materials, textures };
}

export function createAssetLoader(options: AssetLoaderOptions): AssetLoader {
  const cache = new Map<string, Loaded>();
  const pending = new Map<string, Promise<void>>();
  const instances = new Set<T.Object3D>();
  let disposed = false, releasedSkeletons = 0;
  let gltfLoader: GLTFLoader | null = null;
  const gltf = options.loadGltf ?? ((url: string) => (gltfLoader ??= new GLTFLoader()).loadAsync(url));
  function disposeShared(): void {
    const { geometries, materials, textures } = sharedResources(cache.values());
    for (const t of textures) t.dispose();
    for (const m of materials) m.dispose();
    for (const g of geometries) g.dispose();
    cache.clear();
  }
  const loader: AssetLoader = {
    load(type) {
      const existing = pending.get(type);
      if (existing) return existing;
      const file = options.files[type];
      if (!file) return Promise.reject(new Error(`Unknown visual asset: ${type}`));
      const budget = options.maxTriangles?.(type);
      const promise = gltf(`${options.baseUrl}meshy/${file}`).then(async asset => {
        if (budget !== undefined) { await simplifierReady; simplifyModel(asset.scene, budget); }
        cache.set(type, asset);
        if (disposed) { disposeShared(); return; }
        options.onLoaded?.(type);
      }, error => { pending.delete(type); throw error; });
      pending.set(type, promise);
      return promise;
    },
    has: type => cache.has(type),
    instantiate(type): AssetInstance | null {
      const asset = cache.get(type);
      if (!asset || disposed) return null;
      const object = clone(asset.scene);
      instances.add(object);
      return { object, clips: asset.animations };
    },
    release(object, mixer) {
      if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(object); }
      const skeletons = new Set<T.Skeleton>();
      object.traverse(o => { if (o instanceof T.SkinnedMesh) skeletons.add(o.skeleton); });
      for (const s of skeletons) { s.dispose(); releasedSkeletons++; }
      object.removeFromParent();
      instances.delete(object);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeShared();
      instances.clear();
    },
    stats() {
      const { geometries, materials, textures } = sharedResources(cache.values());
      return { types: cache.size, liveInstances: instances.size, sharedGeometries: geometries.size, sharedMaterials: materials.size, sharedTextures: textures.size, releasedSkeletons };
    },
  };
  return loader;
}
