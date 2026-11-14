import * as T from 'three';
import type { GameState } from '../../sim/state';
import { gameData } from '../../sim/data';
import { tileAndavel } from '../../sim/pathfinding';
import { terrenoDeRender } from '../../render/mapa';
import type { RenderLayer } from './contracts';
import type { AssetProvider } from '../assets/catalog';
import { heightAt } from '../relief';

/** Decorative sertão ground cover (dry thorn scrub, xique-xique cacti, stones). Read-only and
 * deterministic per tile; hidden on tiles that are not walkable (buildings, resources), roads and fields.
 * Proxy art built from primitives: three InstancedMeshes, so three draw calls for the whole map. */
export interface GroundCoverLayer extends RenderLayer {
  readonly root: T.Group;
  stats(): { shrubs: number; cacti: number; stones: number; grass: number };
}

interface Spot { gx: number; gy: number; x: number; z: number; kind: 0 | 1 | 2; s: number; rot: number; tone: number }

function hash(gx: number, gy: number, salt: number) {
  let h = Math.imul(gx, 0x27d4eb2d) ^ Math.imul(gy, 0x165667b1) ^ Math.imul(salt + 1, 0x9e3779b9);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Dry caatinga shrub (jurema / marmeleiro in the dry season): a tuft of thin woody stems from the
 * ground, each forking into bare twigs. No mound, no cones. */
function shrubGeometry() {
  const parts: T.BufferGeometry[] = [];
  let seed = 7;
  const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 1013904223 | 0) >>> 0) / 4294967296;
  const up = new T.Vector3(0, 1, 0);
  const stem = (from: T.Vector3, dir: T.Vector3, len: number, r: number, depth: number) => {
    const to = from.clone().addScaledVector(dir, len);
    const g = new T.CylinderGeometry(r * 0.6, r, len, 3, 1, true).translate(0, len / 2, 0);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir)).translate(from.x, from.y, from.z);
    parts.push(g);
    if (depth === 0) return;
    const forks = 3;
    for (let i = 0; i < forks; i++) {
      const d = dir.clone().add(new T.Vector3((rnd() - 0.5) * 1.1, 0.15 + rnd() * 0.3, (rnd() - 0.5) * 1.1)).normalize();
      stem(to, d, len * (0.7 + 0.25 * rnd()), r * 0.6, depth - 1);
    }
  };
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.8, lean = 0.25 + rnd() * 0.45;
    const dir = new T.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
    stem(new T.Vector3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), dir, 0.2 + rnd() * 0.1, 0.014, 1);
  }
  return merge(parts);
}
/** Ribbed cactus segment along +Y: radius alternates between ribs and grooves, rounded tip. */
function ribbedSegment(r: number, h: number, ribs: number) {
  const seg = ribs * 2, g = new T.CylinderGeometry(r * 0.88, r, h, seg, 1, false), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) + Math.abs(z) < 1e-5) continue;
    const k = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * seg), f = ((k % 2) + 2) % 2 === 0 ? 1 : 0.8;
    p.setX(i, x * f); p.setZ(i, z * f);
  }
  const tip = new T.SphereGeometry(r * 0.86, seg, 2, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, h / 2, 0);
  return [g, tip].map(x => x.translate(0, h / 2, 0));
}
/** Xique-xique (Pilosocereus gounellei): branches from the base, arms sprawling outward then
 * turning up, ribbed, glaucous blue-green. Low and wide, unlike the tall mandacaru. */
