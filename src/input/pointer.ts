import * as THREE from "three";

/**
 * Input unificado (mouse + toque) via Pointer Events. Distingue toque/clique curto (seleção) de arrasto (câmera).
 * Seleção usa raycast nos objetos "pickable"; o resultado vira Command no main.ts.
 */
export class PointerInput {
  private down: { x: number; y: number; t: number; id: number } | null = null;
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  hovered: number | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private camera: THREE.Camera,
    private pickables: () => THREE.Object3D[],
    private onTap: (entityId: number | null, point: THREE.Vector3 | null, ev: { button: number; touch: boolean }) => void,
  ) {
    canvas.addEventListener("pointerdown", (e) => { this.down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
    canvas.addEventListener("pointerup", (e) => {
      const d = this.down;
      this.down = null;
      if (!d || d.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (moved > 10 || performance.now() - d.t > 350) return; // foi arrasto de câmera
      const hit = this.pick(e.clientX, e.clientY);
      this.onTap(hit.entityId, hit.point, { button: e.button, touch: e.pointerType !== "mouse" });
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      this.hovered = this.pick(e.clientX, e.clientY).entityId;
      canvas.style.cursor = this.hovered === null ? "grab" : "pointer";
    });
  }

  pick(clientX: number, clientY: number): { entityId: number | null; point: THREE.Vector3 | null } {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const hits = this.ray.intersectObjects(this.pickables(), true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && o.userData.entityId === undefined) o = o.parent;
      if (o) return { entityId: o.userData.entityId as number, point: h.point.clone() };
    }
    const p = new THREE.Vector3();
    return { entityId: null, point: this.ray.ray.intersectPlane(this.ground, p) ? p : null };
  }
}
