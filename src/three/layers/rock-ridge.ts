import * as T from 'three';
import type { GameState } from '../../sim/state';
import { terrenoDeRender } from '../../render/mapa';
import type { RenderLayer } from './contracts';
import type { VisibilityMask } from './visibility';
import { createGraniteMaterial } from './rock-material';

/** Quarry rock as one continuous stone ridge (serra) instead of a boulder per tile.
 * Read-only: a heightfield over the discovered tiles holding rock with quantity > 0. Interior tiles
 * rise higher (distance to the nearest non-rock tile), ridged noise breaks the crest. One mesh. */
const STYLE = { sub: 6, base: 0.25, perStep: 0.5, maxSteps: 4, noise: 0.9, sink: -0.05, strata: 0.22 };

function hash(x: number, y: number) {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return ((h >>> 0) % 10007) / 10007;
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
/** Ridged fbm in [0,1]: sharp crests, like weathered granite outcrops. */
function ridged(x: number, y: number) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) { s += amp * (1 - Math.abs(vnoise(x * f, y * f) * 2 - 1)); f *= 2.1; amp *= 0.5; }
  return s / 0.9375;
}

export function createRockRidgeLayer(scene: T.Scene, mask: VisibilityMask): RenderLayer {
  const { largura: W, altura: H } = terrenoDeRender;
  const root = new T.Group(); root.name = 'mig-rock-ridge'; scene.add(root);
  const material = createGraniteMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  // Boulder: a low-poly icosahedron with jittered vertices, shared by every talus instance.
  const boulder = new T.IcosahedronGeometry(1, 1); { const p = boulder.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 0.75 + 0.5 * hash(Math.round(p.getX(i) * 50) + 99, Math.round(p.getY(i) * 50) * 7 + Math.round(p.getZ(i) * 50)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } boulder.computeVertexNormals(); }
  const talusMaterial = createGraniteMaterial({ roughness: 0.9, flatShading: true });
  let talus: T.InstancedMesh | null = null;
  let mesh: T.Mesh | null = null, key = '', state: GameState | null = null, disposed = false;
  let rockTiles: number[] = [], maskSeen = -1;
  /** Rebuilds when the set of discovered rock tiles differs from the last build. */
  function refresh() {
    if (!state) return;
    maskSeen = mask.revision;
    let h = 0, n = 0;
    for (const i of rockTiles) if (mask.discovered(i % W, (i / W) | 0)) { h = (Math.imul(h, 31) + i) | 0; n++; }
    const next = `${n}|${h}`;
    if (next !== key) { key = next; rebuild(state); }
  }
  const rock = new Uint8Array(W * H), dist = new Float32Array(W * H);

  function rebuild(s: GameState) {
    rock.fill(0);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (const [k, r] of Object.entries(s.recursos)) {
      if (r.tipo !== 'rock' || r.quantidade <= 0) continue;
      const [gx, gy] = k.split(',').map(Number) as [number, number];
      if (!mask.discovered(gx, gy)) continue;
      rock[gy * W + gx] = 1;
      x0 = Math.min(x0, gx); y0 = Math.min(y0, gy); x1 = Math.max(x1, gx); y1 = Math.max(y1, gy);
    }
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } if (talus) { talus.removeFromParent(); talus.dispose(); talus = null; }
    if (x1 < 0) return;
    // Chamfer distance (steps) to the nearest non-rock tile: the ridge climbs toward the middle.
    for (let i = 0; i < W * H; i++) dist[i] = rock[i] ? 99 : 0;
    for (let pass = 0; pass < 2; pass++) for (let n = 0; n < W * H; n++) {
      const i = pass ? W * H - 1 - n : n, x = i % W, y = (i / W) | 0; if (!rock[i]) continue;
      const d = pass ? 1 : -1;
      const nx = x + d, ny = y + d;
      const a = nx >= 0 && nx < W ? dist[y * W + nx]! : 0, b = ny >= 0 && ny < H ? dist[ny * W + x]! : 0;
      dist[i] = Math.min(dist[i]!, a + 1, b + 1);
    }
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : rock[y * W + x]!);
    const dAt = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : Math.min(dist[y * W + x]!, STYLE.maxSteps));
    // Grid one tile beyond the rock box so the foot fades into the ground.
    const bx = x0 - 1, by = y0 - 1, tw = x1 - x0 + 3, th = y1 - y0 + 3, n = STYLE.sub;
    const cols = tw * n + 1, rows = th * n + 1;
    const pos = new Float32Array(cols * rows * 3), inside = new Float32Array(cols * rows), crest = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const wx = bx + q / n, wz = by + r / n;
      // Bilinear over tile centres: m = how much rock, d = how deep inside.
      const u = wx - 0.5, v = wz - 0.5, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy;
      const bl = (f: (x: number, y: number) => number) => (f(ix, iy) * (1 - fx) + f(ix + 1, iy) * fx) * (1 - fy) + (f(ix, iy + 1) * (1 - fx) + f(ix + 1, iy + 1) * fx) * fy;
      const m = bl(at), d = bl(dAt);
      // Domain warp: the foot and the crests wander instead of following the tile grid.
      const qx = wx + (vnoise(wx * 0.9 + 3, wz * 0.9) - 0.5) * 0.9, qz = wz + (vnoise(wx * 0.9, wz * 0.9 + 7) - 0.5) * 0.9;
      const wob = (vnoise(qx * 1.4 + 17, qz * 1.4 - 5) - 0.5) * 0.8;
      const edge = T.MathUtils.smoothstep(m + wob * Math.min(1, m * 2), 0.35, 0.8);
      const rn = ridged(qx * 0.7, qz * 0.7), fine = vnoise(qx * 4.3, qz * 4.3), dome = Math.min(1, d / 2.2);
      // Sertão granite: rounded dome (lajedo/inselberg) with sharp ridges on top, then terraced by strata.
      let h = STYLE.base + d * STYLE.perStep * (0.75 + 0.25 * dome) + Math.pow(rn, 1.7) * STYLE.noise * (0.35 + 0.65 * dome) + fine * 0.1;
      const step = STYLE.strata, k = h / step, f = k - Math.floor(k);
      h = (Math.floor(k) + T.MathUtils.smoothstep(f, 0.55, 0.9)) * step * 0.55 + h * 0.45;
      h *= edge * edge;
      const i = r * cols + q;
      pos.set([wx, h + STYLE.sink * (1 - edge), wz], i * 3);
      inside[i] = edge; crest[i] = rn;
    }
    // Keep only quads that touch the rock, so the plane never covers plain ground.
    const index: number[] = [];
    for (let r = 0; r < rows - 1; r++) for (let q = 0; q < cols - 1; q++) {
      const a = r * cols + q, b = a + 1, d = a + cols, e = d + 1;
      if (inside[a]! + inside[b]! + inside[d]! + inside[e]! < 0.01) continue;
      index.push(a, d, b, b, d, e);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    // Colour after the normals: flat ledges weather light with lichen, cliffs are darker and streaked
    // by rain run-off, the foot takes the red earth of the ground.
    const nor = g.attributes.normal!, col = new Float32Array(cols * rows * 3);
    const c = new T.Color(), lite = new T.Color('#d2c9b8'), mid = new T.Color('#a39a8c'), cliff = new T.Color('#756c62'),
      lichen = new T.Color('#9a9a62'), moss = new T.Color('#5f6a3a'), earth = new T.Color('#7a5a3c'), stain = new T.Color('#3f3a35');
    for (let i = 0; i < cols * rows; i++) {
      const wx = pos[i * 3]!, y = pos[i * 3 + 1]!, wz = pos[i * 3 + 2]!, ny = nor.getY(i), e = inside[i]!;
      const flat = T.MathUtils.smoothstep(ny, 0.55, 0.9);
      c.copy(cliff).lerp(mid, 0.35 + 0.4 * crest[i]!).lerp(lite, flat * (0.55 + 0.45 * crest[i]!));
      const streak = vnoise(wx * 7, wz * 7 + y * 0.6);
      if (flat < 0.4 && streak > 0.62) c.lerp(stain, 0.45 * (1 - flat));
      const patch = vnoise(wx * 2.3 + 11, wz * 2.3);
      if (flat > 0.5 && patch > 0.66) c.lerp(lichen, 0.35);
      if (y < 0.35 && patch < 0.3) c.lerp(moss, 0.4);
      c.lerp(earth, Math.max(0, 1 - e * 3) * 0.6);
      const grain = 0.92 + 0.16 * hash(Math.floor(wx * 23), Math.floor(wz * 23));
      col.set([c.r * grain, c.g * grain, c.b * grain], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    mesh = new T.Mesh(g, material); mesh.name = 'rock-ridge'; mesh.castShadow = true; mesh.receiveShadow = true;
    // Talus: fallen boulders and scree around the foot and in the gullies, one InstancedMesh.
    const spots: [number, number, number, number][] = [];
    for (let r = 0; r < rows; r += 2) for (let q = 0; q < cols; q += 2) {
      const i = r * cols + q, e = inside[i]!, roll = hash(q * 7 + 1, r * 13 + 5);
      const foot = e > 0.05 && e < 0.6, slope = e >= 0.6 && nor.getY(i) < 0.7;
      if (!(foot && roll < 0.35) && !(slope && roll < 0.08)) continue;
      const big = foot && roll < 0.1;
      spots.push([pos[i * 3]! + (hash(q, r) - 0.5) / n, pos[i * 3 + 1]!, pos[i * 3 + 2]! + (hash(r, q) - 0.5) / n, big ? 0.2 + 0.15 * hash(q + 3, r) : 0.06 + 0.08 * hash(q, r + 9)]);
    }
    talus = new T.InstancedMesh(boulder, talusMaterial, Math.max(1, spots.length)); talus.name = 'rock-ridge-talus';
    talus.castShadow = true; talus.receiveShadow = true;
    const dummy = new T.Object3D(), tint = new T.Color();
    spots.forEach(([x, y, z, sc], j) => {
      dummy.position.set(x, Math.max(0, y) + sc * 0.25, z); dummy.rotation.set(hash(j, 1) * 3, hash(j, 2) * 6.3, hash(j, 3) * 3);
      dummy.scale.set(sc * (0.8 + 0.5 * hash(j, 4)), sc * (0.55 + 0.3 * hash(j, 5)), sc * (0.8 + 0.5 * hash(j, 6))); dummy.updateMatrix();
      talus!.setMatrixAt(j, dummy.matrix); talus!.setColorAt(j, tint.copy(cliff).lerp(lite, 0.2 + 0.6 * hash(j, 7)));
    });
    talus.count = spots.length; root.add(talus);
    mesh.userData.migArt = 'proxy:serra-procedural'; root.add(mesh);
  }
  return {
    sync(_p, current) {
      if (disposed) return;
      if (current.recursos === state?.recursos) { state = current; return; }
      state = current;
      // The ridge shape depends only on WHICH tiles hold rock and are discovered, not on how much stone is
      // left nor on the fog revision (it moves with every unit step): rebuilding per tick cost >80% of the CPU
      // on rocky maps (profile of fase-06, 40-verificacao/claude-igreja). Rebuild only when that set changes.
      const tiles: number[] = [];
      for (const [k, r] of Object.entries(current.recursos)) if (r.tipo === 'rock' && r.quantidade > 0) { const [gx, gy] = k.split(',').map(Number) as [number, number]; tiles.push(gy * W + gx); }
      rockTiles = tiles; maskSeen = -1;
      refresh();
    },
    draw() {
      // Discovery can widen between notifications: recount the discovered rock only when the mask moved.
      if (!disposed && state && mask.revision !== maskSeen) refresh();
    },
    reset() { key = ''; state = null; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } if (talus) { talus.removeFromParent(); talus.dispose(); talus = null; } },
    dispose() { if (disposed) return; disposed = true; this.reset(); root.removeFromParent(); material.dispose(); talusMaterial.dispose(); boulder.dispose(); },
  };
}