function cactusGeometry() {
  const parts: T.BufferGeometry[] = [];
  const place = (gs: T.BufferGeometry[], q: T.Quaternion, at: T.Vector3) => { for (const g of gs) parts.push(g.applyQuaternion(q).translate(at.x, at.y, at.z)); };
  const up = new T.Vector3(0, 1, 0);
  place(ribbedSegment(0.045, 0.3, 6), new T.Quaternion(), new T.Vector3(0, 0, 0));
  const arms = [[0.3, 0.22, 0.26], [2.2, 0.18, 0.2], [4.1, 0.25, 0.3], [5.3, 0.12, 0.16]];
  for (const [ang, out, rise] of arms) {
    const dir = new T.Vector3(Math.cos(ang!), 0.35, Math.sin(ang!)).normalize();
    // Elbow: a short lean-out segment near the ground, then the arm turns vertical.
    place(ribbedSegment(0.035, out!, 6), new T.Quaternion().setFromUnitVectors(up, dir), new T.Vector3(0, 0.04, 0));
    const end = dir.clone().multiplyScalar(out!).add(new T.Vector3(0, 0.04, 0));
    place(ribbedSegment(0.033, rise!, 6), new T.Quaternion().setFromUnitVectors(up, new T.Vector3(Math.cos(ang!) * 0.15, 1, Math.sin(ang!) * 0.15).normalize()), end.add(new T.Vector3(0, -0.02, 0)));
  }
  return merge(parts);
}
/** Grass clump (THREE.Terrain-style): seven thin tapered blades fanned out, base at y=0.
 * `uv.y` carries the height along the blade so the wind bends the tips, not the roots. */
function grassGeometry() {
  const pos: number[] = [], uv: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + i * 0.7, lean = 0.06 + 0.04 * (i % 3), h = 0.14 + 0.04 * ((i * 5) % 4), w = 0.016;
    const ox = Math.cos(a) * 0.04, oz = Math.sin(a) * 0.04, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    const tx = ox + Math.cos(a) * lean, tz = oz + Math.sin(a) * lean;
    pos.push(ox - px, 0, oz - pz, ox + px, 0, oz + pz, tx, h, tz);
    uv.push(0, 0, 1, 0, 0.5, 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // Blades lit as if facing up: grass reads as a soft carpet instead of flickering slivers.
  const n = g.attributes.normal!; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
function grassMaterial(time: { value: number }) {
  const m = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide });
  m.onBeforeCompile = shader => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  // Wind: two travelling gusts over the world position of the clump, stronger at the blade tip.
  vec2 gp = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
  float tip = uv.y * uv.y;
  float gust = sin(gp.x * 0.35 + gp.y * 0.2 + uTime * 1.8) * 0.6 + sin(gp.x * 1.3 - gp.y * 0.9 + uTime * 3.1) * 0.25;
  transformed.x += gust * 0.07 * tip; transformed.z += gust * 0.035 * tip;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= mix(0.55, 1.15, vGrassH);`)
      .replace('#include <common>', `#include <common>
varying float vGrassH;`);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
varying float vGrassH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vGrassH = uv.y;`);
  };
  m.customProgramCacheKey = () => 'mig-grass-wind';
  return m;
}

function merge(parts: T.BufferGeometry[]) {
  const flat = parts.map(p => (p.index ? p.toNonIndexed() : p));
  const total = flat.reduce((n, g) => n + g.attributes.position!.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of flat) { g.computeVertexNormals(); pos.set(g.attributes.position!.array as Float32Array, o * 3); nor.set(g.attributes.normal!.array as Float32Array, o * 3); o += g.attributes.position!.count; }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return out;
}

/** Meshy models (from the Phaser sprites) that replace the shrub and cactus primitives once loaded:
 * kind index → [asset type, height in tiles]. Low-poly (~1.5k tris) because they are instanced by the thousand. */
const MESHY_COVER: Readonly<Record<number, readonly [string, number]>> = { 1: ['cover_xique', 0.6] };

