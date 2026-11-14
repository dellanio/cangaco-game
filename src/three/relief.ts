import * as T from 'three';
import { alturasDoMapa, relevoLigadoNoDado, relevoPedido, relevoServeAoMapa } from '../render/relevo';
import { gameData } from '../sim/data';

/** Real relief for the Three.js adapter: the SAME render-only height the Phaser light uses
 * (data/maps/<id>.relevo.json, one value per tile corner), now displacing the world.
 * sim/ never sees it: picking still resolves to a grid cell, only the ray now stops on the relief.
 * Height is in world units (1 tile = 1 unit). */
export const RELIEF = { unitsPerStep: 0.2, smoothPasses: 3 };

let texture: T.DataTexture | null = null;
const size = new T.Vector2(2, 2);
let grid: ReturnType<typeof alturasDoMapa> | null = null, VW = 2, VH = 2, heights = new Float32Array(4);
/** Reads the height for the map being played (the skirmish map or the campaign phase, each with its own
 * emitted relief). Called by the renderer at creation. */
export function configureRelief(): boolean {
  const on = typeof location === 'undefined' ? relevoLigadoNoDado
    : relevoPedido(location.search, relevoLigadoNoDado) && relevoServeAoMapa(gameData.mapa.id);
  grid = on ? alturasDoMapa(gameData.mapa.id) : null;
  VW = grid?.largura ?? 2; VH = grid?.altura ?? 2; heights = new Float32Array(VW * VH);
  top = 0;
  if (grid) {
    for (let i = 0; i < heights.length; i++) heights[i] = grid.h[i]! * RELIEF.unitsPerStep;
    // The source is in whole steps: a few box-blur passes turn the terraces into rolling hills.
    const tmp = new Float32Array(heights.length);
    for (let pass = 0; pass < RELIEF.smoothPasses; pass++) {
      for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
        let sum = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= VW || yy >= VH) continue;
          sum += heights[yy * VW + xx]!; n++;
        }
        tmp[y * VW + x] = sum / n;
      }
      heights.set(tmp);
    }
    for (let i = 0; i < heights.length; i++) top = Math.max(top, heights[i]!);
  }
  texture?.dispose(); texture = null; size.set(VW, VH);
  return grid !== null;
}
export const reliefActive = () => grid !== null;
let top = 0;
/** Highest relief point (0 when flat): the picking ray starts its march here. */
export const maxHeight = () => top;

/** World height at (x, z): bilinear over the tile-corner grid, clamped at the map edge. */
export function heightAt(x: number, z: number): number {
  if (!grid) return 0;
  const fx = Math.min(Math.max(x, 0), VW - 1.0001), fz = Math.min(Math.max(z, 0), VH - 1.0001);
  const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, i = iz * VW + ix;
  return (heights[i]! * (1 - u) + heights[i + 1]! * u) * (1 - v) + (heights[i + VW]! * (1 - u) + heights[i + VW + 1]! * u) * v;
}

/** Height a rigid object sits at over a footprint: the mean of its corners and centre, so a building
 * on a gentle slope neither floats over the low side nor buries the high side much. */
export function footprintHeight(gx: number, gy: number, w: number, h: number): number {
  return (heightAt(gx, gy) + heightAt(gx + w, gy) + heightAt(gx, gy + h) + heightAt(gx + w, gy + h) + 2 * heightAt(gx + w / 2, gy + h / 2)) / 6;
}

/** Corner heights as a float texture (one texel per corner) for shaders that conform to the relief. */
export function reliefTexture(): T.DataTexture {
  if (!texture) {
    texture = new T.DataTexture(heights, VW, VH, T.RedFormat, T.FloatType);
    texture.magFilter = texture.minFilter = T.NearestFilter; texture.needsUpdate = true;
  }
  return texture;
}

const GLSL = `
uniform sampler2D uRelief;
uniform vec2 uReliefSize;
float reliefAt(vec2 p) {
  vec2 f = clamp(p, vec2(0.0), uReliefSize - 1.0001);
  vec2 i = floor(f), t = f - i;
  vec2 px = 1.0 / uReliefSize;
  vec2 c = (i + 0.5) * px;
  float a = texture2D(uRelief, c).r, b = texture2D(uRelief, c + vec2(px.x, 0.0)).r;
  float d = texture2D(uRelief, c + vec2(0.0, px.y)).r, e = texture2D(uRelief, c + px).r;
  return mix(mix(a, b, t.x), mix(d, e, t.x), t.y);
}`;
// Replaces three's project_vertex: lifts every vertex by the relief under its WORLD xz, so flat
// overlays (roads, fields, fog, indicators) and small props hug the ground.
const PROJECT = `
  vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
  #endif
  #ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  #endif
  vec4 reliefWorld = modelMatrix * mvPosition;
  reliefWorld.y += reliefAt(reliefWorld.xz);
  mvPosition = viewMatrix * reliefWorld;
  gl_Position = projectionMatrix * mvPosition;`;

function patchShader(shader: { uniforms: Record<string, T.IUniform>; vertexShader: string }) {
  if (!shader.vertexShader.includes('#include <project_vertex>')) return;
  shader.uniforms.uRelief = { get value() { return reliefTexture(); } } as T.IUniform;
  shader.uniforms.uReliefSize = { value: size };
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>' + GLSL).replace('#include <project_vertex>', PROJECT)
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  worldPosition.y += reliefAt(worldPosition.xz);
#endif`);
}
export function conformMaterial(m: T.Material) {
  if (m.userData.relief) return;
  m.userData.relief = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); patchShader(s); };
  m.customProgramCacheKey = () => prevKey.call(m) + '|relief';
  m.needsUpdate = true;
}
const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
conformMaterial(depth);

/** Conform every mesh under `root` to the relief (vertex shader), shadows included.
 * Objects (or ancestors) with userData.rigidRelief are skipped: they are lifted whole by the caller. */
export function conformTree(root: T.Object3D) {
  if (!grid) return;
  const walk = (o: T.Object3D) => {
    if (o.userData.rigidRelief) return;
    const m = o as T.Mesh;
    if (m.isMesh || (o as T.Points).isPoints || (o as T.Line).isLine) {
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) if (mat && !(mat as T.SpriteMaterial).isSpriteMaterial) conformMaterial(mat);
      if (m.isMesh && m.castShadow && !m.customDepthMaterial) m.customDepthMaterial = depth;
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
}
