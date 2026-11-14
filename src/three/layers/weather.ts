import * as T from 'three';
import climaVisual from '../../../data/clima-visual.json';
import type { GameState } from '../../sim/state';
import { faseNoTick, pesoDoInverno } from '../../sim/clima';
import type { FaseDoClima } from '../../sim/clima';
import { gotasDaChuva, particulasDoCalor, veuDaEstacao } from '../../render/clima-visual';
import type { ConfigDoClimaVisual, CorComAlfa } from '../../render/clima-visual';
import type { FrameContext, RenderLayer } from './contracts';
import { pontoDoCanvas } from '../projecao';
import { heightAt } from '../relief';

const base = climaVisual as ConfigDoClimaVisual;
/** Three-only override: Phaser's green winter veil turns the 3D ground olive; under the 3D rain an
 * earthy storm grey keeps the wet sertão soil brown. Phaser keeps the data as is. */
const config: ConfigDoClimaVisual = { ...base, veu: { ...base.veu, inverno: { ...base.veu.inverno, cor: '#5a4c40' } } };

export interface WeatherSnapshot {
  readonly tick: number;
  /** `faseNoTick(tick)?.id`; null with the climate off. */
  readonly season: string | null;
  readonly winterWeight: number;
  readonly veil: CorComAlfa | null;
  readonly drops: number;
  readonly heat: number;
  /** Rain is a 3D volume (streaks + ground splashes); intensity = Phaser's drop count / maximum. */
  readonly art: 'chuva-3d-volume';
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