export function createGroundCoverLayer(scene: T.Scene, assets?: AssetProvider): GroundCoverLayer {
  const { largura: width, altura: height, codigos, cores } = terrenoDeRender;
  const root = new T.Group(); root.name = 'mig-ground-cover'; scene.add(root);
  // Only on grassy (green-dominant) terrain codes; water, sand and rock keep their own look.
  const grassy = cores.map(c => { const k = new T.Color(c); return k.g > k.r && k.g > k.b; });
  const spots: Spot[] = [];
  for (let gy = 0; gy < height; gy++) for (let gx = 0; gx < width; gx++) {
    if (!grassy[codigos[gy * width + gx] ?? 0]) continue;
    for (let i = 0; i < 2; i++) {
      const roll = hash(gx, gy, i * 3 + 1);
      if (roll > 0.115) continue;
      const kind = roll < 0.045 ? 0 : roll < 0.055 ? 1 : roll < 0.075 ? 0 : 2;
      spots.push({ gx, gy, x: gx + 0.15 + hash(gx, gy, i * 3 + 2) * 0.7, z: gy + 0.15 + hash(gx, gy, i * 3 + 3) * 0.7,
        kind, s: 0.7 + hash(gx, gy, i + 40) * 0.7, rot: hash(gx, gy, i + 50) * Math.PI * 2, tone: hash(gx, gy, i + 60) });
    }
  }
  // Grass: patches by low-frequency noise (clearings and tufts), fewer on slopes, as THREE.Terrain's
  // PerlinAltitude scatter. Several clumps per tile inside a patch.
  interface Tuft { gx: number; gy: number; x: number; z: number; s: number; rot: number; tone: number }
  const tufts: Tuft[] = [];
  const patch = (x: number, y: number) => {
    const sx = x / 6, sy = y / 6, ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
    const a = hash(ix, iy, 90), b = hash(ix + 1, iy, 90), c = hash(ix, iy + 1, 90), d = hash(ix + 1, iy + 1, 90);
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  for (let gy = 0; gy < height; gy++) for (let gx = 0; gx < width; gx++) {
    if (!grassy[codigos[gy * width + gx] ?? 0]) continue;
    const slope = Math.hypot(heightAt(gx + 1, gy + 0.5) - heightAt(gx, gy + 0.5), heightAt(gx + 0.5, gy + 1) - heightAt(gx + 0.5, gy));
    const density = Math.max(0, patch(gx, gy) - 0.35) * 2.2 * (1 - Math.min(1, slope / 0.3));
    const n = Math.floor(density * 4 + hash(gx, gy, 70));
    for (let i = 0; i < n; i++) tufts.push({ gx, gy, x: gx + hash(gx, gy, 100 + i), z: gy + hash(gx, gy, 200 + i),
      s: 0.7 + 0.8 * hash(gx, gy, 300 + i), rot: hash(gx, gy, 400 + i) * Math.PI * 2, tone: patch(gx + 37, gy + 11) * 0.6 + hash(gx, gy, 500 + i) * 0.4 });
  }
  const counts = [0, 0, 0];
  for (const s of spots) counts[s.kind]!++;
  const geometries = [shrubGeometry(), cactusGeometry(), new T.DodecahedronGeometry(0.12, 0).scale(1, 0.55, 0.8)];
  const materials = [new T.MeshStandardMaterial({ roughness: 1 }), new T.MeshStandardMaterial({ roughness: 0.8 }), new T.MeshStandardMaterial({ roughness: 0.95 })];
  const tones = [['#6b6258', '#776c5f', '#5d554c', '#82735f'], ['#6f8a80', '#7d958a', '#647d74'], ['#9d927f', '#8a7f6c', '#b0a48e']];
  const meshes = geometries.map((g, k) => {
    const m = new T.InstancedMesh(g, materials[k]!, Math.max(1, counts[k]!));
    m.name = ['ground-shrubs', 'ground-cacti', 'ground-stones'][k]!; m.count = 0; m.castShadow = false; m.receiveShadow = true;
    m.userData.migArt = 'proxy:primitivas-sertao'; root.add(m); return m;
  });
  const time = { value: 0 };
  const grassGeo = grassGeometry(), grassMat = grassMaterial(time);
  const grass = new T.InstancedMesh(grassGeo, grassMat, Math.max(1, tufts.length));
  grass.name = 'ground-grass'; grass.count = 0; grass.castShadow = false; grass.receiveShadow = true; grass.frustumCulled = false;
  grass.userData.migArt = 'proxy:capim-vento'; root.add(grass);
  const grassLow = new T.Color('#8a7448'), grassHigh = new T.Color('#d2b77a'); // dry straw, sertão
  const dummy = new T.Object3D(), color = new T.Color();
  let key = '', disposed = false;
  const swapped = new Set<number>(), owned: T.BufferGeometry[] = [];
  /** Bake the Meshy model into one geometry grounded at y=0 and sized by height, then swap it in. */
  function trySwap() {
    for (const [k, [type, size]] of Object.entries(MESHY_COVER)) {
      const kind = Number(k); if (swapped.has(kind) || !assets?.has(type)) continue;
      const inst = assets.instantiate(type); if (!inst) continue;
      inst.object.updateMatrixWorld(true);
      let mesh: T.Mesh | null = null; inst.object.traverse(o => { if (!mesh && (o as T.Mesh).isMesh) mesh = o as T.Mesh; });
      if (!mesh) continue;
      const m: T.Mesh = mesh, g = m.geometry.clone().applyMatrix4(m.matrixWorld); g.computeBoundingBox();
      const b = g.boundingBox!, s = size / Math.max(1e-4, b.max.y - b.min.y), c = b.getCenter(new T.Vector3());
      g.translate(-c.x, -b.min.y, -c.z).scale(s, s, s); owned.push(g);
      const target = meshes[kind]!; target.geometry = g; target.material = m.material as T.MeshStandardMaterial;
      swapped.add(kind); key = ''; // rebuild so instance tints switch to the textured palette
    }
  }
  const roadOrField = (s: GameState, gx: number, gy: number) => {
    const k = `${gx},${gy}`; return s.estradas[k] === true || s.estradasPlanejadas[k] === true || s.camposPlanejados[k] !== undefined;
  };
  function rebuild(s: GameState) {
    for (const m of meshes) m.count = 0;
    for (const p of spots) {
      if (roadOrField(s, p.gx, p.gy) || !tileAndavel(s, { gx: p.gx, gy: p.gy }, 'livre', gameData)) continue;
      const m = meshes[p.kind]!;
      dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(p.s); dummy.updateMatrix();
      m.setMatrixAt(m.count, dummy.matrix);
      if (swapped.has(p.kind)) m.setColorAt(m.count, color.setScalar(0.85 + 0.15 * p.tone));
      else { const t = tones[p.kind]!; m.setColorAt(m.count, color.set(t[Math.floor(p.tone * t.length)]!)); }
      m.count++;
    }
    grass.count = 0;
    for (const p of tufts) {
      if (roadOrField(s, p.gx, p.gy) || !tileAndavel(s, { gx: p.gx, gy: p.gy }, 'livre', gameData)) continue;
      dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.set(p.s, p.s * (0.8 + 0.5 * p.tone), p.s); dummy.updateMatrix();
      grass.setMatrixAt(grass.count, dummy.matrix); grass.setColorAt(grass.count, color.copy(grassLow).lerp(grassHigh, p.tone)); grass.count++;
    }
    grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    for (const m of meshes) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
  }
  return {
    root,
    stats: () => ({ shrubs: meshes[0]!.count, cacti: meshes[1]!.count, stones: meshes[2]!.count, grass: grass.count }),
    sync(_previous, current) {
      if (disposed) return;
      trySwap();
      // Rebuild only when something that can cover a tile changed (buildings, roads, fields, resources).
      const next = [current.predios.ordem.length, Object.keys(current.estradas).length, Object.keys(current.estradasPlanejadas).length,
        Object.keys(current.camposPlanejados).length, Object.keys(current.recursos).length].join('|');
      if (next !== key) { key = next; rebuild(current); }
    },
    draw(context) { time.value = (context.nowMs / 1000) % 3600; },
    reset() { key = ''; for (const m of meshes) m.count = 0; grass.count = 0; },
    dispose() {
      if (disposed) return; disposed = true; root.removeFromParent();
      for (const m of meshes) m.dispose(); for (const g of geometries) g.dispose(); for (const m of materials) m.dispose(); grass.dispose(); grassGeo.dispose(); grassMat.dispose(); for (const g of owned) g.dispose();
    },
  };
}
