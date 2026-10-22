import type { DirectionalLight, WebGLRenderer } from 'three';

/** MIG-007-I: measured shadow throttle. The 1024² map and the ≤32 unit-caster budget are unchanged;
 * only HOW OFTEN the map is re-rendered changes. The map is refreshed when:
 *  - the light (which follows the camera centre) moved,
 *  - the set of unit casters changed,
 *  - the presentation was invalidated (sync/reset/load),
 *  - or `interval` frames elapsed since the last refresh (moving units, animation).
 * interval=1 is the M3 behaviour (every frame). */
export interface ShadowPolicyOptions {
  readonly interval?: number;
  readonly maxCasters?: number;
  readonly enabled?: boolean;
}

export interface ShadowPolicyStats {
  readonly enabled: boolean;
  readonly interval: number;
  readonly maxCasters: number;
  readonly frames: number;
  readonly updates: number;
  readonly casters: number;
}

export interface ShadowPolicy {
  /** Start a frame: resets the caster budget. */
  begin(): void;
  /** Ask to cast a shadow for unit `id` (already filtered by visibility/onscreen). Respects the budget. */
  requestCaster(id: string): boolean;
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
  const previousAuto = renderer.shadowMap.autoUpdate;
  if (enabled) renderer.shadowMap.autoUpdate = false;
  let casters: string[] = [], lastCasters = '', lastLight = '', sinceUpdate = Infinity, dirty = true;
  let frames = 0, updates = 0, updating = true;
  function lightKey(): string {
    const p = light.position, t = light.target.position;
    return `${p.x},${p.y},${p.z}|${t.x},${t.y},${t.z}`;
  }
  return {
    begin() { casters = []; },
    requestCaster(id) {
      if (casters.length >= maxCasters) return false;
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
    stats: () => ({ enabled, interval, maxCasters, frames, updates, casters: casters.length }),
    dispose() { renderer.shadowMap.autoUpdate = previousAuto; },
  };
}
