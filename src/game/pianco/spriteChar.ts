// Personagem V2-REF HP-C (D-030, AD-V2-08/09): pré-render Blender em 8 direções por perfil de câmera (iso | pianco34), exibido em um plano voltado para a câmera canônica.
// Sheet gerado por art/blender/cabra_sheet.py (RGBA, sem sombra solar, RGB dilatado nas bordas). 1 textura + 1 material por tipo de ator e perfil ATIVO;
// o outro perfil só é baixado se a câmera mudar (`useProfile`). Nenhuma malha animada é carregada junto.
// Sim, RNG, cadência e eventos não mudam: `pose(anim, t)` só escolhe quadro pelo relógio de apresentação (determinístico, independente do fps de captura).
import * as THREE from "three";
import type { AnimName } from "./forge";
import type { ViewChar } from "./glbChar";

export interface FrameRect { i: number; t: number; x: number; y: number; w: number; h: number }
export interface SheetMeta {
  profile: string;
  atlas: { w: number; h: number; file: string };
  ppu: number;                       // px de atlas por unidade de tela (mesma escala em todos os quadros: sem autozoom)
  dirs: string[];                    // S, SE, E, NE, N, NO, O, SO (orientação do ator relativa à vista)
  state_cells: Record<string, { w: number; h: number; pivot: [number, number] }>;   // "<dir>/<estado>"
  samples: Record<string, { period: number; loop: boolean; times: number[] }>;
  frames: Record<string, Record<string, FrameRect[]>>;
  sha256: string;
}
interface Sheet { meta: SheetMeta; texture: THREE.Texture; bytes: number; loadMs: number }

const STATE: Record<AnimName, string> = { idle: "parado", walk: "andar", attack: "atacar", die: "morrer", hit: "parado" };
const BASE = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
export const sheetUrl = (profile: string, ext: "png" | "json") => `${BASE}sprites/cabra-${profile}.${ext}`;

/** Material compartilhado por todos os atores desse tipo: a textura é a do perfil ativo. Unlit, sem tone mapping (o atlas já é a cor final). */
export const spriteMaterial = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, toneMapped: false, depthWrite: true, side: THREE.DoubleSide });
let current: Sheet | null = null;
let loading: Promise<void> | null = null;
export const spriteStats = { profile: "", loadMs: 0, bytes: 0, width: 0, height: 0, mipsBytes: 0, mipsBytesSeTivesse: 0, textures: 0, quads: 0, loads: 0, sha256: "" };

export const sheetReady = (): boolean => current !== null;
export const activeProfile = (): string => current?.meta.profile ?? "";

/** Baixa o sheet do perfil e descarta o anterior (memória: só o perfil ativo fica na GPU). */
export function useProfile(profile: string): Promise<void> {
  if (current?.meta.profile === profile) return Promise.resolve();
  if (loading) return loading.then(() => useProfile(profile));
  const t0 = performance.now();
  loading = (async () => {
    const meta = (await (await fetch(sheetUrl(profile, "json"))).json()) as SheetMeta;
    const tex = await new THREE.TextureLoader().loadAsync(sheetUrl(profile, "png"));
    tex.colorSpace = THREE.SRGBColorSpace;
    // sem mips (decisão C1): a margem transparente entre quadros é de 3–5 px, então níveis ≥ 2 trariam alfa do vizinho (scripts/v2c1-mips.py);
    // a câmera é fixa e a minificação máxima medida é ≈ 0,7× (mobile) → bilinear basta e poupa 1/3 da memória
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 1; tex.premultiplyAlpha = false; tex.flipY = true;
    const bytes = meta.atlas.w * meta.atlas.h * 4;
    const old = current;
    current = { meta, texture: tex, bytes, loadMs: Math.round(performance.now() - t0) };
    spriteMaterial.map = tex; spriteMaterial.needsUpdate = true;
    old?.texture.dispose();
    Object.assign(spriteStats, { profile, loadMs: current.loadMs, bytes, width: meta.atlas.w, height: meta.atlas.h, mipsBytes: 0, mipsBytesSeTivesse: Math.round(bytes * 4 / 3), textures: 1, quads: Object.values(meta.frames).reduce((n, d) => n + Object.values(d).reduce((m, a) => m + a.length, 0), 0), sha256: meta.sha256 });
    spriteStats.loads++;
  })().finally(() => { loading = null; });
  return loading;
}

/** Direção (0=S … 7=SO) da frente do ator (yaw do jogo: frente = (sen, cos) em x,z) relativa à vista: `c` = horizontal do alvo para a câmera, `r` = direita da tela no chão. */
export function directionIndex(yaw: number, cx: number, cz: number, rx: number, rz: number): number {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const ang = Math.atan2(fx * rx + fz * rz, fx * cx + fz * cz);       // 0 = S (olha para a câmera), + = para a direita da tela
  return ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
}

