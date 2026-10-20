// Props e terreno procedurais da clareira de caatinga (D-016: sem GLB). Alturas de golden-scene/scale.json; orçamento ART-BIBLE B14.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import scale from "../../../golden-scene/scale.json";
import { contactShadow } from "../../render/contact";
import { material, materialType, roleHex } from "../../render/materials";
import { ellipsoid, limb, type V3 } from "./forge";

const rngOf = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

function shade(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const pos = g.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const v = fn(pos.getX(i), pos.getY(i), pos.getZ(i)); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Tubo com costelas ao longo de a→b (seção estrelada, topo em cúpula). Cor de vértice: crista 1,0 / vale 0,76. */
function ribbed(a: V3, b: V3, r0: number, r1: number, ribs: number, rings: number, domeRings = 2, seg = ribs * 2): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const axis = B.clone().sub(A); const len = axis.length(); axis.normalize();
  const u = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(axis).normalize();
  const w = axis.clone().cross(u).normalize();
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  const total = rings + domeRings;
  for (let j = 0; j <= total; j++) {
    const t = j <= rings ? j / rings : 1;
    const dj = j > rings ? (j - rings) / domeRings : 0;
    const base = r0 + (r1 - r0) * t;
    const rr = base * Math.cos(dj * Math.PI / 2);
    const h = len * t + base * 0.7 * Math.sin(dj * Math.PI / 2);
    for (let i = 0; i <= seg; i++) {
      const th = (i / seg) * Math.PI * 2;
      const rib = Math.abs(Math.cos((th * ribs) / 2));
      const rad = rr * (0.74 + 0.26 * Math.pow(rib, 0.45));
      const p = A.clone().addScaledVector(axis, h).addScaledVector(u, Math.cos(th) * rad).addScaledVector(w, Math.sin(th) * rad);
      pos.push(p.x, p.y, p.z); uv.push(i / seg, j / total);
      const c = 0.62 + 0.38 * Math.pow(rib, 0.8); col.push(c, c, c);
    }
  }
  for (let j = 0; j < total; j++) for (let i = 0; i < seg; i++) { const p = j * (seg + 1) + i, q = p + 1, r = p + seg + 1, s = r + 1; idx.push(p, q, r, q, s, r); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function merged(geos: THREE.BufferGeometry[], mat: THREE.Material, name: string): THREE.Mesh {
  // une geometrias com os mesmos atributos (position, normal, uv, color)
  const prepared = geos.map((g) => { const n = g.index ? g.toNonIndexed() : g.clone(); if (!n.getAttribute("color")) shade(n, () => 1); for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) n.deleteAttribute(k); if (!n.getAttribute("uv")) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.getAttribute("position").count * 2), 2)); return n; });
  let pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [];
  for (const g of prepared) { pos = pos.concat(Array.from(g.getAttribute("position").array)); nor = nor.concat(Array.from(g.getAttribute("normal").array)); uv = uv.concat(Array.from(g.getAttribute("uv").array)); col = col.concat(Array.from(g.getAttribute("color").array)); }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(out, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Mandacaru seco: coluna central + 2 braços em cotovelo; costelas claras (vale mais escuro). H = 3,375 u. ≤ 600 tris. */
export function mandacaru(seed = 1): THREE.Group {
  const H = scale.roles.mandacaru.height;
  const r = rngOf(seed);
  const geos = [ribbed([0, 0, 0], [0, H, 0], 0.25, 0.18, 7, 6, 2, 14)];
  const variant = seed % 3; // 0: dois braços · 1: um braço baixo · 2: três braços escalonados
  const arms = variant === 0 ? [[1, 1.25, 2.55], [-1, 1.75, 2.95]] : variant === 1 ? [[-1, 1.5, 2.7]] : [[1, 1.0, 2.2], [-1, 1.45, 2.6], [1, 1.95, 3.0]];
  arms.forEach(([s, y0, top]) => {
    const y = y0 + r() * 0.1, out = 0.5 + r() * 0.08, armTop = top;
    geos.push(ribbed([0, y, 0], [s * out, y + 0.32, 0], 0.15, 0.13, 6, 2, 0, 12));
    geos.push(ribbed([s * out, y + 0.28, 0], [s * out, armTop, 0], 0.13, 0.1, 6, 3, 2, 12));
  });
  const g = new THREE.Group();
  g.add(merged(geos, material("dryGreen", { vertexColors: true }), "mandacaru"));
  contactShadow(g, 0.5);
  g.userData = { kind: "mandacaru", height: H };
  return g;
}

function blob(seed: number, rad: V3, at: V3): THREE.BufferGeometry {
  const r = rngOf(seed);
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-3);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const k = 0.82 + r() * 0.3; p.setXYZ(i, p.getX(i) * rad[0] * k, p.getY(i) * rad[1] * (0.9 + 0.1 * k), p.getZ(i) * rad[2] * k); }
  g.translate(at[0], at[1], at[2]);
  g.computeVertexNormals();
  const ty = at[1] + rad[1];
  shade(g, (_x, y) => 0.66 + 0.34 * Math.min(1, Math.max(0, (y - (at[1] - rad[1])) / (ty - (at[1] - rad[1])))));
  return g;
}

