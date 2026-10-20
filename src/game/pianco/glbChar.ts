// Personagem V2 (HP-B, D-030): GLB próprio exportado do Blender (art/blender/cabra.py) — malha, UV, atlas pintado e 4 ações no arquivo.
// No runtime o material é quase sem luz (MeshBasicMaterial, sem tone mapping) para a luz 3D não lavar a pintura; a sombra projetada no chão continua.
// Sim, RNG, cadência e eventos não mudam (D-017): `pose(anim, t)` só escolhe clipe e instante, como o `forge.pose` fazia.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { AnimName } from "./forge";

/** O que `PiancoViews` precisa de um personagem (compatível com `Character` do forge). */
export interface ViewChar {
  object: THREE.Group;
  topY: number;
  triangles: number;
  pose(anim: AnimName, t: number, opts?: { speed?: number; hitT?: number }): void;
  dispose?(): void;
  /** HP-C: escolhe a direção relativa à vista e orienta o plano para a câmera (chamado a cada quadro). */
  orient?(camera: THREE.Camera, group: THREE.Object3D): void;
}

const CLIP: Record<AnimName, string> = { idle: "parado", walk: "andar", attack: "atacar", die: "morrer", hit: "levar-golpe" };
const BASE: AnimName[] = ["idle", "walk", "attack", "die"];
const HIT_S = 0.12;

interface Loaded { scene: THREE.Group; clips: Map<string, THREE.AnimationClip>; material: THREE.MeshBasicMaterial; triangles: number }
const cache = new Map<string, Promise<Loaded>>();
const loaded = new Map<string, Loaded>();
export const modelStats: Record<string, { loadMs: number; triangles: number; textures: number; materials: number }> = {};

function load(url: string): Promise<Loaded> {
  let p = cache.get(url);
  if (!p) {
    const t0 = performance.now();
    p = new GLTFLoader().loadAsync(url).then((g) => {
      let src: THREE.MeshStandardMaterial | null = null, triangles = 0;
      g.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        src = (m.material as THREE.MeshStandardMaterial);
        const geo = m.geometry;
        triangles += (geo.index ? geo.index.count : geo.getAttribute("position").count) / 3;
      });
      const map = (src as THREE.MeshStandardMaterial | null)?.map;
      if (!map) throw new Error(`${url}: GLB sem atlas`);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      // material quase sem luz: o atlas pintado É a cor final (sem tone mapping, sem gamma extra)
      const material = new THREE.MeshBasicMaterial({ map, toneMapped: false, side: THREE.FrontSide });
      // contorno pintado sem casca nem 2º material: escurece só o rasante (normal ⟂ vista) em direção ao vinho do atlas, ≤ 0,3 de mistura — sem espessura fixa (contrato AD-V2-03)
      // M03 (V2-REF C1): o rasante só existe onde há normal skinada. Em malha ESTÁTICA (props) o chunk defaultnormal_vertex nem entra no MeshBasicMaterial, vRimN ficava indefinido,
      // rimF saía 1 e 34 % de malva (0,216/0,102/0,169 linear) lavavam cupinzeiro e mandacaru — pipeline, não pintura. Props: material sem hook.
      let skinned = false;
      g.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned = true; });
      if (skinned) material.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vRimN;\nvoid main() {").replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n#ifdef USE_SKINNING\n vRimN = transformedNormal;\n#else\n vRimN = vec3(0.0, 0.0, 1.0);\n#endif");
        sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying vec3 vRimN;\nvoid main() {").replace("#include <color_fragment>", "#include <color_fragment>\n float rimF = 1.0 - clamp(abs(normalize(vRimN).z), 0.0, 1.0);\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.216, 0.102, 0.169), 0.34 * smoothstep(0.62, 0.97, rimF));");
      };
      g.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) { m.material = material; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.userData.sharedGeo = true; }
      });
      // o exportador amostra escala (sempre 1) em todos os ossos; só rotação (todos) e translação (root) importam
      for (const c of g.animations) c.tracks = c.tracks.filter((t) => t.name.endsWith(".quaternion") || (t.name === "root.position"));
      const clips = new Map(g.animations.map((c) => [c.name, c]));
      // reação de acerto = sobreposição aditiva sobre a pose-base
      const hit = clips.get(CLIP.hit);
      if (hit) THREE.AnimationUtils.makeClipAdditive(hit, 0, hit, 60);
      modelStats[url] = { loadMs: Math.round(performance.now() - t0), triangles, textures: 1, materials: 1 };
      const out = { scene: g.scene, clips, material, triangles };
      loaded.set(url, out);
      return out;
    });
    cache.set(url, p);
  }
  return p;
}

export const preloadModels = (urls: string[]): Promise<unknown> => Promise.all(urls.map(load));

/** Instância do GLB (esqueleto próprio, geometria e material compartilhados). Requer `preloadModels` antes. */
export function makeGlbChar(url: string, topY: number): ViewChar {
  const L = loaded.get(url);
  if (!L) throw new Error(`${url}: não pré-carregado (use preloadModels)`);
  const root = cloneSkinned(L.scene) as THREE.Group;
  const object = new THREE.Group();
  object.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const act = new Map<string, THREE.AnimationAction>();
  for (const [name, clip] of L.clips) {
    const a = mixer.clipAction(clip);
    if (name === CLIP.hit) a.blendMode = THREE.AdditiveAnimationBlendMode;
    a.setLoop(THREE.LoopRepeat, Infinity).setEffectiveWeight(0).play();
    act.set(name, a);
  }
  const pose: ViewChar["pose"] = (anim, t, opts = {}) => {
    const clip = L.clips.get(CLIP[anim]);
    if (!clip) return;
    for (const b of BASE) { const a = act.get(CLIP[b]); if (a) a.setEffectiveWeight(b === anim ? 1 : 0); }
    const a = act.get(CLIP[anim])!;
    const d = clip.duration;
    // idle/andar: laço; atacar: t normalizado [0,1] da cadência; morrer: t em segundos, retido no último quadro (cadáver)
    a.time = anim === "attack" ? Math.min(Math.max(t, 0), 1) * d * 0.999 : anim === "die" ? Math.min(Math.max(t, 0), d * 0.999) : ((t % d) + d) % d;
    const h = act.get(CLIP.hit);
    if (h) {
      const on = opts.hitT !== undefined && opts.hitT >= 0 && opts.hitT < HIT_S && anim !== "die";
      h.setEffectiveWeight(on ? 1 : 0);
      if (on) h.time = Math.min(opts.hitT!, HIT_S * 0.999);
    }
    mixer.update(0);
  };
  pose("idle", 0);
  return { object, topY, triangles: L.triangles, pose, dispose: () => { mixer.stopAllAction(); mixer.uncacheRoot(root); } };
}

/** Prop estático do GLB (geometria e material compartilhados entre instâncias). Requer `preloadModels`. */
export function makeStaticGlb(url: string): THREE.Group {
  const L = loaded.get(url);
  if (!L) throw new Error(`${url}: não pré-carregado (use preloadModels)`);
  const g = new THREE.Group();
  g.add(L.scene.clone(true));
  return g;
}

export const hasModel = (url: string): boolean => loaded.has(url);
