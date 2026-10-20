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
import { setMaskMode } from "./game/pianco/forge";
import { bodyVolume, sway } from "./game/pianco/render";
import type { GameRender } from "./render/types";
import type { Command } from "./sim/types";
import tuning from "../tuning/game.json";

const q = new URLSearchParams(location.search);
const canvas = document.getElementById("game") as HTMLCanvasElement;
const stage = createStage(canvas);
const lab = q.get("lab"); // ?lab=axe_fighter|rebel&dir=s|se → um personagem, fundo transparente, câmera pianco34 (comparação sprite×3D)
if (lab) stage.setPreset("pianco34");
if (lab && q.has("mask")) setMaskMode(true); // diagnóstico: máscaras semânticas chapadas (scripts/measure-sprite-3d.mjs)
const world = new World(game, tuning as Record<string, unknown>, Number(q.get("seed") ?? 1930));
if (!lab) gameRender.buildWorld(stage.scene, { target: stage.target });
const views = new PiancoViews(stage.scene);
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

// ?autoplay=<política>: o próprio jogo joga (demonstração e vídeo)
const auto = q.get("autoplay");
if (auto && game.policies[auto]) {
  setInterval(() => {
    if (world.status === "won" || world.status === "lost") world.dispatch({ type: "restart", meaningful: false });
    const c = game.policies[auto](world);
    if (c) world.dispatch(c);
  }, game.decisionIntervalS * 1000);
}
