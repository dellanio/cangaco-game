import * as THREE from "three";
import mats from "../../golden-scene/materials.json";

export type Role = keyof typeof mats.roles;
export type MatType = keyof typeof mats.types;
const cache = new Map<string, THREE.MeshStandardMaterial>();
const texCache = new Map<string, THREE.CanvasTexture>();

/** Tipo de material de cada papel (Golden Scene). Couro e tecido nunca compartilham acabamento. */
const ROLE_TYPE: Record<Role, MatType> = {
  paper: "tecido", ink: "tecido", earth: "terra", sand: "terra", earthShadow: "terra",
  leatherShadow: "couro", leather: "couro", leatherLight: "couro", shirt: "tecido", trousers: "tecido",
  wood: "madeira", metalLight: "metal", dryGreen: "vegetacao", green: "vegetacao", player: "tecido", enemy: "tecido",
  skin: "pele", cabraSkin: "pele", cabraBrown: "couro", cabraHat: "couro", leatherMid: "couro", wine: "couro", scarf: "tecido", tan: "couro", trousersShadow: "tecido",
  stone: "pedra", bone: "osso", straw: "tecido", cabraTrousers: "tecido", cabraTrousersShadow: "tecido",
  shirtFold: "tecido", shirtShadow: "tecido", ribbon: "couro", woodLight: "madeira", metalEdge: "metal", bladeBack: "madeira",
};

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/**
 * Textura procedural em tons de cinza quase-brancos (multiplica a cor do papel): grão de semente fixa, variação de valor ≤ colorVariationMax,
 * 3 faixas tonais suaves e hachuras de costura de 2–4 px em couro/tecido. É albedo; a luz vem só do jogo.
 */
function typeTexture(type: MatType, wrap = true): THREE.CanvasTexture {
  const key = `${type}:${wrap}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const spec = mats.types[type];
  const size = spec.texturePx;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const rnd = seeded(type.length * 977 + size);
  const v = spec.colorVariationMax;
  const img = g.createImageData(size, size);
  const bands = 3;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const band = Math.floor(((Math.sin(x * 0.045 + y * 0.02) + Math.sin(y * 0.06 - x * 0.015) + 2) / 4) * bands) / bands;
    const n = 1 - v * (0.55 * rnd() + 0.45 * band);
    const k = Math.round(255 * n);
    const o = (y * size + x) * 4;
    img.data[o] = k; img.data[o + 1] = k; img.data[o + 2] = k; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = `rgba(0,0,0,${type === "terra" ? 0.1 : 0.14})`;
  if (type === "couro") {
    // poros pequenos (≤ 8% de valor) + costura tracejada de 2–4 texels junto às bordas do UV do painel (sem grade universal)
    g.fillStyle = "rgba(0,0,0,0.07)";
    for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rnd() * size, rnd() * size, 0.8 + rnd() * 1.2, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = 3; g.setLineDash([7, 5]); g.strokeStyle = "rgba(0,0,0,0.16)";
    for (const o of [size * 0.12, size * 0.88]) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o, size); g.stroke(); }
    g.setLineDash([]);
  } else if (type === "tecido") {
    // trama fina (≤ 4%) + duas pregas largas (≤ 15% da área) em vez de hachura em grade
    g.lineWidth = 1; g.strokeStyle = "rgba(0,0,0,0.04)";
    for (let i = 0; i < size; i += 6) { g.beginPath(); g.moveTo(0, i); g.lineTo(size, i); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i, size); g.stroke(); }
    for (const [cx, w] of [[size * 0.3, size * 0.07], [size * 0.7, size * 0.06]] as const) {
      const grd = g.createLinearGradient(cx - w, 0, cx + w, 0);
      grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(0.5, "rgba(0,0,0,0.13)"); grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd; g.fillRect(cx - w, 0, w * 2, size);
    }
  } else if (type === "terra") {
    g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      let x = rnd() * size, y = rnd() * size;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 46; y += (rnd() - 0.5) * 46; g.lineTo(x, y); }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

export interface MatOpts { side?: THREE.Side; vertexColors?: boolean; tag?: string; transparent?: boolean; opacity?: number }

let env: THREE.Texture | null = null;
/** Ambiente neutro só para o brilho do metal (não ilumina o resto da cena). */
export function setMetalEnvironment(t: THREE.Texture): void { env = t; for (const [k, m] of cache) if (k.startsWith("metal:")) { m.envMap = t; m.envMapIntensity = 0.9; m.needsUpdate = true; } }

function build(type: MatType, color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const t = mats.types[type];
  const m = new THREE.MeshStandardMaterial({
    color, roughness: t.roughness, metalness: t.metalness, map: typeTexture(type),
    side: o.side ?? THREE.FrontSide, vertexColors: o.vertexColors ?? false,
    transparent: o.transparent ?? false, opacity: o.opacity ?? 1,
  });
  if (type === "metal" && env) { m.envMap = env; m.envMapIntensity = 0.9; }
  return m;
}

/** Material por PAPEL de cor da Golden Scene. Compartilhado por (papel, opções). */
export function material(role: Role, o: MatOpts = {}): THREE.MeshStandardMaterial {
  return materialType(ROLE_TYPE[role], mats.roles[role], o);
}

/** Material por TIPO (couro, tecido, metal, madeira, pedra, osso, vegetação, terra) com a cor da paleta. Compartilhado por (tipo, cor, opções). */
export function materialType(type: MatType, color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = `${type}:${color}:${o.side ?? 0}:${o.vertexColors ? 1 : 0}:${o.tag ?? ""}:${o.opacity ?? 1}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const m = build(type, color, o);
  cache.set(key, m);
  return m;
}

/** Tipo de material de um papel (agrupar malhas por tipo e carregar a cor do papel em vertex color). */
export const roleType = (role: Role): MatType => ROLE_TYPE[role];

/** Cor hex de um papel (para DOM/HUD e testes). */
export const roleHex = (role: Role): string => mats.roles[role];
