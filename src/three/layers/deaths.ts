import * as T from 'three';
import type { GameState } from '../../sim/state';
import { unidadesInvisiveis } from '../../render/visibilidade';
import { corDoBando } from '../../render/cor-do-bando';
import { COMBAT_STYLE, combatPosition, feedbackRing, releaseFeedback } from './combat';
import type { LayerDependencies, RenderLayer } from './contracts';

/** Loss marker only: no corpse mesh/clip exists. NEVER register these objects in picking. */
export function createDeathsLayer({ scene }: LayerDependencies) {
  const root = new T.Group(); root.name = 'mig-loss-markers'; root.userData.missingClip = 'death'; scene.add(root);
  const losses: { id: string; tick: number; gx: number; gy: number; group: T.Group }[] = [];
  let state: GameState | null = null, consumed = 0, disposed = false;
  function reset() { for (const loss of losses) releaseFeedback(loss.group); losses.length = 0; state = null; consumed = 0; }
  const layer: RenderLayer = {
    sync(previous, current) {
      if (disposed || state === current) return;
      const consecutive = previous !== null && previous === state && current.tick === previous.tick + 1;
      if (!consecutive) reset();
      state = current;
      if (consecutive) {
        const hidden = unidadesInvisiveis(previous), seen = new Set<string>();
        for (const event of current.events) {
          if (event.type !== 'unit-killed' && event.type !== 'unit-starved') continue;
          consumed++;
          const u = previous.unidades.porId[event.unidade];
          if (!u || hidden.has(u.id) || seen.has(u.id)) continue; seen.add(u.id);
          const group = new T.Group(); group.position.copy(combatPosition(previous, null, u, 1));
          group.add(feedbackRing(corDoBando(u.lado)));
          // Flat cross is an explicit UI loss marker, not a fake death animation.
          for (const sign of [-1, 1]) {
            const line = new T.Mesh(new T.BoxGeometry(COMBAT_STYLE.radius, COMBAT_STYLE.stroke, COMBAT_STYLE.stroke), new T.MeshBasicMaterial({ color: corDoBando(u.lado) }));
            line.position.y = COMBAT_STYLE.floor; line.rotation.y = sign * Math.PI / 4; line.raycast = () => {}; group.add(line);
          }
          group.userData = { id: u.id, cause: event.type, missingClip: 'death', pickable: false }; root.add(group);
          losses.push({ id: u.id, tick: current.tick, gx: u.gx, gy: u.gy, group });
        }
      }
      for (let i = losses.length - 1; i >= 0; i--) if (current.tick - losses[i]!.tick >= COMBAT_STYLE.effectTicks) { releaseFeedback(losses[i]!.group); losses.splice(i, 1); }
    },
    draw(context) {
      if (!state || disposed) return;
      for (const loss of losses) {
        loss.group.visible = context.vision.visible(loss.gx, loss.gy);
        const opacity = Math.max(0, 1 - (state.tick - loss.tick + context.alpha) / COMBAT_STYLE.effectTicks);
        loss.group.traverse(object => { if (object instanceof T.Mesh && object.material instanceof T.MeshBasicMaterial) { object.material.transparent = true; object.material.opacity = opacity; } });
      }
    },
    reset,
    dispose() { if (disposed) return; reset(); root.removeFromParent(); disposed = true; },
  };
  return Object.assign(layer, { root, snapshot: () => ({ consumed, losses: losses.map(l => ({ id: l.id, tick: l.tick, gx: l.gx, gy: l.gy, visible: l.group.visible, pickable: false })), missingClip: 'death' }) });
}
