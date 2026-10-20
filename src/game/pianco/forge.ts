// Forge procedural de personagens: CharacterSpec → esqueleto de Bones → SkinnedMesh (pesos rígidos por parte).
// Método adaptado do The Ninth Vigil (MIT, © 2026 iamlukethedev, https://github.com/iamlukethedev/The-Ninth-Vigil, SHA 3355968b…):
// tabela de juntas única → volumes parametrizados → pesos explícitos (rigid) → famílias de superfície → clipes por fase.
// Reescrito do zero para o PIANCÓ (nenhum trecho copiado; só o método); estética Diablo/medieval descartada. Decisões D-008/D-009/D-016.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { materialType, roleHex, roleType, type MatType, type Role } from "../../render/materials";

export type V3 = [number, number, number];
export const BONES = [
  "root", "hips", "spine", "chest", "neck", "head",
  "shW", "elbW", "handW", "shO", "elbO", "handO",
  "thW", "kneeW", "footW", "thO", "kneeO", "footO", "weapon",
] as const;
export type BoneId = (typeof BONES)[number];

/** Lado W = lado da arma (+X no frame S do sprite, tela à direita); lado O = lado livre (−X). */
export interface RigLayout {
  hips: V3; spine: V3; chest: V3; neck: V3; head: V3;
  shW: V3; elbW: V3; handW: V3; shO: V3; elbO: V3; handO: V3;
  thW: V3; kneeW: V3; footW: V3; thO: V3; kneeO: V3; footO: V3;
}

export const BASE_RIG: RigLayout = {
  hips: [0, 0.8, 0], spine: [0, 0.93, 0], chest: [0, 1.14, 0], neck: [0, 1.5, 0], head: [0, 1.56, 0],
  shW: [0.34, 1.43, 0], elbW: [0.4, 1.1, 0.02], handW: [0.42, 0.82, 0.05],
  shO: [-0.34, 1.43, 0], elbO: [-0.4, 1.1, 0.02], handO: [-0.42, 0.82, 0.05],
  thW: [0.14, 0.8, 0], kneeW: [0.14, 0.42, 0], footW: [0.14, 0.09, 0],
  thO: [-0.14, 0.8, 0], kneeO: [-0.14, 0.42, 0], footO: [-0.14, 0.09, 0],
};

const PARENT: Record<BoneId, BoneId | null> = {
  root: null, hips: "root", spine: "hips", chest: "spine", neck: "chest", head: "neck",
  shW: "chest", elbW: "shW", handW: "elbW", shO: "chest", elbO: "shO", handO: "elbO",
  thW: "hips", kneeW: "thW", footW: "kneeW", thO: "hips", kneeO: "thO", footO: "kneeO", weapon: "handW",
};

export interface PartSpec {
  id: string;
  bone: BoneId;
  role: Role;
  geo: THREE.BufferGeometry;
  /** `true` = reconstrução inferida (o sprite não mostra); `false` = forma/cor vistas no sprite (dimensões 3D ainda são proposta). */
  inferred: boolean;
  evidence: string;
  doubleSided?: boolean;
}

export interface CharacterSpec {
  typeId: string;
  displayName: string;
  height: number;
  rig: RigLayout;
  weaponRest: { rotZ: number; rotX: number };
  build(rig: RigLayout): PartSpec[];
}

// ---------- primitivas (espaço do modelo, Y-up, frente +Z) ----------
export function ellipsoid(c: V3, r: V3, w = 12, h = 9): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, w, h);
  g.scale(r[0], r[1], r[2]);
  g.translate(c[0], c[1], c[2]);
  return g;
}

/** Tronco de cone de `a` até `b`; sz achata o eixo local Z (seção elíptica). */
export function limb(a: V3, b: V3, r0: number, r1: number, seg = 8, sz = 1, cap = true): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, !cap);
  g.scale(1, 1, sz);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyQuaternion(q);
  const m = A.clone().add(B).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

export function box(c: V3, s: V3, rot: V3 = [0, 0, 0]): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(s[0], s[1], s[2]);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
  g.translate(c[0], c[1], c[2]);
  return g;
}

/** Arco de cilindro (painel de couro/tecido sobre o tronco), espessura de 0,025 u via deslocamento do raio. */
export function panel(y0: number, y1: number, rBot: number, rTop: number, sz: number, thetaStart: number, thetaLen: number, seg = 6): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, y1 - y0, seg, 1, true, thetaStart, thetaLen);
  g.scale(1, 1, sz);
  g.translate(0, (y0 + y1) / 2, 0);
  return g;
}

