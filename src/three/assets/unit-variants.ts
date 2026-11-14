import * as T from 'three';

/** Local stand-in models for the 20 unit types that have no GLB of their own: each reuses the closest
 * rigged model (catalog.ts RECOVERED_UNIT_FILES) and gets its own look here, so no two types read the same
 * on screen. A tint on the clothing texture, a tool or weapon in the hand bone (it swings with the walk
 * clip), and a horse under the mounted types. Materials and prop geometry are shared per type. */
type Prop = 'axe' | 'sword' | 'shield' | 'lance' | 'pike' | 'crossbow' | 'staff' | 'rod' | 'cross' | 'cleaver' | 'pickaxe' | 'hammer' | 'tongs' | 'club';
interface Variant { readonly tint: readonly [number, number, number]; readonly right?: Prop; readonly left?: Prop; readonly horse?: boolean }

export const UNIT_VARIANTS: Readonly<Record<string, Variant>> = {
  recruit: { tint: [0.92, 0.9, 0.8] },
  axe_fighter: { tint: [0.82, 0.58, 0.46], right: 'axe' },
  sword_fighter: { tint: [0.62, 0.66, 0.82], right: 'sword', left: 'shield' },
  lance_carrier: { tint: [0.88, 0.76, 0.5], right: 'lance' },
  pikeman: { tint: [0.56, 0.72, 0.56], right: 'pike' },
  scout: { tint: [0.92, 0.82, 0.62], right: 'lance', horse: true },
  knight: { tint: [0.5, 0.52, 0.62], right: 'sword', left: 'shield', horse: true },
  rebel: { tint: [0.74, 0.42, 0.4], right: 'axe' },
  rogue: { tint: [0.46, 0.46, 0.46], right: 'sword' },
  vagabond: { tint: [0.78, 0.72, 0.6], right: 'club' },
  barbarian: { tint: [0.72, 0.5, 0.32], right: 'axe', left: 'shield' },
  warrior: { tint: [0.62, 0.42, 0.62], right: 'sword', left: 'shield' },
  crossbowman: { tint: [0.62, 0.62, 0.72], left: 'crossbow' },
  animal_breeder: { tint: [0.86, 0.76, 0.6], right: 'staff' },
  fisherman: { tint: [0.6, 0.76, 0.86], right: 'rod' },
  priest: { tint: [0.38, 0.33, 0.33], right: 'cross' },
  butcher: { tint: [1, 0.82, 0.82], right: 'cleaver' },
  miner: { tint: [0.62, 0.62, 0.62], right: 'pickaxe' },
  metallurgist: { tint: [0.72, 0.56, 0.46], right: 'tongs' },
  blacksmith: { tint: [0.52, 0.52, 0.54], right: 'hammer' },
};

const wood = new T.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.9 });
const iron = new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.7 });
const leather = new T.MeshStandardMaterial({ color: 0x7a4e2a, roughness: 0.85 });
const horseCoat = new T.MeshStandardMaterial({ color: 0x6a4428, roughness: 0.8 });
const horseDark = new T.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.8 });
const box = (w: number, h: number, d: number, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
const rod = (len: number, r: number, m: T.Material, y = 0) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, len, 6), m); o.position.y = y; o.castShadow = true; return o; };

/** A prop in WORLD units (the unit is ~0.85 tall), held along +Y from the grip at the origin. */
function buildProp(p: Prop): T.Object3D {
  const g = new T.Group();
  switch (p) {
    case 'axe': g.add(rod(0.42, 0.012, wood, 0.12), box(0.1, 0.08, 0.015, iron, 0.05, 0.3, 0)); break;
    case 'sword': g.add(box(0.03, 0.06, 0.015, leather, 0, 0, 0), box(0.1, 0.015, 0.02, iron, 0, 0.04, 0), box(0.025, 0.36, 0.008, iron, 0, 0.23, 0)); break;
    case 'shield': { const s = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.02, 12), leather); s.rotation.z = Math.PI / 2; s.castShadow = true; g.add(s, box(0.022, 0.05, 0.05, iron, 0.012, 0, 0)); break; }
    case 'lance': g.add(rod(0.95, 0.01, wood, 0.3), box(0.03, 0.09, 0.012, iron, 0, 0.8, 0)); break;
    case 'pike': g.add(rod(1.25, 0.011, wood, 0.42), box(0.025, 0.14, 0.01, iron, 0, 1.1, 0)); break;
    case 'crossbow': g.add(box(0.035, 0.3, 0.035, wood, 0, 0.1, 0), box(0.32, 0.02, 0.02, wood, 0, 0.2, 0)); break;
    case 'staff': g.add(rod(0.7, 0.011, wood, 0.2)); break;
    case 'rod': { g.add(rod(0.8, 0.007, wood, 0.25)); const l = rod(0.3, 0.002, horseDark, 0.5); l.position.x = 0.04; g.add(l); break; }
    case 'cross': g.add(rod(0.75, 0.01, wood, 0.22), box(0.18, 0.02, 0.02, wood, 0, 0.52, 0)); break;
    case 'cleaver': g.add(rod(0.12, 0.012, wood, 0.03), box(0.1, 0.12, 0.01, iron, 0.03, 0.14, 0)); break;
    case 'pickaxe': g.add(rod(0.4, 0.012, wood, 0.12), box(0.24, 0.025, 0.02, iron, 0, 0.3, 0)); break;
    case 'hammer': g.add(rod(0.3, 0.012, wood, 0.08), box(0.1, 0.05, 0.05, iron, 0, 0.22, 0)); break;
    case 'tongs': g.add(box(0.012, 0.32, 0.012, iron, -0.01, 0.12, 0), box(0.012, 0.32, 0.012, iron, 0.01, 0.12, 0)); break;
    case 'club': g.add(rod(0.36, 0.022, wood, 0.12)); break;
  }
  return g;
}