  // Rain: world-space streaks falling through a box around the view centre, animated on the GPU.
  // Depth-tested, so hills and buildings hide the drops behind them and the ground swallows them.
  const STREAKS = 9000, SPLASHES = 700, RAIN = { top: 16, speed: 22, length: 0.9, width: 0.035, wind: new T.Vector2(2.2, 0.8) };
  const quad = new T.InstancedBufferGeometry();
  quad.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  quad.setIndex([0, 1, 2, 2, 1, 3]);
  const seeds = new Float32Array(STREAKS * 4);
  for (let i = 0; i < seeds.length; i++) { let h = Math.imul(i + 1, 0x9e3779b9); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; seeds[i] = (h >>> 0) / 4294967296; }
  quad.setAttribute('aSeed', new T.InstancedBufferAttribute(seeds, 4));
  quad.instanceCount = 0;
  const rainUniforms = {
    uTime: { value: 0 }, uCenter: { value: new T.Vector3() }, uSize: { value: 40 }, uTop: { value: RAIN.top },
    uSpeed: { value: RAIN.speed }, uWind: { value: RAIN.wind }, uLen: { value: RAIN.length }, uWidth: { value: RAIN.width },
    uView: { value: new T.Vector3(0, -1, 0) }, uColor: { value: new T.Color('#c9d4dc') }, uOpacity: { value: 0.32 },
  };
  const rainMaterial = new T.ShaderMaterial({
    uniforms: rainUniforms, transparent: true, depthWrite: false, depthTest: true,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uSize, uTop, uSpeed, uLen, uWidth;
      uniform vec3 uCenter, uView; uniform vec2 uWind;
      varying vec2 vUv;
      void main() {
        vec3 dir = normalize(vec3(uWind.x, -uSpeed, uWind.y));
        float t = fract(aSeed.z + uTime * uSpeed / uTop * (0.85 + 0.3 * aSeed.w));
        // Wrapped in WORLD space: drops stay put while the camera pans, the box just follows.
        vec2 xz = uCenter.xz + (fract(aSeed.xy - uCenter.xz / uSize) - 0.5) * uSize;
        vec3 head = vec3(xz.x, uTop * (1.0 - t), xz.y);
        vec3 side = normalize(cross(dir, uView));
        float len = uLen * (0.7 + 0.6 * aSeed.w);
        vec3 p = head - dir * len * position.y + side * position.x * uWidth;
        vUv = vec2(position.x + 0.5, position.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
        float a = uOpacity * edge * (1.0 - vUv.y) * smoothstep(0.0, 0.15, vUv.y + 0.02);
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const rain = new T.Mesh(quad, rainMaterial);
  rain.name = 'mig-weather-rain'; rain.frustumCulled = false; rain.renderOrder = 900_001;
  rain.userData.rigidRelief = true;
  // Splashes: small rings that open and fade on the ground (lifted onto the relief on the CPU).
  const ring = new T.RingGeometry(0.55, 0.75, 14).rotateX(-Math.PI / 2);
  // Additive: the per-instance tint fades each ring to nothing (black adds no light).
  const splashMaterial = new T.MeshBasicMaterial({ color: '#7d878e', transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  const splashes = new T.InstancedMesh(ring, splashMaterial, SPLASHES);
  splashes.name = 'mig-weather-splash'; splashes.frustumCulled = false; splashes.count = 0; splashes.userData.rigidRelief = true;
  splashes.instanceColor = new T.InstancedBufferAttribute(new Float32Array(SPLASHES * 3), 3);
  const splashState = Array.from({ length: SPLASHES }, (_, i) => ({ x: 0, z: 0, life: (i * 0.618) % 1, rate: 1.6 + ((i * 7919) % 100) / 100 }));
  const dummy = new T.Object3D(), tone = new T.Color();
  let lastMs = 0;

  const maxHeat = config.calor.maximo;
  const heatPositions = new Float32Array(maxHeat * 3);
  const heatGeometry = new T.BufferGeometry();
  heatGeometry.setAttribute('position', new T.BufferAttribute(heatPositions, 3));
  const heatMaterial = new T.PointsMaterial({ ...overlay, color: config.calor.cor, opacity: config.calor.alfa,
    size: config.calor.raioPx * 2, sizeAttenuation: false });
  const heat = new T.Points(heatGeometry, heatMaterial);
  heat.name = 'mig-weather-heat'; heat.frustumCulled = false; heat.renderOrder = 900_002;
  group.add(veil, rain, splashes, heat);

  const v = new T.Vector3();
  let state: GameState | null = null, last: WeatherSnapshot | null = null, disposed = false;

  function toWorld(out: Float32Array, i: number, x: number, y: number, ctx: FrameContext): void {
    const { width, height } = ctx.viewport;
    v.set(x / width * 2 - 1, 1 - y / height * 2, -0.5).unproject(ctx.camera as T.OrthographicCamera);
    out[i] = v.x; out[i + 1] = v.y; out[i + 2] = v.z;
  }
  function drawRain(ctx: FrameContext, intensity: number): void {
    const cam = ctx.camera as T.OrthographicCamera, { width, height } = ctx.viewport;
    const c = pontoDoCanvas(cam, width / 2, height / 2, width, height, false);
    // Box covers the visible ground (orthographic: view size / zoom), with margin for the tilt.
    const size = Math.max(cam.right - cam.left, (cam.top - cam.bottom) * 2) / cam.zoom * 1.3;
    rainUniforms.uCenter.value.set(c.gx, 0, c.gy); rainUniforms.uSize.value = size;
    rainUniforms.uTime.value = (ctx.nowMs / 1000) % 1000;
    cam.getWorldDirection(rainUniforms.uView.value);
    // Constant density per area: zooming out shows more drops, never a sparser curtain.
    quad.instanceCount = Math.min(STREAKS, Math.round(intensity * size * size * 1.6));
    const dt = lastMs ? Math.min(0.1, (ctx.nowMs - lastMs) / 1000) : 0; lastMs = ctx.nowMs;
    const n = Math.min(SPLASHES, Math.round(intensity * size * size * 0.2));
    for (let i = 0; i < n; i++) {
      const sp = splashState[i]!; sp.life += dt * sp.rate;
      if (sp.life >= 1 || sp.x === 0) { sp.life %= 1; sp.x = c.gx + (Math.random() - 0.5) * size; sp.z = c.gy + (Math.random() - 0.5) * size; }
      const k = sp.life, sc = 0.03 + 0.12 * k;
      dummy.position.set(sp.x, heightAt(sp.x, sp.z) + 0.02, sp.z); dummy.scale.set(sc, 1, sc); dummy.updateMatrix();
      splashes.setMatrixAt(i, dummy.matrix); splashes.setColorAt(i, tone.setScalar((1 - k) * (1 - k)));
    }
    splashes.count = n; splashes.instanceMatrix.needsUpdate = true; splashes.instanceColor!.needsUpdate = true;
  }
  function hide(): void { veil.visible = false; quad.instanceCount = 0; splashes.count = 0; heatGeometry.setDrawRange(0, 0); }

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
      // Same intensity as the Phaser rain (drop count over the configured maximum), drawn as a 3D volume.
      const drops = gotasDaChuva(fase, time, width, height, config);
      const intensity = Math.min(1, drops.length / Math.max(1, config.chuva.maximo));
      drawRain(ctx, intensity);
      const particles = particulasDoCalor(fase, time, width, height, config).slice(0, maxHeat);
      particles.forEach((q, i) => toWorld(heatPositions, i * 3, q.x, q.y, ctx));
      heatGeometry.setDrawRange(0, particles.length);
      (heatGeometry.getAttribute('position') as T.BufferAttribute).needsUpdate = true;
      last = { tick: state.tick, season: fase?.id ?? null, winterWeight: pesoDoInverno(fase), veil: tint,
        drops: drops.length, heat: particles.length, art: 'chuva-3d-volume' };
    },
    reset() { state = null; last = null; hide(); },
    dispose() {
      if (disposed) return;
      disposed = true; state = null; last = null;
      group.removeFromParent();
      veilGeometry.dispose(); veilMaterial.dispose(); quad.dispose(); rainMaterial.dispose(); ring.dispose(); splashMaterial.dispose(); splashes.dispose();
      heatGeometry.dispose(); heatMaterial.dispose();
    },
  };
}
