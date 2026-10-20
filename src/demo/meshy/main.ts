// DEMO MESHY — isolada do jogo canônico. Não importa src/sim, src/game/<jogo>/index.ts nem main.ts.
// Serf Meshy rigado (GLB) + árvores/chão PROVISÓRIOS (props procedurais do spike). Câmera própria, parâmetros em ?query.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import cam from "../../../golden-scene/camera.json";
import light from "../../../golden-scene/lighting.json";
import scale from "../../../golden-scene/scale.json";
import { contactShadow } from "../../render/contact";
import { roleHex } from "../../render/materials";
import { ground, groundDetail, mandacaru } from "../../game/pianco/props";

type ViewName = "game" | "close" | "orbit" | "front";
type ClipName = "bind" | "idle" | "walk" | "run";
type ClipMode = "mixed" | ClipName;
type ToneName = "none" | "aces" | "neutral";
type LightName = "game" | "simple";

const boxArr = (b: THREE.Box3): number[][] => [b.min.toArray(), b.max.toArray()];
const q = new URLSearchParams(location.search);
const canvas = document.getElementById("stage") as HTMLCanvasElement;
const isMobile = innerWidth < 700;
const T = cam.targets[isMobile ? "mobile" : "desktop"];
const ISO = T.presets.iso;
const SERF_H = scale.roles.rebel.height; // altura do humano na Golden Scene (tiles lógicos)
const BASE = import.meta.env.BASE_URL;
const TONE: Record<ToneName, THREE.ToneMapping> = { none: THREE.NoToneMapping, aces: THREE.ACESFilmicToneMapping, neutral: THREE.NeutralToneMapping };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: "high-performance", preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, T.viewport.dprCap));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
const BG = new THREE.Color(light.background);
scene.background = BG; // sem fog, sem bloom (nada que desbote a textura)

// ---- luz: "game" = rig da Golden Scene; "simple" = hemisfério + 1 direcional branca ----
const focus = new THREE.Vector3(...(ISO.target as [number, number, number]));
const rigGame = new THREE.Group();
rigGame.add(new THREE.HemisphereLight(light.hemisphere.sky, light.hemisphere.ground, light.hemisphere.intensity), new THREE.AmbientLight(light.ambient.color, light.ambient.intensity));
const keyGame = new THREE.DirectionalLight(light.key.color, light.key.intensity);
const rigSimple = new THREE.Group();
rigSimple.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c4, 1.9));
const keySimple = new THREE.DirectionalLight(0xffffff, 1.4);
for (const k of [keyGame, keySimple]) {
  k.position.copy(focus).add(new THREE.Vector3(...(light.key.offsetFromSceneTarget as [number, number, number])));
  k.target.position.copy(focus);
  k.castShadow = true;
  const size = isMobile ? light.key.shadow.mapSize.mobile : light.key.shadow.mapSize.desktop;
  k.shadow.mapSize.set(size, size);
  const [l, r, b, t] = light.key.shadow.bounds;
  Object.assign(k.shadow.camera, { left: l, right: r, bottom: b, top: t, near: light.key.shadow.near, far: light.key.shadow.far });
  k.shadow.bias = light.key.shadow.bias;
  k.shadow.normalBias = light.key.shadow.normalBias;
}
rigGame.add(keyGame, keyGame.target);
rigSimple.add(keySimple, keySimple.target);
scene.add(rigGame, rigSimple);

// ---- câmera: ortográfica, MESMA geometria da câmera canônica (copiada de golden-scene/camera.json) + órbita livre ----
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, ISO.near, ISO.far);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = false;
controls.enabled = false;
const isoOffset = new THREE.Vector3(...(ISO.position as [number, number, number])).sub(focus);
let view: ViewName = "game";
let viewSpan: number = ISO.verticalSpan;

// ---- cena estática provisória ----
const world = new THREE.Group();
scene.add(world);
const gnd = ground(5.5, 4.5, 40, isMobile);
const detail = groundDetail(7, isMobile);
const trees = new THREE.Group();
for (const [x, z, s] of [[3.2, -1.4, 1], [8.8, -0.2, 2], [-0.8, 5.2, 3], [10.6, 5.6, 4]] as const) { const t = mandacaru(s); t.position.set(x, 0, z); trees.add(t); }
world.add(gnd, detail, trees);

