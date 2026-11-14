import * as T from 'three';
import { heightAt } from '../relief';
/** Ground mesh resolution per tile and the slope (height change per tile) drawn as bare rock. */
const RELIEF_SUB = 2, SLOPE_FULL = 0.35;
import agua from '../../../data/agua.json';
import type { GameState, RecursoNoTile } from '../../sim/state';
import type { TerrenoDeMapa } from '../../sim/data/types';
import { gameData } from '../../sim/data';
import { ehTransponivel, tipoDoTile } from '../../sim/mapa';
import { tileAndavel } from '../../sim/pathfinding';
import { recursoBloqueiaPasso } from '../../sim/recursos';
import { terrenoDeRender } from '../../render/mapa';
import { varianteDaAgua } from '../../render/agua-viva';
import { pontesDiagonais, tileDeChave } from '../../sim/estradas';
import theme from '../../../data/theme-sertao.json';
import type { RenderLayer } from './contracts';

/** What the original grid says about one tile. Every field comes from sim/render functions. */
export interface TileReading {
  readonly gx: number;
  readonly gy: number;
  /** Same index/vocabulary as the A* (`TERRENOS_DE_MAPA`). */
  readonly terrain: TerrenoDeMapa | null;
  /** `terrain.intransponivel` (map only). */
  readonly passableTerrain: boolean;
  /** `tileAndavel(state, tile, 'livre')`: terrain + standing resource + building footprints. */
  readonly walkable: boolean;
  readonly resource: RecursoNoTile | null;
  readonly resourceBlocksStep: boolean;
  /** Original screen variant from data/agua.json; null on non-water tiles. */
  readonly waterVariant: string | null;
}

export interface TerrainLayer extends RenderLayer {
  readonly mesh: T.Mesh;
  readonly width: number;
  readonly height: number;
  /** Water tiles counted from the original terrain codes. */
  readonly waterTiles: number;
  /** Theme colours per tile, dressed by a procedural shader (soft borders, dirt detail, road mask). */
  readonly art: 'procedural:sertao';
  describeTile(gx: number, gy: number): TileReading | null;
}

const WATER = terrenoDeRender.tipos.indexOf('agua');
/** Road mask resolution: texels per tile, so diagonal links fill the shared corner. */
const ROAD_RES = 4;

// Greyscale dirt: fine grain, pebbles and dry cracks. Read as a multiplier (.r), so no colour space.
function detailTexture(): T.CanvasTexture {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!;
  let seed = 7; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) { const v = 110 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 140; i++) {
    const x = r() * n, y = r() * n, s = 1.5 + r() * 3.5, v = 150 + r() * 70 | 0, a = r() * 3;
    g.fillStyle = 'rgba(40,40,40,.35)'; g.beginPath(); g.ellipse(x + 1, y + 1, s, s * .75, a, 0, Math.PI * 2); g.fill();
    g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, s, s * .75, a, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(50,50,50,.35)'; g.lineWidth = .8;
  for (let i = 0; i < 18; i++) { let x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 26; y += (r() - .5) * 26; g.lineTo(x, y); } g.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; return t;
}

const GROUND_COMMON = /* glsl */`
uniform vec2 uSize; uniform sampler2D uRoads; uniform sampler2D uDetail; uniform sampler2D uCobble; uniform vec3 uRoad; uniform vec3 uWater; uniform float uTime; uniform sampler2D uWaterMask;
float gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y); }
float gFbm(vec2 p){ return 0.5 * gNoise(p) + 0.25 * gNoise(p * 2.03) + 0.125 * gNoise(p * 4.01) + 0.125 * gNoise(p * 8.07); }
// Water after the NAGI ocean study (noxelwork.com/nagi-ocean): a sum of directional Gerstner-style waves plus
// short ripples gives the surface slope; depth (distance to shore) drives absorption, and shore foam is broken by fbm.
// Water mask: one texel per tile (1 = agua), linear filtered so the shore is a soft ramp.
float gWet(vec2 uv){ return smoothstep(0.25, 0.75, texture2D(uWaterMask, uv).r); }
vec2 gWaveSlope(vec2 p, float t){
  vec2 s = vec2(0.0);
  for (int i = 0; i < 7; i++){ float fi = float(i); float a = fi * 2.399 + 0.4; vec2 d = vec2(cos(a), sin(a));
    float k = 1.3 * pow(1.38, fi), amp = 0.16 / pow(1.45, fi); s += d * amp * k * cos(dot(d, p) * k - sqrt(9.81 * k) * t * 0.35 + fi * 1.7); }
  for (int i = 0; i < 12; i++){ float fi = float(i); float a = fi * 1.618 * 3.1416; vec2 d = vec2(cos(a), sin(a));
    float k = 9.0 * pow(1.22, fi); s += d * 0.03 * cos(dot(d, p + gNoise(p * 0.5 + t * 0.1) * 1.5) * k - sqrt(9.81 * k) * t * 0.25); }
  return s;
}
vec2 wSlope; float wIs;`;

