import { Rng } from "../core/rng";
import type { Command, Entity, GameDefinition, SimEvent, Status, Vec3 } from "./types";

export const SIM_DT = 1 / 60;
/** Sem nenhum evento por este tempo de jogo, com status "playing" = softlock. */
export const SOFTLOCK_S = 30;
/** Intervalo sem decisão do jogador que conta como "tempo parado" (downtime). */
export const DOWNTIME_GAP_S = 8;

export interface DecisionStats {
  decisions: number;
  firstMeaningfulActionS: number | null;
  lastDecisionS: number;
  downtimeS: number;
  byType: Record<string, number>;
}

export class World {
  readonly def: GameDefinition;
  readonly tuning: Record<string, unknown>;
  seed = 1;
  rng = new Rng(1);
  time = 0;
  tick = 0;
  status: Status = "ready";
  entities = new Map<number, Entity>();
  /** Estado de jogo genérico (vidas, ouro, onda...). Só números/strings/booleans. */
  state: Record<string, number | string | boolean> = {};
  stats: DecisionStats = World.emptyStats();
  lastEventAt = 0;
  private nextId = 1;
  private pending: SimEvent[] = [];
  readonly log: SimEvent[] = [];

  constructor(def: GameDefinition, tuning: Record<string, unknown>, seed = 1) {
    this.def = def;
    this.tuning = tuning;
    this.reset(seed);
  }

  static emptyStats(): DecisionStats {
    return { decisions: 0, firstMeaningfulActionS: null, lastDecisionS: 0, downtimeS: 0, byType: {} };
  }

  reset(seed = this.seed): void {
    this.seed = seed;
    this.rng = new Rng(seed);
    this.time = 0;
    this.tick = 0;
    this.status = "ready";
    this.entities.clear();
    this.state = {};
    this.stats = World.emptyStats();
    this.nextId = 1;
    this.pending = [];
    this.log.length = 0;
    this.lastEventAt = 0;
    this.def.create(this);
    this.emit({ type: "reset", seed });
  }

  spawn(kind: string, pos: Vec3, props: Partial<Omit<Entity, "id" | "kind" | "pos">> = {}): Entity {
    const e: Entity = { id: this.nextId++, kind, pos: { ...pos }, data: {}, ...props };
    this.entities.set(e.id, e);
    this.emit({ type: "spawn", id: e.id, kind, pos: { ...e.pos } });
    return e;
  }

  despawn(id: number, reason = "despawn"): void {
    const e = this.entities.get(id);
    if (!e) return;
    this.entities.delete(id);
    this.emit({ type: reason, id, kind: e.kind, pos: { ...e.pos } });
  }

  byKind(kind: string): Entity[] {
    const out: Entity[] = [];
    for (const e of this.entities.values()) if (e.kind === kind) out.push(e);
    return out;
  }

  emit(ev: Omit<SimEvent, "t">): void {
    const full = { ...ev, t: this.time } as SimEvent;
    this.pending.push(full);
    this.log.push(full);
    if (this.log.length > 300) this.log.shift();
    this.lastEventAt = this.time;
  }

  /** Eventos desde a última chamada (render/áudio/efeitos consomem). */
  drainEvents(): SimEvent[] {
    const out = this.pending;
    this.pending = [];
    return out;
  }

  num(key: string): number { return Number(this.state[key] ?? 0); }
  tune<T = number>(path: string): T {
    let cur: unknown = this.tuning;
    for (const k of path.split(".")) cur = (cur as Record<string, unknown> | undefined)?.[k];
    if (cur === undefined) throw new Error(`tuning ausente: ${path}`);
    return cur as T;
  }

  dispatch(cmd: Command): boolean {
    switch (cmd.type) {
      case "start":
        if (this.status !== "ready") return false;
        this.status = "playing";
        this.emit({ type: "start" });
        return true;
      case "pause":
        if (this.status !== "playing") return false;
        this.status = "paused";
        this.emit({ type: "pause" });
        return true;
      case "resume":
        if (this.status !== "paused") return false;
        this.status = "playing";
        this.emit({ type: "resume" });
        return true;
      case "restart":
        this.reset(typeof cmd.seed === "number" ? cmd.seed : this.seed);
        return true;
    }
    if (this.status !== "playing") return false;
    let handled = false;
    for (const s of this.def.systems) if (s.onCommand?.(this, cmd)) { handled = true; break; }
    if (handled && cmd.meaningful !== false) this.recordDecision(cmd.type);
    return handled;
  }

  private recordDecision(type: string): void {
    const st = this.stats;
    if (st.firstMeaningfulActionS === null) st.firstMeaningfulActionS = this.time;
    const gap = this.time - st.lastDecisionS;
    if (gap > DOWNTIME_GAP_S) st.downtimeS += gap - DOWNTIME_GAP_S;
    st.lastDecisionS = this.time;
    st.decisions++;
    st.byType[type] = (st.byType[type] ?? 0) + 1;
  }

  step(dt = SIM_DT): void {
    if (this.status !== "playing") return;
    for (const s of this.def.systems) {
      s.update(this, dt);
      if (this.status !== "playing") break;
    }
    this.time += dt;
    this.tick++;
  }

  win(reason = "win"): void { if (this.status === "playing") { this.status = "won"; this.emit({ type: "won", reason }); } }
  lose(reason = "lose"): void { if (this.status === "playing") { this.status = "lost"; this.emit({ type: "lost", reason }); } }

  isSoftlocked(): boolean { return this.status === "playing" && this.time - this.lastEventAt > SOFTLOCK_S; }

  /** Métricas indiretas de ritmo/escolha (nunca "diversão"). */
  pacing() {
    const minutes = Math.max(this.time / 60, 1e-9);
    const trailing = this.status === "playing" ? Math.max(0, this.time - this.stats.lastDecisionS - DOWNTIME_GAP_S) : 0;
    return {
      durationS: round(this.time),
      decisions: this.stats.decisions,
      decisionsPerMinute: round(this.stats.decisions / minutes),
      firstMeaningfulActionS: this.stats.firstMeaningfulActionS === null ? null : round(this.stats.firstMeaningfulActionS),
      downtimeRatio: round((this.stats.downtimeS + trailing) / Math.max(this.time, 1e-9)),
      decisionsByType: { ...this.stats.byType },
    };
  }

  snapshot() {
    return {
      game: this.def.id,
      version: this.def.version,
      seed: this.seed,
      status: this.status,
      time: round(this.time),
      tick: this.tick,
      state: { ...this.state },
      entityCount: this.entities.size,
      pacing: this.pacing(),
      softlocked: this.isSoftlocked(),
    };
  }
}

export function round(n: number, d = 3): number { const f = 10 ** d; return Math.round(n * f) / f; }