/** Quadro pelo relógio de apresentação (determinístico): laço (parado/andar), degraus pela cadência normalizada (atacar), retido no último (morrer). */
export function pickFrame(anim: AnimName, t: number, times: number[], period: number): number {
  const n = times.length;
  if (anim === "attack") { const s = Math.min(Math.max(t, 0), 1) * period * 0.999; let k = 0; for (let j = 0; j < n; j++) if (times[j] <= s) k = j; return k; }
  if (anim === "die") { const s = Math.min(Math.max(t, 0), period); let k = 0; for (let j = 0; j < n; j++) if (times[j] <= s + 1e-9) k = j; return k; }
  const ph = (((t % period) + period) % period) / period;
  return Math.min(n - 1, Math.floor(ph * n));
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

/** Ator-sprite: um plano por instância (geometria própria, 4 vértices; UV do quadro atual). */
export function makeSpriteChar(topY: number): ViewChar & { orient(camera: THREE.Camera, group: THREE.Object3D): void; lastFrame: { dir: string; state: string; i: number } } {
  const geo = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geo, spriteMaterial);
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  mesh.userData.sharedGeo = false; mesh.userData.spriteQuad = true;
  mesh.raycast = () => { /* picking pela unidade lógica (cilindro abaixo), não pela borda vazia do quad */ };
  mesh.renderOrder = 1;
  const object = new THREE.Group();
  object.add(mesh);
  // volume de picking = unidade lógica (pés ±0,4 tile, altura nominal do ator); invisível, só recebe raios
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, topY, 10), new THREE.MeshBasicMaterial({ visible: false }));
  pick.position.y = topY / 2; pick.userData.sharedGeo = false;
  object.add(pick);
  let anim: AnimName = "idle", tAnim = 0, dir = "S";
  const last = { dir: "S", state: "parado", i: 0 };

  const place = (): void => {
    if (!current) { mesh.visible = false; return; }
    const m = current.meta, st = STATE[anim];
    const fr = m.frames[dir]?.[st];
    const cell = m.state_cells[`${dir}/${st}`];
    const smp = m.samples[st];
    if (!fr || !cell || !smp) { mesh.visible = false; return; }
    mesh.visible = true;
    const i = pickFrame(anim, tAnim, smp.times, smp.period);
    const f = fr[i];
    last.dir = dir; last.state = st; last.i = i;
    const W = m.atlas.w, H = m.atlas.h;
    const u0 = f.x / W, u1 = (f.x + f.w) / W, v1 = 1 - f.y / H, v0 = 1 - (f.y + f.h) / H;
    const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
    uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
    uv.needsUpdate = true;
    mesh.scale.set(cell.w / m.ppu, cell.h / m.ppu, 1);
    // posição do centro do quad em coordenadas de TELA relativas ao pivô (px do atlas → unidades de tela); aplicada em orient()
    mesh.userData.off = [(cell.w / 2 - cell.pivot[0]) / m.ppu, (cell.pivot[1] - cell.h / 2) / m.ppu];
    mesh.userData.below = (cell.h - cell.pivot[1]) / m.ppu;
  };

  const pose: ViewChar["pose"] = (a, t) => { anim = a; tAnim = t; place(); };

  /** Direção relativa à vista e plano voltado para a câmera. Chamado a cada quadro, depois de o grupo receber `rotation.y = facing`. */
  const orient = (camera: THREE.Camera, group: THREE.Object3D): void => {
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(v1, v2, v3);              // v1 = direita da tela, v2 = cima da tela, v3 = atrás da câmera (+z da câmera)
    const right = v1.clone(), up = v2.clone(), back = v3.clone();
    const ch = new THREE.Vector3(back.x, 0, back.z).normalize();   // horizontal: do alvo para a câmera
    const rh = new THREE.Vector3(right.x, 0, right.z).normalize();
    const yaw = group.rotation.y;
    const k = directionIndex(yaw, ch.x, ch.z, rh.x, rh.z);
    const d = current?.meta.dirs[k] ?? "S";
    if (d !== dir) { dir = d; place(); }
    // plano voltado para a câmera, no espaço local do grupo (que gira com o ator)
    group.getWorldQuaternion(qa).invert();
    qb.copy(camera.quaternion);
    mesh.quaternion.copy(qa.multiply(qb));
    const off = (mesh.userData.off as number[] | undefined) ?? [0, 0];
    const below = (mesh.userData.below as number | undefined) ?? 0.3;
    // deslocamento no mundo: direita/cima da tela + viés de profundidade para a câmera (o conteúdo abaixo do pivô não afunda no chão: bias = abaixo/tan(elevação))
    const cosEl = Math.min(1, Math.max(0, up.y)), sinEl = Math.max(0.2, Math.sqrt(1 - cosEl * cosEl));
    const bias = (below + 0.06) * cosEl / sinEl;
    const w = right.multiplyScalar(off[0]).add(up.multiplyScalar(off[1])).add(back.multiplyScalar(bias));
    // world → local do grupo (só rotação; o grupo não tem escala)
    w.applyQuaternion(group.getWorldQuaternion(qb).invert());
    mesh.position.copy(w);
  };

  return {
    object, topY, triangles: 2, pose, orient, lastFrame: last,
    dispose: () => { geo.dispose(); (pick.geometry as THREE.BufferGeometry).dispose(); (pick.material as THREE.Material).dispose(); },
  };
}