// Replaces map_fragment. world = tile units. Warped lookup softens the grid into irregular borders;
// macro + grain give tone variation; the road mask paints packed earth with ragged edges and ruts.
const GROUND_MAP = /* glsl */`
  vec2 world = vMapUv * uSize;
  vec2 warp = vec2(gFbm(world * 0.7), gFbm(world * 0.7 + 17.3)) - 0.5;
  vec4 tileCol = texture2D(map, vMapUv + warp * 0.55 / uSize);
  float isWater = gWet(vMapUv + warp * 0.55 / uSize);
  float grain = texture2D(uDetail, world * 0.5).r, coarse = texture2D(uDetail, world * 0.13 + 0.37).r;
  float macro = gFbm(world * 0.08);
  // Sertão: the olive grass tiles become dry golden-ochre straw with dark scrub speckles.
  float green = smoothstep(0.0, 0.05, min(tileCol.g - tileCol.r, tileCol.g - tileCol.b));
  vec3 straw = mix(vec3(0.58, 0.40, 0.19), vec3(0.86, 0.66, 0.34), gFbm(world * 0.23 + 9.0));
  float scrub = smoothstep(0.66, 0.78, gNoise(world * 2.7 + 3.0)) * 0.55;
  straw = mix(straw, vec3(0.30, 0.25, 0.14), scrub);
  vec3 baseCol = mix(tileCol.rgb, straw * 1.25, green);
  vec3 land = baseCol * (0.82 + 0.36 * macro) * (0.72 + 0.56 * mix(grain, coarse, 0.35));
  land = mix(land, land * vec3(1.06, 0.98, 0.86), smoothstep(0.55, 0.8, gFbm(world * 0.21 + 5.0)));
  // Bare-earth patches: the caatinga ground shows through the dry grass.
  float bare = smoothstep(0.56, 0.74, gFbm(world * 0.33 + 31.0)) * (0.55 + 0.45 * coarse);
  land = mix(land, uRoad * vec3(0.6, 0.54, 0.46) * (0.6 + 0.7 * grain), bare * 0.42);
  // Relief (THREE.Terrain-style blend by altitude and slope): moist olive lowlands, drier lighter
  // highs, red earth on banks and bare granite where the slope is steep.
  float rSlope = vRelief.x, rHigh = vRelief.y;
  // Sertão nordestino: no green carpet. Pull every land colour toward dry ochre / caatinga grey,
  // lowlands only a touch darker (moist earth), never greener.
  float lum = dot(land, vec3(0.3, 0.55, 0.15));
  // Earth brown of the wooden UI (operator, 2026-10-28): dark-grey ground becomes warm orange-brown;
  // the luminance floor is lifted so the darkest patches read as brown, not near-black.
  float lumB = mix(lum, 0.36, 0.3) * 0.88;
  vec3 dryTone = mix(vec3(lumB) * vec3(1.55, 0.86, 0.42), vec3(lumB) * vec3(1.46, 0.86, 0.48), gFbm(world * 0.15 + 3.0));
  land = mix(land, dryTone, 0.92);
  land = mix(land, land * vec3(0.9, 0.86, 0.8), (1.0 - smoothstep(0.0, 0.35, rHigh)) * 0.3);
  land = mix(land, land * vec3(1.07, 1.0, 0.9), smoothstep(0.55, 1.0, rHigh) * 0.4);
  vec3 bank = vec3(0.56, 0.37, 0.22) * (0.75 + 0.5 * grain);
  vec3 granite = vec3(0.56, 0.53, 0.49) * (0.65 + 0.7 * mix(grain, coarse, 0.5));
  float bankW = smoothstep(0.3, 0.55, rSlope + (coarse - 0.5) * 0.25), rockW = smoothstep(0.55, 0.85, rSlope + (grain - 0.5) * 0.2);
  land = mix(land, bank, bankW * 0.75);
  land = mix(land, granite, rockW);
  float m = texture2D(uRoads, vMapUv + warp * 0.35 / uSize).r;
  float edge = smoothstep(0.32, 0.62, m + (gFbm(world * 2.3) - 0.5) * 0.45);
  // Cobbles: the Phaser road sprite (full-connection tile) repeated once per tile, with a light tone wobble.
  vec3 roadCol = texture2D(uCobble, fract(world)).rgb * (0.88 + 0.24 * macro) * (0.9 + 0.2 * grain);
  land = mix(land, roadCol, edge);
  land = mix(land, land * 0.82, smoothstep(0.05, 0.3, m) * (1.0 - edge) * 0.6);
  // Depth proxy: share of water in two rings around the texel (0 at the shore, 1 a few tiles in).
  float ring = 0.0;
  for (int i = 0; i < 8; i++){ float a = float(i) * 0.7854; vec2 o = vec2(cos(a), sin(a)) / uSize;
    ring += gWet(vMapUv + o * 1.2) + gWet(vMapUv + o * 3.0); }
  float depth = smoothstep(0.35, 1.0, ring / 16.0) * isWater;
  float near = 0.0;
  for (int i = 0; i < 8; i++){ float a = float(i) * 0.7854; near += gWet(vMapUv + vec2(cos(a), sin(a)) * 0.45 / uSize); }
  wSlope = gWaveSlope(world, uTime); wIs = isWater;
  vec3 shallow = vec3(0.26, 0.56, 0.54), deep = vec3(0.04, 0.20, 0.32);
  vec3 wet = mix(shallow, deep, 1.0 - exp(-3.0 * depth));
  // Sandy bottom shows through at the shore.
  wet = mix(mix(land, uRoad * 0.7, 0.5), wet, smoothstep(0.0, 0.18, depth + 0.06));
  // Foam: a breaking band along the shore, filtered by fbm and drifting with the waves.
  // Foam hugs the waterline only (half a tile), so small ponds are not all white.
  float foamBand = (1.0 - smoothstep(0.55, 0.95, near / 8.0)) * isWater;
  float breakup = gFbm(world * 3.1 + vec2(uTime * 0.12, uTime * 0.24) + wSlope * 2.0);
  float foam = (1.0 - exp(-2.6 * smoothstep(0.35, 0.7, breakup * foamBand * 1.6))) * isWater;
  wet = mix(wet, vec3(0.92, 0.94, 0.9), foam);
  diffuseColor.rgb *= mix(land, wet, isWater);`;