// ---- serfs Meshy ----
interface Serf { root: THREE.Group; model: THREE.Object3D; mixer: THREE.AnimationMixer; actions: Record<ClipName, THREE.AnimationAction>; current: ClipName; mixedClip: ClipName; phase: number; angle: number; center: THREE.Vector3; radius: number; orbits: boolean; skel?: THREE.SkeletonHelper }
const serfs: Serf[] = [];
const selectables: THREE.Object3D[] = [];
let walkCircle = true;
let clipMode: ClipMode = "mixed";
let selected: Serf | null = null;
let timeFrozen = q.has("freeze");
const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 40), new THREE.MeshBasicMaterial({ color: roleHex("player"), side: THREE.DoubleSide, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.visible = false; ring.renderOrder = 0;
const clipInfo: Record<string, { duration: number; tracks: number; hipsTravel: number }> = {};
let modelInfo: Record<string, unknown> = {};

const loader = new GLTFLoader();
const load = (name: string): Promise<GLTF> => loader.loadAsync(`${BASE}assets/meshy/serf/${name}.glb`);

let tPass = 0; // instante do ciclo de andar em que os pés se cruzam (usado como "parado")
function setClip(s: Serf, name: ClipName, fade = 0.2): void {
  if (s.current === name && s.actions[name].isRunning()) return;
  const next = s.actions[name];
  const prev = s.actions[s.current];
  next.reset().play();
  if (fade <= 0) { for (const a of Object.values(s.actions)) if (a !== next) a.stop(); }
  if (name === "idle") { next.time = tPass; next.timeScale = 0; } else next.timeScale = 1;
  if (prev !== next && fade > 0) prev.crossFadeTo(next, fade, false);
  s.current = name;
}

function buildSerf(src: GLTF, clips: Record<ClipName, THREE.AnimationClip>, i: number, pos: THREE.Vector3, orbits: boolean, mixed: ClipName, unitScale: number, footOffsetY: number, center: THREE.Vector3): Serf {
  const model = cloneSkinned(src.scene);
  model.scale.setScalar(unitScale);
  model.position.set(-center.x * unitScale, footOffsetY, -center.z * unitScale);
  model.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.serf = i; } });
  const root = new THREE.Group();
  root.add(model);
  contactShadow(root, 0.62);
  root.position.copy(pos);
  const mixer = new THREE.AnimationMixer(model);
  const actions = { bind: mixer.clipAction(clips.bind), idle: mixer.clipAction(clips.idle), walk: mixer.clipAction(clips.walk), run: mixer.clipAction(clips.run) };
  for (const a of Object.values(actions)) { a.setEffectiveWeight(1); }
  const s: Serf = { root, model, mixer, actions, current: mixed, mixedClip: mixed, phase: i * 0.37, angle: i * 1.7, center: pos.clone(), radius: 2.1, orbits };
  actions[mixed].play();
  if (mixed === "idle") { actions.idle.time = tPass; actions.idle.timeScale = 0; } else mixer.setTime(s.phase * clips[mixed].duration);
  world.add(root);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).userData.serf === i) selectables.push(o); });
  return s;
}

function measure(model: THREE.Object3D, mixer: THREE.AnimationMixer, times: number[]): { box: THREE.Box3; minYs: number[] } {
  const box = new THREE.Box3();
  const minYs: number[] = [];
  for (const t of times) {
    mixer.setTime(t);
    model.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(model, true);
    minYs.push(b.min.y);
    box.union(b);
  }
  return { box, minYs };
}

