import * as T from 'three';
import climaVisual from '../../../data/clima-visual.json';
import type { GameState } from '../../sim/state';
import { faseNoTick, pesoDoInverno } from '../../sim/clima';
import type { FaseDoClima } from '../../sim/clima';
import { gotasDaChuva, particulasDoCalor, veuDaEstacao } from '../../render/clima-visual';
import type { ConfigDoClimaVisual, CorComAlfa } from '../../render/clima-visual';
import type { FrameContext, RenderLayer } from './contracts';

const config = climaVisual as ConfigDoClimaVisual;

export interface WeatherSnapshot {
  readonly tick: number;
  /** `faseNoTick(tick)?.id`; null with the climate off. */
  readonly season: string | null;
  readonly winterWeight: number;
  readonly veil: CorComAlfa | null;
  readonly drops: number;
  readonly heat: number;
  /** Phaser's soft 3-plane rain finish (chuva-suave) is NOT migrated: plain segments, same paths/count. */
  readonly art: 'proxy:linhas-e-pontos';
}

export interface WeatherLayer extends RenderLayer {
  readonly group: T.Group;
  snapshot(): WeatherSnapshot | null;
}

/** Screen-space season overlay (veil, rain, heat) from data/clima-visual.json and the original pure
 * functions. Drawn on a camera-facing plane by unprojection; the camera is only READ. Weather is global
 * in the original (not fogged), so the visibility mask is intentionally not consulted here. */
export function createWeatherLayer(scene: T.Scene): WeatherLayer {
  const group = new T.Group();
  group.name = 'mig-weather';
  group.renderOrder = 900_000;
  scene.add(group);
  const overlay = { depthTest: false, depthWrite: false, transparent: true, toneMapped: false } as const;

  const veilGeometry = new T.BufferGeometry();
  veilGeometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(12), 3));
  veilGeometry.setIndex([0, 2, 1, 1, 2, 3]);
  const veilMaterial = new T.MeshBasicMaterial({ ...overlay, side: T.DoubleSide });
  const veil = new T.Mesh(veilGeometry, veilMaterial);
  veil.name = 'mig-weather-veil'; veil.frustumCulled = false; veil.renderOrder = 900_000; veil.visible = false;

  const maxDrops = config.chuva.maximo;
  const rainPositions = new Float32Array(maxDrops * 6);
  const rainGeometry = new T.BufferGeometry();
  rainGeometry.setAttribute('position', new T.BufferAttribute(rainPositions, 3));
  const rainMaterial = new T.LineBasicMaterial({ ...overlay, color: config.chuva.cor, opacity: config.chuva.alfa });
  const rain = new T.LineSegments(rainGeometry, rainMaterial);
  rain.name = 'mig-weather-rain'; rain.frustumCulled = false; rain.renderOrder = 900_001;

  const maxHeat = config.calor.maximo;
  const heatPositions = new Float32Array(maxHeat * 3);
  const heatGeometry = new T.BufferGeometry();
  heatGeometry.setAttribute('position', new T.BufferAttribute(heatPositions, 3));
  const heatMaterial = new T.PointsMaterial({ ...overlay, color: config.calor.cor, opacity: config.calor.alfa,
    size: config.calor.raioPx * 2, sizeAttenuation: false });
  const heat = new T.Points(heatGeometry, heatMaterial);
  heat.name = 'mig-weather-heat'; heat.frustumCulled = false; heat.renderOrder = 900_002;
  group.add(veil, rain, heat);

  const v = new T.Vector3();
  let state: GameState | null = null, last: WeatherSnapshot | null = null, disposed = false;

  function toWorld(out: Float32Array, i: number, x: number, y: number, ctx: FrameContext): void {
    const { width, height } = ctx.viewport;
    v.set(x / width * 2 - 1, 1 - y / height * 2, -0.5).unproject(ctx.camera as T.OrthographicCamera);
    out[i] = v.x; out[i + 1] = v.y; out[i + 2] = v.z;
  }
  function hide(): void { veil.visible = false; rainGeometry.setDrawRange(0, 0); heatGeometry.setDrawRange(0, 0); }

  return {
    group,
    snapshot: () => last,
    sync(_previous, current) { state = current; },
    draw(ctx) {
      if (disposed) return;
      if (!state) { hide(); last = null; return; }
      const fase: FaseDoClima | null = faseNoTick(state.tick);
      const time = state.tick + ctx.alpha;
      const { width, height } = ctx.viewport;
      const tint = veuDaEstacao(fase, config);
      veil.visible = tint !== null && tint.alfa > 0;
      if (tint && veil.visible) {
        const p = veilGeometry.getAttribute('position') as T.BufferAttribute;
        const arr = p.array as Float32Array;
        toWorld(arr, 0, 0, 0, ctx); toWorld(arr, 3, width, 0, ctx); toWorld(arr, 6, 0, height, ctx); toWorld(arr, 9, width, height, ctx);
        p.needsUpdate = true;
        veilMaterial.color.set(tint.cor); veilMaterial.opacity = tint.alfa;
      }
      const drops = gotasDaChuva(fase, time, width, height, config).slice(0, maxDrops);
      drops.forEach((g, i) => { toWorld(rainPositions, i * 6, g.x, g.y, ctx); toWorld(rainPositions, i * 6 + 3, g.x + g.dx, g.y + g.dy, ctx); });
      rainGeometry.setDrawRange(0, drops.length * 2);
      (rainGeometry.getAttribute('position') as T.BufferAttribute).needsUpdate = true;
      const particles = particulasDoCalor(fase, time, width, height, config).slice(0, maxHeat);
      particles.forEach((q, i) => toWorld(heatPositions, i * 3, q.x, q.y, ctx));
      heatGeometry.setDrawRange(0, particles.length);
      (heatGeometry.getAttribute('position') as T.BufferAttribute).needsUpdate = true;
      last = { tick: state.tick, season: fase?.id ?? null, winterWeight: pesoDoInverno(fase), veil: tint,
        drops: drops.length, heat: particles.length, art: 'proxy:linhas-e-pontos' };
    },
    reset() { state = null; last = null; hide(); },
    dispose() {
      if (disposed) return;
      disposed = true; state = null; last = null;
      group.removeFromParent();
      veilGeometry.dispose(); veilMaterial.dispose(); rainGeometry.dispose(); rainMaterial.dispose();
      heatGeometry.dispose(); heatMaterial.dispose();
    },
  };
}
