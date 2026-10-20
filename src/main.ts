import * as THREE from "three";
import { createStage } from "./render/stage";
import { World } from "./sim/world";
import { Loop } from "./core/loop";
import { PerfMetrics } from "./core/metrics";
import { AudioManager } from "./audio/audio";
import { PointerInput } from "./input/pointer";
import { Hud, type HudUnit } from "./ui/hud";
import { installGameApi } from "./testing/gameApi";
import { game, gameRender } from "./game";
import { PiancoViews } from "./game/pianco/views";
import { MODEL_URLS } from "./game/pianco/models";
import { preloadModels } from "./game/pianco/glbChar";
import { useProfile, spriteStats, spriteMaterial } from "./game/pianco/spriteChar";
import { CABRA_URL } from "./game/pianco/models";
import { setMaskMode } from "./game/pianco/forge";
import { bodyVolume, sway } from "./game/pianco/render";
import type { GameRender } from "./render/types";
import type { Command } from "./sim/types";
import tuning from "../tuning/game.json";

await preloadModels(MODEL_URLS); // props em GLB próprio (Blender): disponíveis antes do primeiro quadro
const q = new URLSearchParams(location.search);
const canvas = document.getElementById("game") as HTMLCanvasElement;
const stage = createStage(canvas);
const lab = q.get("lab"); // ?lab=axe_fighter|rebel&dir=s|se → um personagem, fundo transparente, câmera pianco34 (comparação sprite×3D)
if (lab) stage.setPreset("pianco34");
// HP-C: sheet da Cabra só do perfil ativo (iso | pianco34). Falhou → fallback para o GLB HP-B (nunca tela vazia).
try { await useProfile(stage.preset()); } catch (err) { console.warn("sheet HP-C indisponível; usando GLB HP-B", err); await preloadModels([CABRA_URL]); }
(window as unknown as { __sprites: unknown }).__sprites = spriteStats;
// ?dbgcam=<azimute°>,<elevação°>,<span>[,<alvoY>] (SÓ no ?lab): câmera de diagnóstico para olhar o modelo de outros ângulos; nunca altera camera.json nem o jogo
const dbgCam = lab ? q.get("dbgcam") : null;
if (dbgCam) {
  const [az, el, span, ty = 1.1] = dbgCam.split(",").map(Number);
  const tgt = new THREE.Vector3(5.5, ty, 5), a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el), c = stage.camera;
  c.position.set(tgt.x + 20 * Math.sin(a) * Math.cos(e), tgt.y + 20 * Math.sin(e), tgt.z + 20 * Math.cos(a) * Math.cos(e));
  const asp = canvas.clientWidth / canvas.clientHeight;
  Object.assign(c, { left: -span / 2 * asp, right: span / 2 * asp, top: span / 2, bottom: -span / 2 });
  c.lookAt(tgt); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
}
if (lab && q.has("mask")) setMaskMode(true); // diagnóstico: máscaras semânticas chapadas (scripts/measure-sprite-3d.mjs)
// ?proposta=duelo|panorama (SÓ para o render PROPOSTA mobile do AD, AD-V2-06/07): enquadra em instância de captura isolada; NÃO muda camera.json nem o gate canônico
const proposta = !lab && stage.target === "mobile" ? q.get("proposta") : null;
if (proposta === "duelo" || proposta === "panorama") {
  const span = proposta === "duelo" ? 14 : 17.5, c = stage.camera, asp = canvas.clientWidth / canvas.clientHeight;
  Object.assign(c, { left: -span / 2 * asp, right: span / 2 * asp, top: span / 2, bottom: -span / 2 });
  c.updateProjectionMatrix();
  const tag = document.createElement("div");
  tag.textContent = `PROPOSTA — câmera não aprovada (${proposta}, span ${span})`;
  tag.style.cssText = "position:fixed;left:0;right:0;top:48px;padding:4px 8px;background:#30251F;color:#EDE3D0;font:600 14px sans-serif;text-align:center;z-index:9";
  document.body.appendChild(tag);
  const safe = document.createElement("div");
  safe.style.cssText = "position:fixed;left:12px;top:76px;width:366px;height:568px;border:2px dashed #EDE3D0;z-index:8;pointer-events:none";
  document.body.appendChild(safe);
}
const world = new World(game, tuning as Record<string, unknown>, Number(q.get("seed") ?? 1930));
const diag = q.get("diag") === "minicena" ? "minicena" : undefined;
if (!lab) gameRender.buildWorld(stage.scene, { target: stage.target, diag });
const views = new PiancoViews(stage.scene);
views.camera = stage.camera;
views.profile = () => stage.preset();
if (q.get("vfx") === "0") views.fx.enabled = false; // diagnóstico: vídeo sem VFX (poeira, marcadores, flash)
(window as unknown as { __spriteMaterial: unknown }).__spriteMaterial = spriteMaterial;
const audio = new AudioManager({ hit: "hitHurt", swing: "click", death: "explosion", ui: "blipSelect", won: "powerUp", lost: "explosion" });
const perf = new PerfMetrics(stage.renderer);

const unit = (instance: string) => [...world.entities.values()].find((e) => e.data.instance === instance);
const send = (c: Command) => {
  let cmd = c;
  if (c.type === "toggle-pause") cmd = { type: world.status === "paused" ? "resume" : "pause", meaningful: false };
  if (world.dispatch(cmd)) audio.play("ui", { gain: 0.4 });
};
const select = (instance: string) => { if (instance === "player-1") send({ type: "select", unit: instance, meaningful: false }); };