// Árvore Meshy entregue pelo sponsor. Padrão: cópia otimizada (16k tris, 1024²); ?tree=orig carrega o original (1,73 M tris) em 1 instância.
const treeInfo: Record<string, unknown> = {};
async function loadTrees(): Promise<void> {
  const orig = q.get("tree") === "orig";
  const file = orig ? "arvore-original" : "arvore-lod-16k";
  const t0 = performance.now();
  const g = await loader.loadAsync(`${BASE}assets/meshy/arvore/${file}.glb`);
  const box = new THREE.Box3().setFromObject(g.scene);
  const size = box.getSize(new THREE.Vector3());
  const k = scale.roles.juazeiro.height / size.y; // altura da árvore grande da Golden Scene
  const holder = new THREE.Group();
  g.scene.scale.setScalar(k);
  g.scene.position.set(-(box.min.x + size.x / 2) * k, -box.min.y * k, -(box.min.z + size.z / 2) * k);
  let tris = 0;
  g.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    tris += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute("position").count) / 3;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
  });
  holder.add(g.scene);
  const spots: Array<[number, number, number]> = orig ? [[12, 1, 0]] : [[-1.5, 1.2, 0.4], [12, 0.4, 2.1], [12.5, 8.8, 4.2], [0.2, 9.8, 5.5]];
  for (const [x, z, rot] of spots) {
    const inst = holder.clone(); // compartilha geometria e material
    inst.position.set(x, 0, z); inst.rotation.y = rot;
    contactShadow(inst, 1.6);
    trees.add(inst);
  }
  Object.assign(treeInfo, { file, loadMs: Math.round(performance.now() - t0), trisPerInstance: tris, instances: spots.length, originalBox: [box.min.toArray(), box.max.toArray()], sizeY: size.y, scaleApplied: k, heightTiles: scale.roles.juazeiro.height });
}

async function init(): Promise<void> {
  const status = document.getElementById("status")!;
  const [rigged, walk, run] = await Promise.all([load("serf-rigged"), load("serf-walk"), load("serf-run")]);
  await loadTrees();
  const walkClip = walk.animations[0];
  const clips: Record<ClipName, THREE.AnimationClip> = { bind: rigged.animations[0], idle: walkClip.clone(), walk: walkClip, run: run.animations[0] };
  clips.idle.name = "idle(walk@passagem)";
  for (const [k, c] of Object.entries(clips)) {
    const hips = c.tracks.find((t) => /Hips\.position/.test(t.name));
    let travel = 0;
    if (hips) { const v = hips.values; const n = v.length / 3; let dx = 0, dz = 0; for (let i = 0; i < n; i++) { dx = Math.max(dx, Math.abs(v[i * 3] - v[0])); dz = Math.max(dz, Math.abs(v[i * 3 + 2] - v[2])); } travel = Math.max(dx, dz); }
    clipInfo[k] = { duration: c.duration, tracks: c.tracks.length, hipsTravel: travel };
  }
  // texturas: albedo sempre em sRGB; nada de tone-mapping forçado no material
  const mats = new Set<THREE.Material>();
  walk.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x)); });
  const matInfo: Record<string, unknown>[] = [];
  for (const m of mats) {
    const s = m as THREE.MeshStandardMaterial;
    if (s.map) s.map.colorSpace = THREE.SRGBColorSpace;
    s.toneMapped = true;
    if (s.map) s.map.anisotropy = 4;
    matInfo.push({ type: s.type, metalness: s.metalness, roughness: s.roughness, hasMap: !!s.map, hasNormal: !!s.normalMap, hasMR: !!s.metalnessMap, mapColorSpace: s.map?.colorSpace });
  }
  // escala e pivô: medido com a pose do clip "andar" (amostras ao longo do ciclo), altura = SERF_H, pés em y=0
  const probe = cloneSkinned(walk.scene);
  const probeMixer = new THREE.AnimationMixer(probe);
  probeMixer.clipAction(clips.bind).play();
  const { box: poseBox } = measure(probe, probeMixer, [0]);
  const height = poseBox.max.y - poseBox.min.y;
  const unitScale = SERF_H / height;
  const center = poseBox.getCenter(new THREE.Vector3());
  const footOffsetY = -poseBox.min.y * unitScale;
  // frame de passagem: pés mais próximos em Z ao longo do ciclo de andar
  {
    probeMixer.stopAllAction(); probeMixer.uncacheRoot(probe);
    probeMixer.clipAction(walkClip).play();
    const lf = probe.getObjectByName("LeftFoot")!, rf = probe.getObjectByName("RightFoot")!;
    let best = Infinity;
    for (let i = 0; i < 32; i++) {
      const t = (i / 32) * walkClip.duration;
      probeMixer.setTime(t); probe.updateMatrixWorld(true);
      const d = Math.abs(lf.getWorldPosition(new THREE.Vector3()).z - rf.getWorldPosition(new THREE.Vector3()).z);
      if (d < best) { best = d; tPass = t; }
    }
  }
  // checa contato com o chão em cada clip (min y do corpo ao longo do ciclo, na escala final)
  const contact: Record<string, { minY: number; maxY: number }> = {};
  for (const k of ["bind", "idle", "walk", "run"] as const) {
    probeMixer.stopAllAction(); probeMixer.uncacheRoot(probe);
    const a = probeMixer.clipAction(clips[k]); a.play();
    const times = k === "idle" ? [tPass] : Array.from({ length: 12 }, (_, i) => (i / 12) * clips[k].duration);
    const { minYs } = measure(probe, probeMixer, times);
    const ys = minYs.map((y) => (y - poseBox.min.y) * unitScale);
    contact[k] = { minY: Math.min(...ys), maxY: Math.max(...ys) };
  }
  modelInfo = { originalHeight: height, unitScale, serfHeightTiles: SERF_H, poseBox: boxArr(poseBox), footOffsetY, contact, materials: matInfo };

  const mix: ClipName[] = ["walk", "walk", "run", "idle"];
  const cx = 5.5, cz = 5;
  [[cx - 2.4, cz - 0.5], [cx + 2.4, cz + 0.5], [cx, cz - 2.6], [cx + 0.2, cz + 2.4]].forEach(([x, z], i) => {
    const s = buildSerf(walk, clips, i, new THREE.Vector3(x, 0, z), i < 3, mix[i], unitScale, footOffsetY, center);
    s.center.set(x, 0, z); // centro do círculo
    serfs.push(s);
  });
  // serf do close: parado à frente, de frente para a câmera isométrica, andando no lugar
  const closeSerf = buildSerf(walk, clips, 4, new THREE.Vector3(8.4, 0, 7.3), false, "walk", unitScale, footOffsetY, center);
  closeSerf.root.rotation.y = Math.PI / 4;
  serfs.push(closeSerf);
  world.add(ring);
  applyClips();
  applyTone(((q.get("tm") as ToneName) || DEFAULT_TONE));
  applyLight((q.get("light") as LightName) || "game");
  setView((q.get("view") as ViewName) || "game");
  if (q.has("skel")) setSkeleton(true);
  status.textContent = "pronto";
  document.body.dataset.ready = "1";
}

