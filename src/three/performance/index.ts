import * as T from 'three';
import { createUnitShadowCache } from './unit-shadow-cache';
import { createShadowPolicy } from './shadow-policy';
import type { ShadowPolicy, ShadowPolicyStats } from './shadow-policy';
import { createInstanceCulling, vegetationAssetBatches } from './instance-culling';
import type { InstanceCulling, InstanceCullingStats } from './instance-culling';

export { createShadowPolicy } from './shadow-policy';
export { createInstanceCulling, vegetationAssetBatches } from './instance-culling';

/** MIG-007-I runtime policies, reversible per URL for A/B on the SAME build:
 *  `?perf=off` → M3 behaviour (shadow every frame, every tree instance drawn);
 *  `?perf=shadow` / `?perf=cull` → only that policy; default (no param / `perf=on`) → both.
 *  `?shadowEvery=N` overrides the shadow refresh interval (default 2). */
export interface PerformanceMode { readonly shadow: boolean; readonly cull: boolean; readonly shadowInterval: number }

export function performanceModeFrom(search: string): PerformanceMode {
  const q = new URLSearchParams(search);
  const perf = (q.get('perf') ?? 'on').toLowerCase();
  const n = Number(q.get('shadowEvery'));
  const shadowInterval = Number.isInteger(n) && n >= 1 && n <= 8 ? n : 2;
  if (perf === 'off') return { shadow: false, cull: false, shadowInterval: 1 };
  if (perf === 'shadow') return { shadow: true, cull: false, shadowInterval };
  if (perf === 'cull') return { shadow: false, cull: true, shadowInterval: 1 };
  return { shadow: true, cull: true, shadowInterval };
}

export interface RenderPerformanceStats {
  readonly mode: PerformanceMode;
  readonly shadow: ShadowPolicyStats;
  readonly unitShadowCache: { readonly scans: number; readonly writes: number };
  readonly culling: InstanceCullingStats;
  readonly memory: { readonly geometries: number; readonly textures: number; readonly programs: number };
}

export interface RenderPerformance {
  readonly mode: PerformanceMode;
  readonly shadow: ShadowPolicy;
  readonly culling: InstanceCulling;
  /** Start of frame (caster budget). */
  begin(): void;
  /** Ask whether unit `id` (visible and on screen) may cast a shadow this frame (≤ maxCasters). */
  requestCaster(id: string): boolean;
  /** Stable order comes from the unit map; only visible onscreen units compete. */
  setUnitCaster(id: string, root: T.Object3D, eligible: boolean): void;
  releaseUnit(root: T.Object3D): void;
  /** Right before renderer.render: decide shadow refresh, then cull instances for this frame. */
  beforeRender(camera: T.Camera): void;
  /** Presentation changed (sync/reset/load): the next frame refreshes the shadow map. */
  invalidate(): void;
  stats(): RenderPerformanceStats;
  dispose(): void;
}

export interface RenderPerformanceOptions {
  readonly renderer: T.WebGLRenderer;
  readonly scene: T.Scene;
  readonly light: T.DirectionalLight;
  readonly mode?: PerformanceMode;
  readonly maxCasters?: number;
  readonly maxShadowTriangles?: number;
}

declare global { interface Window { __migPerf?: () => RenderPerformanceStats } }

export function createRenderPerformance(options: RenderPerformanceOptions): RenderPerformance {
  const { renderer, scene, light } = options;
  const mode = options.mode ?? performanceModeFrom(typeof location === 'undefined' ? '' : location.search);
  const shadow = createShadowPolicy(renderer, light, { enabled: mode.shadow, interval: mode.shadowInterval, maxCasters: options.maxCasters ?? 32, maxShadowTriangles: mode.shadow ? (options.maxShadowTriangles ?? 200_000) : Number.MAX_SAFE_INTEGER });
  const unitShadows = createUnitShadowCache();
  const culling = createInstanceCulling(vegetationAssetBatches(scene), mode.cull);
  function lightFrustum(): T.Frustum {
    light.updateMatrixWorld(); light.target.updateMatrixWorld();
    light.shadow.updateMatrices(light);
    return light.shadow.getFrustum();
  }
  const perf: RenderPerformance = {
    mode, shadow, culling,
    begin: () => shadow.begin(),
    requestCaster: id => shadow.requestCaster(id),
    setUnitCaster(id, root, eligible) { unitShadows.set(root, eligible && shadow.requestCaster(id, unitShadows.triangles(root))); },
    releaseUnit(root) { unitShadows.forget(root); },
    beforeRender(camera) {
      const updating = shadow.commit();
      if (mode.cull) culling.apply(camera, updating && light.castShadow ? lightFrustum() : null);
    },
    invalidate: () => shadow.invalidate(),
    stats: () => ({ mode, shadow: shadow.stats(), unitShadowCache: unitShadows.stats(), culling: culling.stats(), memory: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 } }),
    dispose() { culling.restore(); shadow.dispose(); if (typeof window !== 'undefined' && window.__migPerf === perf.stats) delete window.__migPerf; },
  };
  if (typeof window !== 'undefined') window.__migPerf = perf.stats;
  return perf;
}