/** Juazeiro: tronco ramificado + 3 massas de copa (≤ 1.500 tris). H = 5,85 u. A copa balança ±1°/4 s (animada em render.ts). */
export function juazeiro(seed = 1): THREE.Group {
  const H = scale.roles.juazeiro.height;
  const g = new THREE.Group();
  const trunk = merged([
    limb([0, 0, 0], [0.05, 1.9, 0], 0.26, 0.15, 8),
    limb([0.05, 1.6, 0], [-0.8, 2.9, 0.2], 0.12, 0.07, 6),
    limb([0.05, 1.8, 0], [0.85, 3.0, -0.25], 0.12, 0.07, 6),
    limb([0.05, 1.9, 0], [0.1, 3.5, 0.1], 0.1, 0.06, 6),
  ], material("wood", { vertexColors: true }), "juazeiro-tronco");
  const canopy = new THREE.Group();
  canopy.position.set(0, 0, 0);
  canopy.add(merged([blob(seed * 3 + 1, [1.3, 0.9, 1.2], [-0.55, 3.55, 0.1]), blob(seed * 3 + 2, [1.35, 0.95, 1.25], [0.7, 3.8, -0.1]), blob(seed * 3 + 3, [1.0, 0.8, 0.95], [0.05, H - 0.8, 0.05])], material("dryGreen", { vertexColors: true }), "juazeiro-copa"));
  canopy.userData.sway = true;
  g.add(trunk, canopy);
  contactShadow(g, 0.7);
  g.userData = { kind: "juazeiro", height: H };
  return g;
}

/**
 * Cupinzeiro (R1-13): anéis de 7 lados com centros deslocados (perfil assimétrico, afunilado), duas cristas verticais e sulcos curtos,
 * uma única massa de terra (1 malha, 1 material). Tabela (fraçãoY, raio, centroX, centroZ) do contrato do AD; jitter por anel e setor com seed 7.
 * H = 0,945 u; a seção, o traseiro e o jitter são inferidos (o sprite mostra só cor e perfil).
 */