// ---- estados ----
const DEFAULT_TONE: ToneName = "none";
let tone: ToneName = DEFAULT_TONE;
let lightName: LightName = "game";

function applyClips(fade = 0.15): void {
  for (const s of serfs) {
    const name = clipMode === "mixed" ? s.mixedClip : clipMode;
    setClip(s, name, fade);
  }
}
function applyTone(t: ToneName): void {
  tone = t;
  renderer.toneMapping = TONE[t];
  renderer.toneMappingExposure = t === "none" ? 1 : light.exposure;
  scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
  syncUi();
}
function applyLight(n: LightName): void {
  lightName = n;
  rigGame.visible = n === "game";
  rigSimple.visible = n === "simple";
  syncUi();
}
function setSkeleton(on: boolean): void {
  for (const s of serfs) {
    if (on && !s.skel) { s.skel = new THREE.SkeletonHelper(s.model); (s.skel.material as THREE.LineBasicMaterial).depthTest = false; (s.skel.material as THREE.LineBasicMaterial).color.set(0x00ffcc); s.skel.renderOrder = 10; scene.add(s.skel); }
    if (s.skel) s.skel.visible = on;
  }
  syncUi();
}

function setView(v: ViewName): void {
  view = v;
  const close = serfs[4];
  const set = (target: THREE.Vector3, span: number, offset: THREE.Vector3) => {
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    viewSpan = span;
    camera.lookAt(target);
  };
  const showAll = (on: boolean) => { for (const o of [gnd, detail, trees]) o.visible = on; for (const s of serfs.slice(0, 4)) s.root.visible = on; };
  showAll(true);
  scene.background = BG;
  if (v === "game" || v === "orbit") {
    set(focus, ISO.verticalSpan, isoOffset);
    controls.enabled = v === "orbit";
  } else if (v === "close") {
    const t = close.root.position.clone().setY(SERF_H * 0.5);
    set(t, isMobile ? 5.2 : 4.2, isoOffset);
    controls.enabled = false;
  } else {
    // frontal: mesmo enquadramento da imagem fonte (serf de frente, câmera ao nível do peito, fundo liso)
    showAll(false);
    scene.background = new THREE.Color(0x9a9a9a);
    close.root.rotation.y = 0;
    const t = close.root.position.clone().setY(SERF_H * 0.5);
    set(t, SERF_H * 1.12, new THREE.Vector3(0, 0, 30));
    controls.enabled = false;
  }
  controls.update();
  frame();
  syncUi();
}