/** Aba de chapéu: superfície polar com levantamento lateral (U, `lift` nos lados ±X) e/ou queda uniforme (`droop`). */
export function brim(y: number, rIn: number, rOut: number, lift: number, droop: number, ovalZ = 1, segA = 28, segR = 3): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= segR; j++) {
    const t = j / segR;
    const r = rIn + (rOut - rIn) * t;
    for (let i = 0; i <= segA; i++) {
      const th = (i / segA) * Math.PI * 2;
      const side = Math.cos(th) ** 2;
      pos.push(Math.cos(th) * r, y + lift * side * t * t - droop * t * t, Math.sin(th) * r * ovalZ);
      uv.push(i / segA, t);
    }
  }
  for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) {
    const a = j * (segA + 1) + i, b = a + 1, c = a + segA + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Contorno (Shape) extrudado de espessura `depth` no plano XY, ao longo de +Y; z centrado. */
export function extruded(points: [number, number][], depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, steps: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function crescent(rOut: number, rIn: number, from: number, to: number, depth: number, n = 10): THREE.BufferGeometry {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; pts.push([Math.cos(a) * rOut, Math.sin(a) * rOut]); }
  for (let i = n; i >= 0; i--) { const a = from + ((to - from) * i) / n; pts.push([Math.cos(a) * rIn, Math.sin(a) * rIn]); }
  return extruded(pts, depth);
}

// ---------- montagem ----------
export type AnimName = "idle" | "walk" | "attack" | "hit" | "die";

export interface Character {
  object: THREE.Group;
  bones: Record<BoneId, THREE.Bone>;
  spec: CharacterSpec;
  parts: PartSpec[];
  triangles: number;
  /** Altura (u) do topo do chapéu, para ancorar o HP 8 px acima. */
  topY: number;
  pose(anim: AnimName, t: number, opts?: { speed?: number }): void;
}

function bindTo(g: THREE.BufferGeometry, boneIndex: number): THREE.BufferGeometry {
  const n = g.getAttribute("position").count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = boneIndex; sw[i * 4] = 1; }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

function paint(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const c = new THREE.Color(hex), n = g.getAttribute("position").count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}

function normalise(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone();
  for (const name of Object.keys(out.attributes)) if (!["position", "normal", "uv", "skinIndex", "skinWeight", "color"].includes(name)) out.deleteAttribute(name);
  if (!out.getAttribute("uv")) out.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(out.getAttribute("position").count * 2), 2));
  return out;
}

let outline: THREE.MeshBasicMaterial | null = null;
function outlineMaterial(): THREE.MeshBasicMaterial {
  if (outline) return outline;
  outline = new THREE.MeshBasicMaterial({ color: roleHex("ink"), side: THREE.BackSide });
  outline.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\n transformed += normalize(objectNormal) * 0.014;"); };
  return outline;
}