/** A low-poly horse, ~0.9 long, back at y = 0.45, facing +Z like the rider. */
function buildHorse(): T.Group {
  const h = new T.Group();
  h.name = 'unit-variant-horse';
  h.add(box(0.26, 0.24, 0.62, horseCoat, 0, 0.42, 0));
  const neck = box(0.13, 0.32, 0.14, horseCoat, 0, 0.58, 0.3); neck.rotation.x = -0.6; h.add(neck);
  h.add(box(0.12, 0.13, 0.26, horseCoat, 0, 0.72, 0.45), box(0.05, 0.22, 0.06, horseDark, 0, 0.66, 0.22));
  for (const [x, z] of [[-0.09, 0.24], [0.09, 0.24], [-0.09, -0.24], [0.09, -0.24]] as const) h.add(box(0.07, 0.32, 0.07, horseCoat, x, 0.16, z));
  const tail = box(0.05, 0.28, 0.05, horseDark, 0, 0.36, -0.34); tail.rotation.x = 0.4; h.add(tail);
  h.add(box(0.28, 0.04, 0.24, leather, 0, 0.56, 0));
  return h;
}

const tinted = new Map<string, Map<T.Material, T.Material>>();
function tintMaterial(tipo: string, m: T.Material, tint: readonly [number, number, number]): T.Material {
  let porTipo = tinted.get(tipo);
  if (!porTipo) { porTipo = new Map(); tinted.set(tipo, porTipo); }
  let c = porTipo.get(m);
  if (!c) {
    c = m.clone();
    if ('color' in c && (c as T.MeshStandardMaterial).color instanceof T.Color) (c as T.MeshStandardMaterial).color.multiply(new T.Color(...tint));
    porTipo.set(m, c);
  }
  return c;
}

// Built once per kind; units get clones, which share geometry and materials.
const propCache = new Map<Prop, T.Object3D>();
let horseCache: T.Group | null = null;
const propOf = (p: Prop) => { let o = propCache.get(p); if (!o) { o = buildProp(p); propCache.set(p, o); } return o.clone(); };
const horseOf = () => (horseCache ??= buildHorse()).clone();

function attach(root: T.Object3D, boneName: string, prop: T.Object3D, side: 1 | -1) {
  let bone: T.Object3D | undefined;
  root.traverse((o) => { if (!bone && o.name === boneName) bone = o; });
  if (!bone) return;
  root.updateMatrixWorld(true);
  // The prop is built in world units: undo the bone's world scale so it keeps that size under the bone.
  const s = new T.Vector3(); bone.getWorldScale(s);
  prop.scale.setScalar(1 / Math.max(s.x, 1e-6));
  prop.rotation.set(0, 0, side * 0.2);
  prop.name = `unit-variant-${boneName}`;
  bone.add(prop);
}

/** Gives `pivot` (a prepared rigged unit) the look of `tipo`. A type with no variant is left as is. */
export function applyUnitVariant(pivot: T.Object3D, tipo: string): void {
  const v = UNIT_VARIANTS[tipo];
  if (!v) return;
  pivot.traverse((o) => {
    if (o instanceof T.Mesh && !o.name.startsWith('unit-variant')) o.material = Array.isArray(o.material) ? o.material.map((m) => tintMaterial(tipo, m, v.tint)) : tintMaterial(tipo, o.material, v.tint);
  });
  const body = pivot.children[0];
  if (!body) return;
  if (v.right) attach(body, 'RightHand', propOf(v.right), 1);
  if (v.left) attach(body, 'LeftHand', propOf(v.left), -1);
  if (v.horse) {
    // the rider sits on the saddle: lift the body, horse under it on the ground
    body.position.y += 0.34;
    body.scale.multiplyScalar(0.92);
    pivot.add(horseOf());
  }
}
