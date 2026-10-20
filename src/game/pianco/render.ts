import * as THREE from "three";
import type { GameRender, KeyArea } from "../../render/types";
import type { Command } from "../../sim/types";
import cam from "../../../golden-scene/camera.json";
import { mergeStaticContactShadows } from "../../render/contact";
import { flatSlab, ground, groundDetail, juazeiro, mandacaru, oxBones, termiteMound } from "./props";
import { hasModel, makeStaticGlb } from "./glbChar";
import { contactShadow } from "../../render/contact";

/** V2-REF (D-030): cupinzeiro e mandacaru vêm do GLB próprio do Blender quando carregados; senão a versão procedural R3 (fallback). Transformações D-024 idênticas. */
import { CACTUS_URL, MOUND_URL } from "./models";
const glbProp = (url: string, shadowR: number, kind: string, height: number) => { const g = makeStaticGlb(url); contactShadow(g, shadowR); g.userData = { kind, height, glb: true }; return g; };

type Target = "desktop" | "mobile";
/** Posições em tiles (SET-DRESSING.md). Mobile reenquadra dentro do recorte do frustum (camera.json density): 2 mandacarus, 1 copa, 3 props. */
const DRESS: Record<Target, { juazeiro: [number, number][]; mandacaru: [number, number][]; flat_slab: [number, number]; ox_bones: [number, number]; termite_mound: [number, number] }> = {
  desktop: { juazeiro: [[0, 7], [9, 1]], mandacaru: [[3, 1], [11, 2], [1, 9]], flat_slab: [3, 8], ox_bones: [8, 8], termite_mound: [10, 8] },
  mobile: { juazeiro: [[0, 2]], mandacaru: [[3, 1], [6, 1]], flat_slab: [4, 8], ox_bones: [8, 8], termite_mound: [10, 8] },
};
export const MAP = { w: 12, h: 10 };
const jitter = (i: number) => ({ s: [0.9, 1, 1.1][i % 3], r: [-8, 0, 11][(i + 1) % 3] * (Math.PI / 180) });

let swayTargets: THREE.Object3D[] = [];
export function sway(t: number, reduced: boolean): void {
  const a = reduced ? 0 : (1 * Math.PI) / 180;
  swayTargets.forEach((o, i) => { o.rotation.z = Math.sin((t / 4) * Math.PI * 2 + i * 1.7) * a; });
}

export const pianco3dRender: GameRender = {
  buildWorld(scene, ctx) {
    const target: Target = ctx?.target ?? "desktop";
    const D = DRESS[target];
    scene.add(ground(5.5, 4.5, 36, target === "mobile"));
    // ?diag=minicena (V2-REF): só o diagnóstico da mini-cena — chão, cupinzeiro e o 1º mandacaru; nada é removido da sim, só deixa de ser desenhado
    const diag = ctx?.diag === "minicena";
    if (!diag) scene.add(groundDetail(3, target === "mobile"));
    swayTargets = [];
    if (!diag) D.juazeiro.forEach(([x, z], i) => { const t = juazeiro(i + 1); t.position.set(x, 0, z); t.rotation.y = i * 1.9; scene.add(t); t.traverse((o) => { if (o.userData.sway) swayTargets.push(o); }); });
    D.mandacaru.forEach(([x, z], i) => { if (diag && i > 0) return; const m = hasModel(CACTUS_URL) ? glbProp(CACTUS_URL, 0.5, "mandacaru", 3.375) : mandacaru(i + 2); const j = jitter(i); m.position.set(x, 0, z); m.scale.setScalar(j.s); m.rotation.y = j.r; scene.add(m); });
    const mound = () => (hasModel(MOUND_URL) ? glbProp(MOUND_URL, 0.62, "termite_mound", 0.945) : termiteMound());
    for (const [make, key] of [[flatSlab, "flat_slab"], [oxBones, "ox_bones"], [mound, "termite_mound"]] as const) {
      if (diag && key !== "termite_mound") continue;
      const [x, z] = D[key]; const o = make(); o.position.set(x, 0, z); scene.add(o);
    }
    mergeStaticContactShadows(scene);
  },
  createView: () => null, // personagens e cadáveres são geridos por PiancoViews
  pickable: (kind) => kind === "axe_fighter" || kind === "rebel",
  commandForTap(id, point): Command | null {
    void id; void point;
    return null; // mapeado em main.ts (precisa de seleção + botão do mouse)
  },
  keyAreas(): KeyArea[] {
    // Área de jogo = polígono REAL do chão jogável 12×10 (sem inflar a bbox). A clareira continua além em terreno/tufos (HERO-SHOT 6),
    // mas isso é cenário, não área que o HUD precisa respeitar. O polígono projetado entra no pnpm visual como polígono, não como retângulo.
    const pts = [[-0.5, -0.5], [MAP.w - 0.5, -0.5], [MAP.w - 0.5, MAP.h - 0.5], [-0.5, MAP.h - 0.5]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    return [{ name: "campo", critical: false, points: pts }];
  },
};

/**
 * Área crítica de um combatente: casco convexo do corpo inteiro (pés → aba → topo da copa), não só a pegada.
 * Pés ±0,40 tile no chão; aba larga a 2,10 u (±0,46 × ±0,20, lados levantados); topo da copa a `topY` (±0,20). O HUD não pode cobrir corpo nem chapéu.
 */
export const bodyVolume = (x: number, z: number, topY: number): THREE.Vector3[] => [
  ...[[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]].map(([dx, dz]) => new THREE.Vector3(x + dx, 0, z + dz)),
  ...[[-0.46, -0.2], [0.46, -0.2], [0.46, 0.2], [-0.46, 0.2]].map(([dx, dz]) => new THREE.Vector3(x + dx, 2.1, z + dz)),
  ...[[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]].map(([dx, dz]) => new THREE.Vector3(x + dx, topY, z + dz)),
];
export const targetOf = (name: string): keyof typeof cam.targets => (name === "mobile" ? "mobile" : "desktop");
