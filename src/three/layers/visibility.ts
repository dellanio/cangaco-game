import type { Object3D } from 'three';
import type { GameState } from '../../sim/state';
import { gameData } from '../../sim/data';
import { ehDescoberto, ehVisivel, visaoDe } from '../../sim/nevoa';
import { inimigosForaDaVista, prediosInimigosForaDaVista, temNevoa } from '../../render/nevoa';
import type { FrameContext, RenderLayer } from './contracts';

export type VisibilityTarget =
  | { readonly kind: 'unit'; readonly id: string }
  | { readonly kind: 'building'; readonly id: string }
  | { readonly kind: 'tile'; readonly gx: number; readonly gy: number };

export interface VisibilityMask extends RenderLayer {
  readonly side: number;
  readonly width: number;
  readonly height: number;
  /** Changes on EVERY notification, including same-tick replacements/reset. */
  readonly revision: number;
  readonly ready: boolean;
  visible(gx: number, gy: number): boolean;
  discovered(gx: number, gy: number): boolean;
  allows(target: VisibilityTarget): boolean;
  filterUnits(ids: readonly string[]): string[];
  pickBuilding(id: string | null): string | null;
  /** Call after positioning/label layout. Unsubscribe before destroying the target. */
  bind(target: () => VisibilityTarget, object: Object3D, label?: HTMLElement): () => void;
  apply(): void;
}

/** Solo presentation only. Share THIS instance with all layers and input callbacks.
 * No implicit side, no multiplayer claim. Never derives authority from Object3D. */
export function createVisibilityMask(side: number): VisibilityMask {
  if (!Number.isInteger(side) || side < 0) throw new Error('Visibility requires an explicit local side');
  const { largura: width, altura: height } = gameData.mapa;
  const visible = new Uint8Array(width * height), discovered = new Uint8Array(width * height);
  let revision = 0, ready = false;
  let units = new Set<string>(), buildings = new Set<string>();
  const bindings = new Set<{ target: () => VisibilityTarget; object: Object3D; label: HTMLElement | undefined }>();
  function index(gx: number, gy: number): number {
    if (!Number.isFinite(gx) || !Number.isFinite(gy)) return -1;
    const x = Math.floor(gx), y = Math.floor(gy);
    return x >= 0 && y >= 0 && x < width && y < height ? y * width + x : -1;
  }
  function allows(target: VisibilityTarget): boolean {
    if (!ready) return false;
    if (target.kind === 'unit') return units.has(target.id);
    if (target.kind === 'building') return buildings.has(target.id);
    return discovered[index(target.gx, target.gy)] === 1;
  }
  function apply(): void {
    for (const binding of bindings) {
      const allowed = allows(binding.target());
      binding.object.visible = allowed;
      if (binding.label) binding.label.style.visibility = allowed ? '' : 'hidden';
    }
  }
  function reset(): void {
    ready = false; revision++; visible.fill(0); discovered.fill(0);
    units.clear(); buildings.clear(); apply();
  }
  return {
    side, width, height,
    get revision() { return revision; }, get ready() { return ready; },
    visible: (gx, gy) => visible[index(gx, gy)] === 1,
    discovered: (gx, gy) => discovered[index(gx, gy)] === 1,
    allows,
    filterUnits: ids => ids.filter(id => units.has(id)),
    pickBuilding: id => id !== null && buildings.has(id) ? id : null,
    bind(target, object, label) {
      const binding = { target, object, label }; bindings.add(binding);
      object.visible = allows(target()); if (label) label.style.visibility = object.visible ? '' : 'hidden';
      return () => { bindings.delete(binding); };
    },
    apply,
    sync(_previous: GameState | null, current: GameState) {
      const fog = temNevoa(current, side);
      const vision = fog ? visaoDe(current, undefined, side) : null;
      // Snapshot selector results NOW: sim's vision cache can be reused by the next step.
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = y * width + x;
        visible[i] = !vision || ehVisivel(vision, x, y) ? 1 : 0;
        discovered[i] = !fog || ehDescoberto(current, side, x, y) ? 1 : 0;
      }
      const hiddenUnits = inimigosForaDaVista(current, side);
      const hiddenBuildings = prediosInimigosForaDaVista(current, side);
      units = new Set(current.unidades.ordem.filter(id => current.unidades.porId[id] && !hiddenUnits.has(id)));
      buildings = new Set(current.predios.ordem.filter(id => current.predios.porId[id] && !hiddenBuildings.has(id)));
      ready = true; revision++; apply();
    },
    draw(_context: FrameContext) { apply(); },
    reset,
    dispose() { reset(); bindings.clear(); },
  };
}