// Entrada (D-012): esquerdo seleciona; direito move/ataca contextual; toque = tap contextual.
const tileOf = (p: THREE.Vector3): [number, number] => [Math.min(11, Math.max(0, Math.round(p.x))), Math.min(9, Math.max(0, Math.round(p.z)))];
const pointer = new PointerInput(canvas, stage.camera, () => views.pickables(), (id, point, ev) => {
  const hit = id === null ? undefined : [...world.entities.values()].find((e) => e.id === id);
  const inst = hit ? String(hit.data.instance) : "";
  const selected = String(world.state.selected ?? "");
  if (ev.touch || ev.button === 0) {
    if (inst === "player-1") return select(inst);
    if (!ev.touch) return void (selected && send({ type: "select", unit: "", meaningful: false }));
  }
  if (!selected) return;
  if (inst === "enemy-1") send({ type: "attack", unit: selected, target: inst });
  else if (point && inst === "") send({ type: "move", unit: selected, tile: tileOf(point) });
});
void pointer;

const hud = new Hud(document.getElementById("hud")!, send, select, q.has("perf"));
if (lab) document.getElementById("hud")!.style.display = "none";

const unitList = (): HudUnit[] => {
  const out: HudUnit[] = [];
  for (const [id, v] of views.views) {
    const e = world.entities.get(id);
    out.push({ instance: v.instance, name: v.kind, side: 0, hp: Math.max(0, e?.hp ?? 0), maxHp: Number(tuning.combat.hpMultiplier) * 3, head: views.headWorld(v, stage.camera), dead: v.dead, body: e ? bodyVolume(e.pos.x, e.pos.z, TOP_Y) : [] });
  }
  return out;
};

const TOP_Y = 2.25; // altura nominal do herói (scale.json); topo do chapéu
// keyAreas = campo + corpo inteiro (pés→chapéu) dos combatentes (críticos: o HUD nunca os cobre)
const render: GameRender = {
  ...gameRender,
  keyAreas: () => [...gameRender.keyAreas(), ...[...world.entities.values()].map((e) => ({ name: String(e.data.instance), critical: true, points: bodyVolume(e.pos.x, e.pos.z, TOP_Y) }))],
};

if (lab) {
  const keep = lab;
  for (const [id, e] of [...world.entities]) if (e.kind !== keep) world.entities.delete(id);
  const e = [...world.entities.values()][0];
  e.pos.x = 5.5; e.pos.z = 5;
  e.data.facing = q.get("dir") === "se" ? Math.PI / 4 : 0;
}

if (lab) (window as unknown as { __lab: unknown }).__lab = { THREE, renderer: stage.renderer, camera: stage.camera, scene: stage.scene, views, pose: (anim: string, t: number) => { views.labPose = { anim: anim as never, t }; } };

const loop = new Loop(
  (dt) => world.step(dt),
  (frameDt) => {
    const events = world.drainEvents();
    views.onEvents(events, world);
    for (const ev of events) {
      if (ev.type === "hit") audio.play("hit", { gain: 0.5 });
      if (ev.type === "swing") audio.play("swing", { gain: 0.3 });
      if (ev.type === "death") audio.play("death", { gain: 0.6 });
      if (ev.type === "won" || ev.type === "lost") audio.play(ev.type);
    }
    views.sync(world, lab ? 0 : frameDt);
    if (lab) for (const v of views.views.values()) { v.ring.visible = false; v.sel.visible = false; v.group.traverse((o) => { if (o.userData.contactShadow) o.visible = false; }); }
    sway(performance.now() / 1000, views.reduced);
    stage.render();
    perf.frame(frameDt);
    if (!lab) hud.update(world, unitList(), stage.camera, canvas, perf);
  },
);
installGameApi(world, stage.camera, canvas, perf, loop, render, stage.target, {
  anim: (id) => views.anim(id, world),
  presentation: () => views.presentation(world),
  view: { preset: () => stage.preset(), setPreset: (p) => stage.setPreset(p) },
});
void unit;
loop.start();
if (diag) {
  (window as unknown as { __diag: unknown }).__diag = { THREE, scene: stage.scene, camera: stage.camera, renderer: stage.renderer, render: () => stage.render() }; // só no diagnóstico: passes de máscara/UV da mini-cena (M03/C04)
  // diagnóstico rotulado: sim pausada (os atores continuam onde a sim os deixou), camera canônica; NÃO satisfaz C03 sozinho
  loop.timeScale = 0;
  const tag = document.createElement("div");
  tag.textContent = "DIAGNÓSTICO — mini-cena V2 (sim pausada; props ocultos só no desenho)";
  tag.style.cssText = "position:fixed;left:8px;bottom:8px;padding:4px 8px;background:#30251F;color:#EDE3D0;font:12px sans-serif;z-index:9";
  document.body.appendChild(tag);
}

// ?autoplay=<política>: o próprio jogo joga (demonstração e vídeo)
const auto = q.get("autoplay");
if (auto && game.policies[auto]) {
  setInterval(() => {
    if (world.status === "won" || world.status === "lost") world.dispatch({ type: "restart", meaningful: false });
    const c = game.policies[auto](world);
    if (c) world.dispatch(c);
  }, game.decisionIntervalS * 1000);
}