export const MOUND_RIDGES = [1.1, 4.0] as const;
export const MOUND_SECTORS: readonly number[] = [0, 0.8, 1.1, 1.4, 2.2, 3.1, 3.7, 4.0, 4.3, 5.2];
export function termiteMound(): THREE.Group {
  const H = scale.roles.termite_mound.height;
  const rings: [number, number, number, number][] = [[0, 0.76, 0, 0], [0.15, 0.66, -0.04, 0], [0.32, 0.61, 0.02, 0.02], [0.5, 0.45, 0.08, 0.01], [0.67, 0.34, 0.02, -0.02], [0.83, 0.22, 0.1, 0], [1, 0.03, 0.08, 0]];
  const ridges = [1.1, 4.0]; // ângulos das duas cristas (rad), largura 0,30 rad, amplitude 0,06 u
  // R2-08: setores NÃO uniformes — centro e bordas (±0,30 rad) de cada crista são amostrados exatamente; antes (7 setores uniformes) a crista em 4,0 rad ficava a 0,41 rad do setor mais próximo e nunca existia na malha
  const SECTORS = MOUND_SECTORS;
  const SEG = SECTORS.length;
  const earth = new THREE.Color(roleHex("earth")), furrow = new THREE.Color(roleHex("earthShadow")), top = new THREE.Color(roleHex("sand"));
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  rings.forEach(([f, r, cx, cz], j) => {
    for (let i = 0; i <= SEG; i++) {
      const k = i % SEG, a = SECTORS[k];
      const jit = j === 0 || j === rings.length - 1 ? 0 : (jitterAt(j, k) - 0.5) * 0.12; // ±0,06 u por anel e setor
      let ridge = 0;
      for (const ra of ridges) { const d = Math.atan2(Math.sin(a - ra), Math.cos(a - ra)); if (Math.abs(d) < 0.3) ridge = Math.max(ridge, 0.06 * Math.cos((d / 0.3) * Math.PI / 2) * Math.sin(Math.PI * Math.min(1, f * 1.2))); }
      const rad = Math.max(0.02, r + jit + ridge);
      const dy = j >= 1 && j <= 4 ? (jitterAt(j + 9, k) - 0.5) * 0.04 : 0; // ±0,02 u só nos anéis internos
      const y = Math.min(H, Math.max(0, f * H + dy));
      pos.push(cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad);
      uv.push(i / SEG, f);
      const c = earth.clone();
      if (ridge < 0.01 && j >= 1 && j <= 4 && jitterAt(j + 3, k) > 0.62) c.lerp(furrow, 0.7); // sulcos curtos fora das cristas
      if (f > 0.8) c.lerp(top, (f - 0.8) / 0.2); else if (f > 0.5) c.lerp(top, (f - 0.5) * 0.4);
      c.multiplyScalar(0.84 + 0.16 * f);
      col.push(c.r, c.g, c.b);
    }
  });
  function jitterAt(j: number, k: number): number { const r = rngOf(7 * 131 + j * 17 + k * 29); r(); return r(); }
  const row = SEG + 1;
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < SEG; i++) { const p = j * row + i, q = p + 1, r = p + row, s2 = r + 1; idx.push(p, r, q, q, r, s2); }
  const base = pos.length / 3; pos.push(0, 0, 0); col.push(earth.r * 0.84, earth.g * 0.84, earth.b * 0.84); uv.push(0.5, 0);
  for (let i = 0; i < SEG; i++) idx.push(base, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, materialType("terra", "#ffffff", { vertexColors: true }));
  m.castShadow = true; m.receiveShadow = true; m.name = "cupinzeiro";
  const grp = new THREE.Group(); grp.add(m);
  contactShadow(grp, 0.85);
  grp.userData = { kind: "termite_mound", height: H };
  return grp;
}

