import * as THREE from "three";
import type { World } from "../sim/world";
import type { SimEvent } from "../sim/types";
import type { GameRender } from "./types";

/** Sincroniza entidades da simulação com objetos 3D. O renderer nunca decide regra de jogo. */
export class ViewSync {
  readonly views = new Map<number, THREE.Object3D>();
  private flashes = new Map<number, number>();
  constructor(private scene: THREE.Scene, private render: GameRender) {}

  sync(world: World, dt: number): void {
    for (const e of world.entities.values()) {
      let v = this.views.get(e.id);
      if (!v) {
        const created = this.render.createView(e.kind);
        if (!created) continue;
        v = created;
        v.userData.entityId = e.id;
        v.userData.kind = e.kind;
        v.userData.born = world.time;
        v.position.set(e.pos.x, e.pos.y, e.pos.z);
        v.scale.setScalar(0.01);
        this.scene.add(v);
        this.views.set(e.id, v);
      }
      // interpolação suave + animação de entrada (pop) + bob
      v.position.lerp(new THREE.Vector3(e.pos.x, e.pos.y, e.pos.z), Math.min(1, dt * 18));
      const age = world.time - (v.userData.born as number);
      const s = age < 0.25 ? easeOutBack(age / 0.25) : 1;
      const f = this.flashes.get(e.id) ?? 0;
      v.scale.setScalar(s * (1 + f * 0.25));
      if (v.userData.bob) { v.rotation.y += dt * 1.5; v.position.y = e.pos.y + Math.sin(world.time * 4 + e.id) * 0.08; }
      if (f > 0) this.flashes.set(e.id, Math.max(0, f - dt * 6));
    }
    for (const [id, v] of this.views) if (!world.entities.has(id)) { this.scene.remove(v); this.views.delete(id); }
  }

  onEvents(events: SimEvent[]): void {
    for (const ev of events) if (ev.type === "hit" && ev.id !== undefined) this.flashes.set(ev.id, 1);
  }

  pickables(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    for (const v of this.views.values()) if (this.render.pickable(String(v.userData.kind))) out.push(v);
    return out;
  }
}

export function easeOutBack(x: number): number {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