function frame(): void {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  const halfH = ISO.verticalSpan / 2, halfW = halfH * (w / h);
  Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH, near: ISO.near, far: ISO.far * 2 });
  camera.zoom = ISO.verticalSpan / viewSpan;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
addEventListener("resize", frame);

// ---- seleção por clique ----
const ray = new THREE.Raycaster();
canvas.addEventListener("pointerdown", (e) => {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.intersectObjects(selectables, false)[0];
  selected = hit ? serfs[hit.object.userData.serf as number] : null;
  ring.visible = !!selected;
});

// ---- loop ----
const clock = new THREE.Clock();
const frameTimes: number[] = [];
let lastT = performance.now();
function placeOnCircle(s: Serf): void {
  s.root.position.set(s.center.x + Math.cos(s.angle) * s.radius, 0, s.center.z + Math.sin(s.angle) * s.radius);
  s.root.rotation.y = Math.atan2(-Math.sin(s.angle), Math.cos(s.angle)); // tangente (modelo olha para +Z)
}
let paused = false; // captura em renderizador por software: pausa o loop e renderiza sob demanda
function renderOnce(): void {
  for (const s of serfs) if (walkCircle && s.orbits && (s.current === "walk" || s.current === "run")) placeOnCircle(s);
  if (selected) ring.position.set(selected.root.position.x, 0.02, selected.root.position.z);
  if (view === "orbit") controls.update();
  renderer.info.reset();
  renderer.render(scene, camera);
}
function tick(): void {
  requestAnimationFrame(tick);
  if (paused) return;
  const now = performance.now();
  frameTimes.push(now - lastT); lastT = now;
  if (frameTimes.length > 600) frameTimes.shift();
  const dt = Math.min(clock.getDelta(), 0.1);
  if (!timeFrozen) {
    for (const s of serfs) {
      s.mixer.update(dt);
      if (s.current === "idle") s.model.scale.y = s.model.scale.x * (1 + 0.006 * Math.sin(clock.elapsedTime * 2 + s.phase * 6));
      else s.model.scale.y = s.model.scale.x;
      if (walkCircle && s.orbits && (s.current === "walk" || s.current === "run")) {
        const speed = s.current === "run" ? 3.4 : 1.7;
        s.angle += (speed / s.radius) * dt;
        placeOnCircle(s);
      }
    }
  }
  if (selected) ring.position.set(selected.root.position.x, 0.02, selected.root.position.z);
  if (view === "orbit") controls.update();
  renderer.info.reset();
  renderer.render(scene, camera);
}