const GROUND_NORMAL = /* glsl */`
  #include <normal_fragment_maps>
  // Wave slope tilts the water normal (world xz -> view space); land keeps its geometric normal.
  normal = normalize(mix(normal, normalize(normal - (viewMatrix * vec4(wSlope.x, 0.0, wSlope.y, 0.0)).xyz), wIs));
  roughnessFactor = mix(roughnessFactor, 0.08, wIs);
  metalnessFactor = mix(metalnessFactor, 0.0, wIs);`;
const GROUND_EMIT = /* glsl */`
  #include <emissivemap_fragment>
  // Fresnel sky reflection: grazing view picks up a pale sky tint (the camera looks down at ~45-60 degrees).
  float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
  totalEmissiveRadiance += vec3(0.55, 0.68, 0.78) * (0.02 + 0.6 * fres) * wIs * 0.5;`;

function dressGround(material: T.MeshStandardMaterial, size: T.Vector2, roads: T.DataTexture, detail: T.Texture, cobble: T.Texture, water: T.DataTexture) {
  const uniforms = { uWaterMask: { value: water }, uSize: { value: size }, uRoads: { value: roads }, uDetail: { value: detail }, uCobble: { value: cobble },
    uTime: { value: 0 }, uRoad: { value: new T.Color(theme.terreno.areia) }, uWater: { value: new T.Color(terrenoDeRender.cores[WATER] ?? '#3a6f8f') } };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 aRelief;
varying vec2 vRelief;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vRelief = aRelief;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vRelief;${GROUND_COMMON}`)
      .replace('#include <map_fragment>', GROUND_MAP)
      .replace('#include <normal_fragment_maps>', GROUND_NORMAL)
      .replace('#include <emissivemap_fragment>', GROUND_EMIT);
  };
  material.customProgramCacheKey = () => 'mig-ground-sertao-water-relief';
  return uniforms;
}

/** Ground plane, 1 texel per tile, colours from theme-sertao.json through `terrenoDeRender`.
 * Read-only: never darkens for fog (the MIG-004-B fog overlay is the only dimming). */
export function createTerrainLayer(scene: T.Scene): TerrainLayer {
  const { largura: width, altura: height, codigos, cores } = terrenoDeRender;
  const pixels = new Uint8Array(width * height * 4);
  const palette = cores.map(c => new T.Color(c));
  let waterTiles = 0;
  for (let i = 0; i < width * height; i++) {
    const code = codigos[i] ?? 0;
    if (code === WATER) waterTiles++;
    const c = palette[code] ?? palette[0]!;
    // Colours are sRGB hex; store sRGB bytes and tag the texture as sRGB.
    const [r, g, b] = [c.r, c.g, c.b].map(v => Math.round(T.MathUtils.clamp(v, 0, 1) * 255));
    pixels[i * 4] = r!; pixels[i * 4 + 1] = g!; pixels[i * 4 + 2] = b!; pixels[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(pixels, width, height, T.RGBAFormat);
  // Linear plus the shader's warp turns the grid into soft, irregular borders between terrain types.
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  // Two quads per tile, displaced by the map relief (render-only height, see ../relief.ts).
  const geometry = new T.PlaneGeometry(width, height, width * RELIEF_SUB, height * RELIEF_SUB).rotateX(-Math.PI / 2);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  {
    const pos = geometry.getAttribute('position'), relief = new Float32Array(pos.count * 2);
    let top = 0.001;
    for (let i = 0; i < pos.count; i++) top = Math.max(top, heightAt(pos.getX(i) + width / 2, pos.getZ(i) + height / 2));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + width / 2, z = pos.getZ(i) + height / 2, y = heightAt(x, z);
      pos.setY(i, y);
      const gx = heightAt(x + 0.5, z) - heightAt(x - 0.5, z), gz = heightAt(x, z + 0.5) - heightAt(x, z - 0.5);
      relief[i * 2] = Math.min(1, Math.hypot(gx, gz) / SLOPE_FULL); relief[i * 2 + 1] = y / top;
    }
    geometry.setAttribute('aRelief', new T.BufferAttribute(relief, 2));
    geometry.computeVertexNormals();
  }
  const roadPixels = new Uint8Array(width * ROAD_RES * height * ROAD_RES);
  const roadTexture = new T.DataTexture(roadPixels, width * ROAD_RES, height * ROAD_RES, T.RedFormat);
  roadTexture.magFilter = roadTexture.minFilter = T.LinearFilter; roadTexture.needsUpdate = true;
  const detail = detailTexture();
  // Same raster the Phaser renderer draws for a fully connected road (assets/sprites/road).
  const cobble = new T.TextureLoader().load(new URL('../../../assets/sprites/road/road-m15.png', import.meta.url).href);
  cobble.colorSpace = T.SRGBColorSpace; cobble.wrapS = cobble.wrapT = T.RepeatWrapping;
  const material = new T.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 });
  const waterPixels = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) waterPixels[i] = (codigos[i] ?? 0) === WATER ? 255 : 0;
  const waterTexture = new T.DataTexture(waterPixels, width, height, T.RedFormat);
  waterTexture.magFilter = waterTexture.minFilter = T.LinearFilter; waterTexture.generateMipmaps = false; waterTexture.needsUpdate = true;
  const groundUniforms = dressGround(material, new T.Vector2(width, height), roadTexture, detail, cobble, waterTexture);
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'mig-terrain-ground';
  mesh.position.set(width / 2, 0, height / 2);
  mesh.receiveShadow = true;
  mesh.userData.migArt = 'procedural:sertao';
  mesh.userData.rigidRelief = true; // displaced on the CPU above; the relief shader must not lift it again
  scene.add(mesh);
  // Raised cobbles over the painted road: one InstancedMesh, rebuilt only when the road set changes.
  const STONES_PER_TILE = 7;
  const stoneGeometry = new T.DodecahedronGeometry(1, 0);
  const stoneMaterial = new T.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const stones = new T.InstancedMesh(stoneGeometry, stoneMaterial, width * height * STONES_PER_TILE);
  stones.name = 'road-cobbles'; stones.count = 0; stones.receiveShadow = stones.castShadow = true;
  stones.position.set(-width / 2, 0, -height / 2); mesh.add(stones);
  const stoneDummy = new T.Object3D(), stoneColor = new T.Color();
  const stoneTones = ['#a89a84', '#9c8b72', '#b5a68c', '#8f8170', '#a08f78'];
  function layStones(keys: readonly string[]) {
    let n = 0;
    for (const k of keys) {
      const t = tileDeChave(k);
      let seed = (t.gx * 73856093) ^ (t.gy * 19349663);
      const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < STONES_PER_TILE; i++) {
        const s = 0.11 + r() * 0.08;
        stoneDummy.position.set(t.gx + 0.12 + r() * 0.76, 0.012, t.gy + 0.12 + r() * 0.76);
        stoneDummy.rotation.set(0, r() * Math.PI, 0); stoneDummy.scale.set(s, 0.03 + r() * 0.02, s * (0.7 + r() * 0.4));
        stoneDummy.updateMatrix(); stones.setMatrixAt(n, stoneDummy.matrix);
        stones.setColorAt(n, stoneColor.set(stoneTones[Math.floor(r() * stoneTones.length)]!)); n++;
      }
    }
    stones.count = n; stones.instanceMatrix.needsUpdate = true;
    if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
    stones.computeBoundingSphere();
  }
  let state: GameState | null = null, disposed = false, roadsKey = '';
  /** Paints finished roads (and their diagonal links) into the mask, only when the road set changes. */
  function paintRoads(current: GameState) {
    const keys = Object.keys(current.estradas).sort(), key = keys.join('|');
    if (key === roadsKey) return;
    roadsKey = key; roadPixels.fill(0);
    const W = width * ROAD_RES, H = height * ROAD_RES;
    const fill = (x0: number, y0: number, x1: number, y1: number) => {
      for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
        for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) roadPixels[y * W + x] = 255;
    };
    for (const k of keys) { const t = tileDeChave(k); fill(t.gx * ROAD_RES, t.gy * ROAD_RES, (t.gx + 1) * ROAD_RES, (t.gy + 1) * ROAD_RES); }
    for (const [a, b] of pontesDiagonais(current)) {
      const cx = Math.max(a.gx, b.gx) * ROAD_RES, cy = Math.max(a.gy, b.gy) * ROAD_RES, h = ROAD_RES / 2;
      fill(cx - h, cy - h, cx + h, cy + h);
    }
    roadTexture.needsUpdate = true;
    layStones(keys);
  }
  return {
    mesh, width, height, waterTiles, art: 'procedural:sertao',
    describeTile(gx, gy) {
      if (!Number.isInteger(gx) || !Number.isInteger(gy) || gx < 0 || gy < 0 || gx >= width || gy >= height) return null;
      const terrain = tipoDoTile(gx, gy);
      const resource = state?.recursos[`${gx},${gy}`] ?? null;
      return {
        gx, gy, terrain,
        passableTerrain: ehTransponivel(gx, gy),
        walkable: state !== null && tileAndavel(state, { gx, gy }, 'livre', gameData),
        resource,
        resourceBlocksStep: recursoBloqueiaPasso(resource),
        waterVariant: terrain === 'agua' ? varianteDaAgua(agua, state?.tick ?? 0, gx, gy) : null,
      };
    },
    sync(_previous, current) { state = current; paintRoads(current); },
    draw(context) { groundUniforms.uTime.value = (context.nowMs / 1000) % 3600; },
    reset() { state = null; roadsKey = ''; roadPixels.fill(0); roadTexture.needsUpdate = true; stones.count = 0; },
    dispose() {
      if (disposed) return;
      disposed = true; state = null;
      mesh.removeFromParent(); geometry.dispose(); material.dispose(); texture.dispose(); roadTexture.dispose(); waterTexture.dispose(); detail.dispose(); cobble.dispose(); stones.dispose(); stoneGeometry.dispose(); stoneMaterial.dispose();
    },
  };
}
