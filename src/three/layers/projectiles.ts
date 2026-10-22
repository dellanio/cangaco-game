import * as T from 'three';
import type { GameState, Projetil } from '../../sim/state';
import { gameData } from '../../sim/data';
import { posicaoDoProjetil } from '../../render/projeteis';
import type { LayerDependencies, RenderLayer } from './contracts';
import { COMBAT_STYLE, releaseFeedback } from './combat';

/** Semantic flight geometry, NOT converted projectile art. No collision or damage here. */
export function createProjectilesLayer({ scene }: LayerDependencies) {
  const root = new T.Group(); root.name = 'mig-projectiles-feedback'; root.userData.art = 'semantic-geometry'; scene.add(root);
  const flights: { projectile: Projetil; mesh: T.Mesh }[] = [];
  let state: GameState | null = null, launches = 0, stones = 0, disposed = false;
  function clearFlights() { for (const f of flights) releaseFeedback(f.mesh); flights.length = 0; }
  function reset() { clearFlights(); state = null; launches = stones = 0; }
  const layer: RenderLayer = {
    sync(previous, current) {
      if (disposed || state === current) return;
      const consecutive = previous !== null && previous === state && current.tick === previous.tick + 1;
      if (!consecutive) reset();
      state = current;
      if (consecutive) for (const event of current.events) {
        if (event.type === 'projectile-fired') launches++;
        if (event.type === 'stone-thrown') stones++; // paired notification, never a duplicate projectile
      }
      // Flights come ONLY from the authoritative list. No arrival timers or local HP edits.
      clearFlights();
      for (const projectile of current.projeteis ?? []) {
        const arrow = projectile.projetil === 'flecha' || projectile.projetil === 'virote';
        const mesh = new T.Mesh(arrow ? new T.CylinderGeometry(0.025, 0.025, 0.4, 6) : new T.SphereGeometry(0.1, 8, 6),
          new T.MeshBasicMaterial({ color: COMBAT_STYLE.hit }));
        mesh.raycast = () => {}; root.add(mesh); flights.push({ projectile, mesh });
      }
    },
    draw(context) {
      if (!state || disposed) return;
      for (const f of flights) {
        const p = f.projectile, tower = p.predio ? state.predios.porId[p.predio] : undefined;
        const size = tower ? gameData.predios.find(d => d.id === tower.tipo)?.tamanho : undefined;
        const origin = tower && size ? { gx: tower.gx + size[0]! / 2, gy: tower.gy + size[1]! / 2 } : undefined;
        const pos = posicaoDoProjetil(p, context.alpha, origin);
        f.mesh.position.set(pos.gx, COMBAT_STYLE.labelHeight / 2 + pos.altura, pos.gy);
        f.mesh.visible = context.vision.visible(Math.floor(pos.gx), Math.floor(pos.gy));
        const from = origin ?? { gx: p.origem.gx + 0.5, gy: p.origem.gy + 0.5 };
        const vector = new T.Vector3(p.alvoTile.gx + 0.5 - from.gx, 0, p.alvoTile.gy + 0.5 - from.gy).normalize();
        if (vector.lengthSq() > 0) f.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vector);
        f.mesh.userData = { type: p.projetil, ...pos };
      }
    },
    reset,
    dispose() { if (disposed) return; reset(); root.removeFromParent(); disposed = true; },
  };
  return Object.assign(layer, { root, snapshot: () => ({ launches, stones, flights: flights.map(f => ({ ...f.mesh.userData, visible: f.mesh.visible })), art: 'semantic-geometry' }) });
}