// ---- painel ----
interface Opt { id: string; label: string; on: () => boolean; run: () => void }
const groups: Array<{ title: string; opts: Opt[] }> = [
  { title: "Câmera", opts: [
    { id: "v-game", label: "Câmera do jogo", on: () => view === "game", run: () => setView("game") },
    { id: "v-close", label: "Close", on: () => view === "close", run: () => setView("close") },
    { id: "v-orbit", label: "Órbita livre", on: () => view === "orbit", run: () => setView("orbit") },
  ] },
  { title: "Clip", opts: (["mixed", "idle", "walk", "run", "bind"] as ClipMode[]).map((m) => ({ id: `c-${m}`, label: { mixed: "Misto", idle: "Parado", walk: "Andar", run: "Correr", bind: "T-pose do rig" }[m], on: () => clipMode === m, run: () => { clipMode = m; applyClips(); syncUi(); } })) },
  { title: "Movimento", opts: [{ id: "circle", label: "Andar em círculo", on: () => walkCircle, run: () => { walkCircle = !walkCircle; syncUi(); } }] },
  { title: "Tone mapping", opts: (["none", "aces", "neutral"] as ToneName[]).map((t) => ({ id: `t-${t}`, label: { none: "Nenhum", aces: "ACES", neutral: "Neutro" }[t], on: () => tone === t, run: () => applyTone(t) })) },
  { title: "Luz", opts: (["game", "simple"] as LightName[]).map((l) => ({ id: `l-${l}`, label: { game: "Luz do jogo", simple: "Luz simples" }[l], on: () => lightName === l, run: () => applyLight(l) })) },
  { title: "Rig", opts: [{ id: "skel", label: "Esqueleto", on: () => !!serfs[0]?.skel?.visible, run: () => setSkeleton(!serfs[0]?.skel?.visible) }] },
];
const panel = document.getElementById("panel")!;
const buttons = new Map<string, { b: HTMLButtonElement; o: Opt }>();
for (const g of groups) {
  const d = document.createElement("div"); d.className = "grp"; d.innerHTML = `<span>${g.title}</span>`;
  for (const o of g.opts) { const b = document.createElement("button"); b.id = o.id; b.type = "button"; b.textContent = o.label; b.addEventListener("click", o.run); d.append(b); buttons.set(o.id, { b, o }); }
  panel.append(d);
}
function syncUi(): void { for (const { b, o } of buttons.values()) b.setAttribute("aria-pressed", String(o.on())); }
const toggle = document.getElementById("toggle") as HTMLButtonElement;
const setPanel = (open: boolean) => { panel.hidden = !open; toggle.setAttribute("aria-expanded", String(open)); };
toggle.addEventListener("click", () => setPanel(panel.hidden));
setPanel(!isMobile);
if (q.has("clean")) document.body.classList.add("clean");
if (q.has("bare")) document.body.classList.add("clean", "bare");

// ---- API de teste/medição (usada pelo Playwright) ----
declare global { interface Window { __demo: unknown } }
window.__demo = {
  ready: () => document.body.dataset.ready === "1",
  setView, applyTone, applyLight, setSkeleton, applyClips,
  setClipMode: (m: ClipMode) => { clipMode = m; applyClips(0); syncUi(); },
  setCircle: (on: boolean) => { walkCircle = on; syncUi(); },
  freeze: (on: boolean) => { timeFrozen = on; },
  /** posiciona todos os mixers no tempo t do clip atual (s) e para o tempo */
  seek: (t: number) => { timeFrozen = true; for (const s of serfs) { s.mixer.setTime(t); s.root.updateMatrixWorld(true); } },
  select: (i: number) => { selected = serfs[i]; ring.visible = true; },
  boneY: (i: number, name: string) => { const b = serfs[i].model.getObjectByName(name); return b ? b.getWorldPosition(new THREE.Vector3()).toArray() : null; },
  serfBox: (i: number) => boxArr(new THREE.Box3().setFromObject(serfs[i].model, true)),
  serfPos: (i: number) => serfs[i].root.position.toArray(),
  info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
  fps: () => { const a = frameTimes.slice(-300).sort((x, y) => x - y); const avg = a.reduce((x, y) => x + y, 0) / (a.length || 1); return { frames: a.length, avgMs: avg, p95Ms: a[Math.floor(a.length * 0.95)] ?? 0, fps: 1000 / avg }; },
  /** referência de medição: albedo puro (MeshBasicMaterial com a mesma textura), sem luz */
  unlit: (on: boolean) => { for (const s of serfs) s.model.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (on) { m.userData.orig ??= m.material; const src = m.userData.orig as THREE.MeshStandardMaterial; m.material = new THREE.MeshBasicMaterial({ map: src.map }); } else if (m.userData.orig) m.material = m.userData.orig as THREE.Material; }); },
  pause: (on: boolean) => { paused = on; }, renderOnce,
  resetFrames: () => { frameTimes.length = 0; },
  clips: () => clipInfo, model: () => modelInfo, tree: () => treeInfo, tone: () => tone, light: () => lightName,
  current: () => serfs.map((s) => s.current),
};

tick();
init().catch((e) => { document.getElementById("status")!.textContent = `erro: ${String(e)}`; console.error(e); });
