import * as THREE from "three";
import type { World } from "../sim/world";
import type { Command } from "../sim/types";
import type { PerfMetrics } from "../core/metrics";
import mats from "../../golden-scene/materials.json";

export interface HudUnit { instance: string; name: string; side: number; hp: number; maxHp: number; head: THREE.Vector3; dead: boolean; /** Pontos do corpo (pés → copa) para a etiqueta nunca cobrir o outro combatente. */ body: THREE.Vector3[] }

/** HUD em DOM (papel/tinta). Lê estado e envia Commands; nunca altera a simulação. Etiquetas de HP ficam 8 px acima do chapéu. */
export class Hud {
  private plates = new Map<string, { el: HTMLElement; pips: HTMLElement }>();
  private tags = new Map<string, { el: HTMLElement; pips: HTMLElement }>();
  private hint: HTMLElement;
  private band: HTMLElement;
  private bandTitle: HTMLElement;
  private bottom: HTMLElement;
  private perf: HTMLElement | null = null;
  private last = "";

  constructor(private root: HTMLElement, private send: (c: Command) => void, private onSelect: (unit: string) => void, showPerf: boolean) {
    const r = document.documentElement.style;
    for (const [k, v] of Object.entries(mats.roles)) r.setProperty(`--${k}`, v);
    root.innerHTML = `
      <div class="hud-top">
        <button class="plate paper plate--player" data-testid="player-1" data-unit="player-1" style="--side:var(--player)" aria-label="Cabra de Gibão"><span class="name">Cabra de Gibão</span><span class="pips"></span></button>
        <div class="wordmark paper" aria-hidden="true">PIANCÓ</div>
        <button class="plate paper plate--enemy" data-testid="enemy-1" data-unit="enemy-1" style="--side:var(--enemy)" aria-label="Retirante"><span class="name">Retirante</span><span class="pips"></span></button>
      </div>
      <div class="tags"></div>
      <div class="hud-bottom">
        <button class="cmd paper" data-cmd="march" data-testid="cmd-march">Marchar</button>
        <button class="cmd paper" data-cmd="attack" data-testid="cmd-attack">Atacar</button>
        <div class="hint" data-testid="hint"></div>
        <button class="cmd paper" data-cmd="pause" data-testid="cmd-pause">Pausar</button>
      </div>
      <div class="band paper" data-testid="result"><h1></h1><button class="cmd paper" data-cmd="restart" data-testid="btn-restart">Outra vez</button></div>`;
    for (const id of ["player-1", "enemy-1"]) {
      const el = root.querySelector<HTMLElement>(`.plate[data-unit="${id}"]`)!;
      this.plates.set(id, { el, pips: el.querySelector(".pips")! });
      const tag = document.createElement("div");
      tag.className = "tag"; tag.style.setProperty("--side", id === "player-1" ? "var(--player)" : "var(--enemy)");
      root.querySelector(".tags")!.appendChild(tag);
      this.tags.set(id, { el: tag, pips: tag });
    }
    this.hint = root.querySelector(".hint")!;
    this.band = root.querySelector(".band")!;
    this.bandTitle = this.band.querySelector("h1")!;
    this.bottom = root.querySelector(".hud-bottom")!;
    root.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      const plate = t.closest<HTMLElement>(".plate");
      if (plate) { this.onSelect(plate.dataset.unit!); return; }
      const cmd = t.closest<HTMLElement>("[data-cmd]")?.dataset.cmd;
      if (!cmd) return;
      if (cmd === "march") this.send({ type: "move", unit: "player-1", tile: [7, 5] });
      else if (cmd === "attack") this.send({ type: "attack", unit: "player-1", target: "enemy-1" });
      else if (cmd === "pause") this.send({ type: "toggle-pause" });
      else if (cmd === "restart") this.send({ type: "restart", meaningful: false });
    });
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" || e.key === "p") this.send({ type: "toggle-pause" });
      if (e.key === "r") this.send({ type: "restart", meaningful: false });
    });
    if (showPerf) { this.perf = document.createElement("div"); this.perf.className = "perf"; this.perf.dataset.testid = "perf"; root.appendChild(this.perf); }
  }

  update(w: World, units: HudUnit[], camera: THREE.Camera, canvas: HTMLCanvasElement, perf: PerfMetrics): void {
    const key = `${w.status}|${w.state.selected}|${units.map((u) => `${u.instance}:${u.hp}`).join(",")}`;
    if (key !== this.last) {
      this.last = key;
      for (const u of units) {
        const p = this.plates.get(u.instance)!;
        p.el.classList.toggle("is-selected", String(w.state.selected) === u.instance);
        p.el.setAttribute("aria-label", `${u.name}, vida ${Math.max(0, u.hp)} de ${u.maxHp}`);
        const html = Array.from({ length: u.maxHp }, (_, i) => `<i class="pip${i < u.hp ? " on" : ""}"></i>`).join("");
        p.pips.innerHTML = html; this.tags.get(u.instance)!.pips.innerHTML = html;
      }
      const over = w.status === "won" || w.status === "lost";
      this.band.classList.toggle("show", over);
      this.bottom.classList.toggle("hidden", over);
      this.bandTitle.textContent = w.status === "won" ? "O Cabra de Gibão venceu o encontro" : "O Retirante venceu o encontro";
      const sel = String(w.state.selected ?? "");
      this.hint.textContent = w.status === "paused" ? "Pausado — P continua" : sel ? "Botão direito move e ataca · C troca a câmera" : "Clique num combatente para selecionar";
      (this.root.querySelector('[data-cmd="pause"]') as HTMLElement).textContent = w.status === "paused" ? "Continuar" : "Pausar";
    }
    // etiquetas de HP: 8 px acima do topo do chapéu, centradas; se cobrirem o corpo de outro combatente (contato), sobem até liberar
    const r = canvas.getBoundingClientRect();
    const toPx = (p: THREE.Vector3) => { const v = p.clone().project(camera); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; };
    const bodies = units.map((u) => { const ps = u.body.map(toPx); return ps.length ? { u, x0: Math.min(...ps.map((p) => p.x)), x1: Math.max(...ps.map((p) => p.x)), y0: Math.min(...ps.map((p) => p.y)), y1: Math.max(...ps.map((p) => p.y)) } : null; });
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    for (const u of units) {
      const t = this.tags.get(u.instance)!;
      const p = toPx(u.head);
      const h = t.el.offsetHeight || 16, wd = t.el.offsetWidth || 60;
      const hide = u.dead;
      const tx = p.x - wd / 2;
      let ty = p.y - 8 - h;
      for (const b of bodies) {
        if (!b || b.u === u || b.u.dead) continue;
        if (tx < b.x1 && tx + wd > b.x0 && ty < b.y1 && ty + h > b.y0) ty = b.y0 - h - 2; // sobe acima do chapéu do vizinho
      }
      // etiquetas também não se sobrepõem entre si: a segunda sobe acima da primeira
      if (!hide) {
        for (const q of placed) if (tx < q.x + q.w && tx + wd > q.x && ty < q.y + q.h && ty + h > q.y) ty = q.y - h - 2;
        placed.push({ x: tx, y: ty, w: wd, h });
      }
      t.el.style.transform = `translate(${Math.round(tx)}px, ${Math.round(ty)}px)`;
      t.el.style.display = hide ? "none" : "flex";
    }
    if (this.perf) {
      const m = perf.snapshot();
      this.perf.textContent = `fps p50 ${m.fpsP50}  ft p95 ${m.frameTimeP95Ms} ms  p99 ${m.frameTimeP99Ms} ms\ndraw ${m.drawCalls}  tri ${m.triangles}  tex ${m.textures}  heap ${m.jsHeapMb ?? "?"} MB\nload ${m.loadTimeMs} ms  dpr ${m.pixelRatio}  ${m.gpu}`;
    }
  }
}
