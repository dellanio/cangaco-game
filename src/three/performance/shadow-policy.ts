import type { DirectionalLight, WebGLRenderer } from 'three';

/** Shadow refresh policy: keep the 1024² map, ≤32 units and refresh interval. MIG-007-P adds
 * a conservative unit-geometry budget (static scene casters are accounted separately in GL).
 * Callers that know presentation geometry supply its cached cost; legacy callers default to zero.
 * The map is refreshed when:
 *  - the light (which follows the camera centre) moved,
 *  - the set of unit casters changed,
 *  - the presentation was invalidated (sync/reset/load),
 *  - or `interval` frames elapsed since the last refresh (moving units, animation).
 * interval=1 is the M3 behaviour (every frame). */
export interface ShadowPolicyOptions {
  readonly interval?: number;
  readonly maxCasters?: number;
  readonly maxShadowTriangles?: number;
  readonly enabled?: boolean;
}

export interface ShadowPolicyStats {
  readonly enabled: boolean;
  readonly interval: number;
  readonly maxCasters: number;
  readonly frames: number;
  readonly updates: number;
  readonly casters: number;
  readonly maxShadowTriangles: number;
  readonly triangles: number;
}

export interface ShadowPolicy {
  /** Start a frame: resets the caster budget. */
  begin(): void;
  /** Ask to cast a shadow for unit `id` (already filtered by visibility/onscreen). Respects the budget. */
  requestCaster(id: string, triangles?: number): boolean;
  /** Decide whether the shadow map is re-rendered THIS frame. Call right before renderer.render. */
  commit(): boolean;
  /** Whether the frame being prepared will refresh the shadow map (valid after commit). */
  readonly updating: boolean;
  invalidate(): void;
  stats(): ShadowPolicyStats;
  dispose(): void;
}

export function createShadowPolicy(renderer: WebGLRenderer, light: DirectionalLight, options: ShadowPolicyOptions = {}): ShadowPolicy {
  const enabled = options.enabled ?? true;
  const interval = Math.max(1, Math.floor(options.interval ?? 2));
  const maxCasters = Math.max(0, Math.floor(options.maxCasters ?? 32));
  const maxShadowTriangles = Math.max(0, Math.floor(options.maxShadowTriangles ?? 200_000));
  let triangles = 0;
  const previousAuto = renderer.shadowMap.autoUpdate;
  if (enabled) renderer.shadowMap.autoUpdate = false;
  const casters: string[] = [];
  let lastCasters = '', lastLight = '', sinceUpdate = Infinity, dirty = true;
  let frames = 0, updates = 0, updating = true;
  function lightKey(): string {
    const p = light.position, t = light.target.position;
    return `${p.x},${p.y},${p.z}|${t.x},${t.y},${t.z}`;
  }
  return {
    begin() { casters.length = 0; triangles = 0; },
    requestCaster(id, cost = 0) {
      if (casters.includes(id)) return true;
      if (!Number.isFinite(cost) || cost < 0 || casters.length >= maxCasters || triangles + cost > maxShadowTriangles) return false;
      triangles += cost;
      casters.push(id);
      return true;
    },
    commit() {
      frames++;
      if (!enabled) { updates++; updating = true; return true; }
      const key = casters.join('\n'), lk = lightKey();
      updating = dirty || key !== lastCasters || lk !== lastLight || sinceUpdate + 1 >= interval;
      if (updating) { updates++; sinceUpdate = 0; dirty = false; lastCasters = key; lastLight = lk; }
      else sinceUpdate++;
      renderer.shadowMap.needsUpdate = updating;
      return updating;
    },
    get updating() { return updating; },
    invalidate() { dirty = true; },
    stats: () => ({ enabled, interval, maxCasters, frames, updates, casters: casters.length, maxShadowTriangles, triangles }),
    dispose() { renderer.shadowMap.autoUpdate = previousAuto; },
  };
}
