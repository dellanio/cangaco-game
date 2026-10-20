import * as THREE from "three";
import type { World } from "../../sim/world";
import type { SimEvent } from "../../sim/types";
import { contactShadow } from "../../render/contact";
import { roleHex } from "../../render/materials";
import tuning from "../../../tuning/game.json";
import { forge, type AnimName, type Character } from "./forge";
import { axeFighter, rebel } from "./characters";

interface View {
  id: number; kind: string; instance: string; ch: Character; group: THREE.Group; ring: THREE.Mesh; sel: THREE.Mesh;
  dead: boolean; deadT: number; facing: number; selT: number;
}

const SPECS = { axe_fighter: axeFighter, rebel } as const;
const P = tuning.presentation;

/** Sincroniza entidades da sim com personagens forjados. Cadáveres ficam (sem colisão) e `anim(id)` reporta "morrer" (D-017). */
export class PiancoViews {
  readonly views = new Map<number, View>();
  readonly reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private time = 0;
  constructor(private scene: THREE.Scene) {}

  private make(id: number, kind: keyof typeof SPECS, side: number, instance: string, facing: number): View {
    const ch = forge(SPECS[kind]);
    const group = new THREE.Group();
    group.add(ch.object);
    const col = roleHex(side === 0 ? "player" : "enemy");
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.53, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.renderOrder = -1;
    const sel = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.68, 32), new THREE.MeshBasicMaterial({ color: roleHex("paper"), transparent: true, opacity: 0.95, depthWrite: false }));
    sel.rotation.x = -Math.PI / 2; sel.position.y = 0.022; sel.visible = false; sel.renderOrder = -1;
    group.add(ring, sel);
    contactShadow(group, 0.3);
    group.userData.entityId = id; group.userData.kind = kind; group.userData.instance = instance;
    group.userData.topY = ch.topY;
    group.rotation.y = facing;
    this.scene.add(group);
    return { id, kind, instance, ch, group, ring, sel, dead: false, deadT: 0, facing, selT: 1 };
  }

  sync(world: World, dt: number): void {
    this.time += dt;
    const selected = String(world.state.selected ?? "");
    for (const e of world.entities.values()) {
      let v = this.views.get(e.id);
      if (!v) { v = this.make(e.id, e.kind as keyof typeof SPECS, Number(e.data.side), String(e.data.instance), Number(e.data.facing)); this.views.set(e.id, v); }
      v.group.position.set(e.pos.x, 0, e.pos.z);
      const target = Number(e.data.facing);
      let d = target - v.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      v.facing += d * Math.min(1, dt * 14);
      v.group.rotation.y = v.facing;
      const isSel = v.instance === selected;
      if (isSel && !v.sel.visible) v.selT = 0;
      v.sel.visible = isSel;
      v.selT = Math.min(1, v.selT + dt / (P.selectionEaseMs / 1000));
      v.sel.scale.setScalar(P.selectionStartScale + (1 - P.selectionStartScale) * v.selT);
      const actT = Number(e.data.actT), hitT = Number(e.data.hitT);
      let anim: AnimName = Boolean(e.data.moving) && String(e.data.act) !== "attack" ? "walk" : "idle";
      let t = this.time;
      if (String(e.data.act) === "attack" && actT < tuning.combat.cadenceGameSeconds) { anim = "attack"; t = actT / tuning.combat.cadenceGameSeconds; }
      else if (hitT < P.hitReactionMs / 1000 && !this.reduced) { anim = "hit"; t = hitT; }
      v.ch.pose(anim, t, { speed: 1.4 });
    }
    // removidos da sim: tombam e permanecem como cadáver
    for (const v of this.views.values()) {
      if (world.entities.has(v.id)) continue;
      v.dead = true;
      v.deadT += dt;
      v.ring.visible = false; v.sel.visible = false;
      v.ch.pose("die", this.reduced ? 9 : v.deadT);
    }
  }

  /** Animação corrente de um combatente (window.__game.anim): inclui "morrer" depois da remoção lógica. */
  anim(id: number, world: World): string {
    const v = this.views.get(id);
    if (!v) return "";
    if (v.dead) return "morrer";
    const e = world.entities.get(id);
    if (!e) return "morrer";
    if (String(e.data.act) === "attack" && Number(e.data.actT) < tuning.combat.cadenceGameSeconds) return "atacar";
    if (Number(e.data.hitT) < P.hitReactionMs / 1000) return "levar-golpe";
    return Boolean(e.data.moving) ? "andar" : "parado";
  }

  onEvents(events: SimEvent[]): void { void events; }

  pickables(): THREE.Object3D[] { return [...this.views.values()].filter((v) => !v.dead).map((v) => v.group); }

  /** Uma vista só para o Visual QA / HUD: posição de tela do topo do chapéu. */
  headWorld(v: View): THREE.Vector3 { return new THREE.Vector3(v.group.position.x, v.ch.topY, v.group.position.z); }
}