/** Laje de passagem: prisma irregular de 8 vértices, achatado. H = 0,225 u. */
export function flatSlab(): THREE.Group {
  const H = scale.roles.flat_slab.height;
  const rnd = rngOf(11);
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = 0.68 + rnd() * 0.22; const x = Math.cos(a) * r * 1.15, y = Math.sin(a) * r * 0.85; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  const slab = (dx: number, dz: number, k: number, rot: number) => {
    const e = new THREE.ExtrudeGeometry(s, { depth: H * k, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 1 });
    e.rotateX(-Math.PI / 2); e.rotateY(rot); e.scale(k > 0.8 ? 1 : 0.62, 1, k > 0.8 ? 1 : 0.62); e.translate(dx, 0, dz);
    e.computeVertexNormals();
    return shade(e, (_x, y) => 0.78 + 0.22 * Math.min(1, y / (H * k)));
  };
  const g = merged([slab(0, 0, 1, 0), slab(1.05, 0.55, 0.7, 0.9), slab(-0.95, 0.7, 0.5, 2.1)], material("stone", { vertexColors: true }), "laje-lascas").geometry;
  const m = new THREE.Mesh(g, material("stone", { vertexColors: true }));
  m.castShadow = true; m.receiveShadow = true; m.name = "laje";
  const grp = new THREE.Group(); grp.add(m); contactShadow(grp, 1.0);
  grp.userData = { kind: "flat_slab", height: H };
  return grp;
}

/** Ossos de boi: 3 ossos baixos + crânio simplificado; sem sangue/gore. H = 0,18 u. */
export function oxBones(): THREE.Group {
  const H = scale.roles.ox_bones.height;
  const geos: THREE.BufferGeometry[] = [];
  const bone = (a: V3, b: V3) => { geos.push(limb(a, b, 0.035, 0.035, 6)); geos.push(ellipsoid(a, [0.06, 0.05, 0.06], 6, 5)); geos.push(ellipsoid(b, [0.06, 0.05, 0.06], 6, 5)); };
  bone([-0.55, 0.045, -0.2], [-0.05, 0.045, -0.32]);
  bone([-0.45, 0.045, 0.15], [0.1, 0.045, 0.28]);
  bone([0.3, 0.045, -0.35], [0.7, 0.045, -0.12]);
  geos.push(ellipsoid([0.35, 0.09, 0.28], [0.15, 0.09, 0.19], 9, 6));
  geos.push(limb([0.35, 0.07, 0.42], [0.35, 0.06, 0.62], 0.07, 0.05, 6));
  geos.push(limb([0.22, 0.14, 0.24], [0.04, 0.18, 0.3], 0.03, 0.012, 5));
  geos.push(limb([0.48, 0.14, 0.24], [0.66, 0.18, 0.3], 0.03, 0.012, 5));
  const m = merged(geos, material("bone"), "ossos");
  const grp = new THREE.Group(); grp.add(m); grp.scale.set(1.5, 1, 1.5); contactShadow(grp, 0.85, 0.2);
  grp.userData = { kind: "ox_bones", height: H };
  return grp;
}

/** Tufos secos e seixos instanciados (1 draw call cada) para a borda não terminar em vazio. */
export function groundDetail(seed: number, isMobile: boolean): THREE.Group {
  const r = rngOf(seed);
  const g = new THREE.Group();
  const tuftGeo = merged([0, 1, 2].map((i) => { const c = new THREE.ConeGeometry(0.035, 0.34, 4, 1, true); c.translate(0, 0.17, 0); c.rotateZ((i - 1) * 0.35); c.rotateY(i * 2.1); return c; }), material("dryGreen", { vertexColors: true }), "tufo").geometry;
  const n = isMobile ? 240 : 220;
  const tufts = new THREE.InstancedMesh(tuftGeo, material("dryGreen", { vertexColors: true }), n);
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), materialType("pedra", "#8A8175"), isMobile ? 70 : 60);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const spot = () => { // fora da faixa de jogo z=3..6 e fora do retângulo central
    for (;;) {
      const x = -7 + r() * 25, z = -8 + r() * 26;
      const inCorridor = z > 2.4 && z < 6.6 && x > 1 && x < 10.5;
      const inClearing = x > -0.4 && x < 11.4 && z > -0.4 && z < 9.4;
      if (!inCorridor && (!inClearing || r() < 0.18)) return [x, z] as const;
    }
  };
  for (let i = 0; i < n; i++) { const [x, z] = spot(); q.setFromEuler(new THREE.Euler(0, r() * 6.28, 0)); const k = 0.7 + r() * 0.9; s.set(k, k * (0.8 + r() * 0.6), k); p.set(x, 0, z); tufts.setMatrixAt(i, m.compose(p, q, s)); }
  for (let i = 0; i < stones.count; i++) { const [x, z] = spot(); q.setFromEuler(new THREE.Euler(r(), r() * 6.28, r())); const k = 0.6 + r() * 1.1; s.set(k, k * 0.55, k); p.set(x, 0.03, z); stones.setMatrixAt(i, m.compose(p, q, s)); }
  tufts.castShadow = false; tufts.receiveShadow = true; stones.castShadow = true; stones.receiveShadow = true;
  g.add(tufts, stones);
  return g;
}

