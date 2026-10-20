// Simulação do duelo da clareira (TS puro, sem three.js/DOM). Slice: movimento reto e combate por contato do GDD-SPIKE, roteirizável.
// WP-001 substitui por pathfinding A*/grade completa; o contrato de entidades (kinds, data.*) é o que o render consome.
import type { Command, Entity, GameDefinition, System } from "../../sim/types";
import type { World } from "../../sim/world";
export { pianco3dRender } from "./render";

export const UNIT_KINDS = ["axe_fighter", "rebel"] as const;

export const instanceOf = (e: Entity): string => String(e.data.instance);
const unit = (w: World, instance: string): Entity | undefined => { for (const e of w.entities.values()) if (e.data.instance === instance) return e; return undefined; };
const cheb = (a: Entity, b: Entity) => Math.max(Math.abs(a.pos.x - b.pos.x), Math.abs(a.pos.z - b.pos.z));

const unitSystem: System = {
  name: "units",
  update(w: World, dt: number) {
    const speed = w.tune<number>("movement.baseFootTilesPerSecond") * w.tune<number>("clock.movementScale");
    const cadence = w.tune<number>("combat.cadenceGameSeconds");
    const lo = w.tune<number>("combat.hitChanceFloor"), hi = w.tune<number>("combat.hitChanceCeiling");
    const order = w.tune<string[]>("combat.processingOrder");
    for (const inst of order) {
      const u = unit(w, inst);
      if (!u) continue;
      u.data.actT = Number(u.data.actT) + dt;
      u.data.hitT = Number(u.data.hitT) + dt;
      const foe = unit(w, inst === "player-1" ? "enemy-1" : "player-1");
      // IA sentinela (D-017): o Retirante não persegue por visão; revida ao contato
      if (inst === "enemy-1" && foe && !u.data.tgt && cheb(u, foe) <= 1.05) u.data.tgt = "player-1";
      // revide a quem o atacou em contato (os dois lados, mesmos valores do ataque explícito)
      if (foe && !u.data.tgt && foe.data.tgt === inst && cheb(u, foe) <= 1.05) u.data.tgt = String(foe.data.instance);
      const tgt = u.data.tgt ? unit(w, String(u.data.tgt)) : undefined;
      if (u.data.tgt && !tgt) u.data.tgt = "";
      let gx = Number(u.data.gx), gz = Number(u.data.gz);
      let moving = Boolean(u.data.moving);
      if (tgt) { gx = tgt.pos.x; gz = tgt.pos.z; moving = true; }
      let inContact = false;
      if (tgt && cheb(u, tgt) <= 1.0) { inContact = true; moving = false; u.data.facing = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z); }
      if (moving) {
        const dx = gx - u.pos.x, dz = gz - u.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.03) { moving = false; } else { const s = Math.min(d, speed * dt); u.pos.x += (dx / d) * s; u.pos.z += (dz / d) * s; u.data.facing = Math.atan2(dx, dz); }
      }
      u.data.moving = moving;
      u.data.cd = Number(u.data.cd) - dt;
      if (inContact && tgt && Number(u.data.cd) <= 0) {
        u.data.cd = cadence;
        u.data.act = "attack"; u.data.actT = 0;
        w.emit({ type: "swing", id: u.id, kind: u.kind });
        const atk = w.tune<number>(`units.${inst === "player-1" ? "player" : "enemy"}.attack`) / 100;
        const def = w.tune<number>(`units.${inst === "player-1" ? "enemy" : "player"}.defence`);
        const p = Math.min(hi, Math.max(lo, atk / def));
        if (w.rng.next() < p) {
          tgt.hp = (tgt.hp ?? 1) - w.tune<number>("combat.damageOnHit");
          tgt.data.hitT = 0;
          w.emit({ type: "hit", id: tgt.id, kind: tgt.kind, pos: { ...tgt.pos } });
          if ((tgt.hp ?? 0) <= 0) {
            const winner = inst === "player-1";
            w.despawn(tgt.id, "death");
            if (winner) w.win("Retirante caiu"); else w.lose("Cabra caiu");
            return;
          }
        } else w.emit({ type: "miss", id: tgt.id, kind: tgt.kind });
      }
    }
  },
  onCommand(w: World, cmd: Command) {
    if (cmd.type === "select") { w.state.selected = String(cmd.unit ?? ""); w.emit({ type: "select", unit: cmd.unit }); return true; }
    const who = String(cmd.unit ?? "player-1");
    const u = unit(w, who);
    if (!u) return false;
    if (cmd.type === "move") {
      const t = cmd.tile as number[] | undefined;
      if (!t || t.length < 2 || t[0] < 0 || t[0] > 11 || t[1] < 0 || t[1] > 9) return false;
      u.data.gx = t[0]; u.data.gz = t[1]; u.data.moving = true; u.data.tgt = "";
      w.emit({ type: "order", unit: who, tile: t });
      return true;
    }
    if (cmd.type === "attack") {
      const tgt = unit(w, String(cmd.target ?? ""));
      if (!tgt || tgt === u) return false;
      u.data.tgt = String(cmd.target); u.data.moving = true;
      w.emit({ type: "order", unit: who, target: cmd.target });
      return true;
    }
    return false;
  },
};

export const pianco3dGame: GameDefinition = {
  id: "pianco-3d-spike",
  version: "0.1.0-slice",
  decisionIntervalS: 0.5,
  systems: [unitSystem],
  create(w: World) {
    // o slice abre já em jogo (sem painel "pronto"); `pause` congela para os prints
    w.status = "playing";
    w.state.selected = "";
    for (const side of ["player", "enemy"] as const) {
      const spec = w.tune<{ typeId: string; instanceId: string; baseHp: number; maxHp: number; spawn: number[]; displayName: string }>(`units.${side}`);
      const hp = spec.baseHp * w.tune<number>("combat.hpMultiplier");
      // pose de encontro do Hero Shot: três-quartos para a câmera, sem teleportar combatentes
      const facing = side === "player" ? Math.PI / 2 - 0.35 : -Math.PI / 2 + 0.35;
      const e = w.spawn(spec.typeId, { x: spec.spawn[0], y: 0, z: spec.spawn[1] }, { hp, maxHp: hp });
      Object.assign(e.data, { instance: spec.instanceId, name: spec.displayName, side: side === "player" ? 0 : 1, facing, act: "idle", actT: 9, hitT: 9, cd: 0, moving: false, gx: spec.spawn[0], gz: spec.spawn[1], tgt: "" });
    }
  },
  policies: {
    idle: () => null,
    greedy: (w) => (w.num("ordered") ? null : ((w.state.ordered = 1), { type: "attack", unit: "player-1", target: "enemy-1" })),
    "march-contact": (w) => (w.num("ordered") ? null : ((w.state.ordered = 1), { type: "move", unit: "player-1", tile: [7, 5] })),
  },
};
export { pianco3dGame as game };