export function forge(spec: CharacterSpec): Character {
  const rig = spec.rig;
  const bones = {} as Record<BoneId, THREE.Bone>;
  const world = (id: BoneId): V3 => (id === "root" ? [0, 0, 0] : id === "weapon" ? rig.handW : rig[id]);
  for (const id of BONES) {
    const b = new THREE.Bone();
    b.name = id;
    bones[id] = b;
  }
  for (const id of BONES) {
    const p = PARENT[id];
    const w = world(id);
    if (p) { const pw = world(p); bones[id].position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); bones[p].add(bones[id]); }
  }
  bones.weapon.rotation.set(spec.weaponRest.rotX, 0, spec.weaponRest.rotZ);
  const skeleton = new THREE.Skeleton(BONES.map((id) => bones[id]));
  const parts = spec.build(rig);

  const group = new THREE.Group();
  group.name = spec.typeId;
  // uma malha por (tipo de material, dupla face): a cor do papel vai em vertex color (poucos draw calls, mesmo acabamento por tipo)
  const buckets = new Map<string, { type: MatType; double: boolean; geos: THREE.BufferGeometry[] }>();
  let topY = 0;
  for (const p of parts) {
    const type = roleType(p.role);
    const k = `${type}:${p.doubleSided ? 1 : 0}`;
    const bk = buckets.get(k) ?? { type, double: !!p.doubleSided, geos: [] };
    p.geo.computeBoundingBox();
    topY = Math.max(topY, p.geo.boundingBox!.max.y);
    bk.geos.push(paint(bindTo(normalise(p.geo), BONES.indexOf(p.bone)), roleHex(p.role)));
    buckets.set(k, bk);
  }
  let triangles = 0;
  for (const [k, bk] of buckets) {
    const merged = mergeGeometries(bk.geos, false);
    if (!merged) throw new Error(`forge: falha ao unir ${k}`);
    triangles += merged.getAttribute("position").count / 3;
    const mesh = new THREE.SkinnedMesh(merged, materialType(bk.type, "#ffffff", { vertexColors: true, side: bk.double ? THREE.DoubleSide : THREE.FrontSide }));
    mesh.name = `${spec.typeId}:${k}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    if (!bk.double) {
      // contorno seletivo marrom profundo (≤ 1 px): casca invertida expandida ao longo da normal, mesma malha e mesmo esqueleto
      const hull = new THREE.SkinnedMesh(merged, outlineMaterial());
      hull.name = `${mesh.name}:contorno`;
      hull.frustumCulled = false;
      group.add(hull);
    }
  }
  group.add(bones.root);
  group.updateMatrixWorld(true);
  group.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).bind(skeleton); });

  const reset = () => { for (const id of BONES) { bones[id].rotation.set(0, 0, 0); } bones.weapon.rotation.set(spec.weaponRest.rotX, 0, spec.weaponRest.rotZ); bones.root.position.set(0, 0, 0); };
  const ease = (x: number) => x * x * (3 - 2 * x);
  const pose: Character["pose"] = (anim, t, opts = {}) => {
    reset();
    const B = bones;
    if (anim === "idle") {
      // ciclo de 2 s, amplitude do tronco = 1% (presentation.idleCycleMs / idleTorsoAmplitudeFraction)
      const s = Math.sin((t / 2) * Math.PI * 2);
      B.spine.rotation.x = 0.01 * s; B.chest.rotation.x = 0.01 * s; B.head.rotation.x = -0.008 * s;
    } else if (anim === "walk") {
      const ph = t * (opts.speed ?? 1) * Math.PI * 2 * 0.9;
      const s = Math.sin(ph);
      B.thW.rotation.x = 0.55 * s; B.thO.rotation.x = -0.55 * s;
      B.kneeW.rotation.x = Math.max(0, -Math.sin(ph + 0.6)) * 0.7; B.kneeO.rotation.x = Math.max(0, Math.sin(ph + 0.6)) * 0.7;
      B.shO.rotation.x = 0.4 * s; B.shW.rotation.x = -0.18 * s;
      B.root.position.y = Math.abs(Math.cos(ph)) * 0.035;
      B.spine.rotation.y = 0.08 * s;
    } else if (anim === "attack") {
      // t em [0,1]: antecipação 60 ms (20%) → golpe → retorno 240 ms (GDD: 3 fases)
      const a = Math.min(1, t / 0.2), sw = Math.min(1, Math.max(0, (t - 0.2) / 0.25)), ret = Math.min(1, Math.max(0, (t - 0.45) / 0.55));
      const arm = -1.3 * ease(a) + 2.6 * ease(sw) - 1.3 * ease(ret);
      B.shW.rotation.x = arm; B.elbW.rotation.x = -0.5 * ease(sw) * (1 - ease(ret));
      B.spine.rotation.y = (-0.3 * ease(a) + 0.65 * ease(sw) - 0.35 * ease(ret));
      B.chest.rotation.x = 0.18 * ease(sw) * (1 - ease(ret));
      B.thW.rotation.x = 0.25 * ease(sw) * (1 - ease(ret)); B.thO.rotation.x = -0.2 * ease(sw) * (1 - ease(ret));
    } else if (anim === "hit") {
      // sem stun/knockback: sobreposição de tronco de 6° em 120 ms
      const k = Math.sin(Math.min(1, t / 0.12) * Math.PI);
      B.spine.rotation.x = -0.105 * k; B.head.rotation.x = -0.05 * k;
    } else if (anim === "die") {
      const k = ease(Math.min(1, t / 0.7));
      B.root.rotation.x = -Math.PI / 2 * k;
      B.root.position.y = 0.14 * k; B.root.position.z = -0.25 * k;
      B.thW.rotation.x = 0.4 * k; B.thO.rotation.x = -0.2 * k; B.shW.rotation.z = 0.5 * k; B.shO.rotation.z = -0.5 * k;
    }
  };
  pose("idle", 0);
  return { object: group, bones, spec, parts, triangles, topY, pose };
}