/**
 * Terreno: UM plano com albedo pintado por código (semente fixa): base terra, clareira de areia com borda suave, faixa central mais clara,
 * manchas largas, rachaduras e grão. Só albedo (a luz é do jogo). 1024² desktop / 512² mobile (orçamento de texturas).
 */
export function ground(cx: number, cz: number, size: number, mobile: boolean): THREE.Group {
  const g = new THREE.Group();
  const px = mobile ? 512 : 1024;
  const c = document.createElement("canvas"); c.width = c.height = px;
  const x = c.getContext("2d")!;
  const r = rngOf(2026);
  const k = px / size;                       // px por tile
  const at = (wx: number, wz: number) => [(wx - (cx - size / 2)) * k, (wz - (cz - size / 2)) * k] as const;
  x.fillStyle = roleHex("earth"); x.fillRect(0, 0, px, px);
  const blot = (wx: number, wz: number, rx: number, rz: number, col: string, a: number) => {
    const [bx, by] = at(wx, wz); x.save(); x.translate(bx, by); x.scale(1, rz / rx);
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, rx * k); gr.addColorStop(0, col); gr.addColorStop(1, col + "00");
    x.globalAlpha = a; x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rx * k, 0, Math.PI * 2); x.fill(); x.restore();
  };
  const hexA = (h: string) => h;
  blot(5.5, 4.5, 9.6, 7.9, hexA(roleHex("sand")), 1);             // clareira
  blot(5.5, 4.5, 8.5, 7, hexA(roleHex("sand")), 0.9);
  blot(5.5, 5, 6.8, 2.6, hexA(roleHex("paper")), 0.1);            // faixa central
  for (let i = 0; i < 46; i++) blot(cx - size / 2 + r() * size, cz - size / 2 + r() * size, 0.8 + r() * 2.2, 0.6 + r() * 1.6, r() < 0.7 ? hexA(roleHex("earthShadow")) : hexA(roleHex("paper")), 0.07 + r() * 0.1);
  x.globalAlpha = 1; x.lineCap = "round";
  for (let i = 0; i < 70; i++) {                                   // rachaduras
    let wx = cx - size / 2 + r() * size, wz = cz - size / 2 + r() * size;
    x.beginPath(); const [sx, sy] = at(wx, wz); x.moveTo(sx, sy);
    const n = 3 + Math.floor(r() * 4);
    for (let j = 0; j < n; j++) { wx += (r() - 0.5) * 0.9; wz += (r() - 0.5) * 0.9; const [lx, ly] = at(wx, wz); x.lineTo(lx, ly); }
    x.strokeStyle = roleHex("earthShadow"); x.globalAlpha = 0.28 + r() * 0.22; x.lineWidth = px > 600 ? 1.6 : 1; x.stroke();
  }
  x.globalAlpha = 0.07;
  for (let i = 0; i < px * 5; i++) { x.fillStyle = r() < 0.5 ? roleHex("ink") : roleHex("paper"); x.fillRect(r() * px, r() * px, 1.5, 1.5); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  plane.rotation.x = -Math.PI / 2; plane.position.set(cx, 0, cz); plane.receiveShadow = true; plane.name = "solo";
  g.add(plane);
  return g;
}
