import type { OrthographicCamera, Scene } from 'three';
import type { GameState } from '../../sim/state';
import type { AssetProvider } from '../assets/catalog';

/** Frame-only presentation data. Never mutate the camera, state or selection. */
export interface FrameContext {
  readonly nowMs: number;
  readonly deltaMs: number;
  readonly alpha: number;
  readonly camera: Readonly<OrthographicCamera>;
  /** CSS pixels, not framebuffer/device pixels. */
  readonly viewport: { readonly width: number; readonly height: number };
  readonly selection: readonly string[];
  readonly vision: {
    readonly side: number;
    visible(gx: number, gy: number): boolean;
    discovered(gx: number, gy: number): boolean;
  };
}

/** sync consumes EVERY Sessao notification, never only the last rAF snapshot.
 * previous=null starts a new presentation generation, even at the same tick.
 * State is borrowed read-only; no step(), commands, or authoritative rules here.
 * dispose removes layer-owned objects, never shared AssetProvider resources. */
export interface RenderLayer {
  sync(previous: GameState | null, current: GameState): void;
  draw(context: FrameContext): void;
  reset(): void;
  dispose(): void;
}

export interface LayerDependencies {
  readonly scene: Scene;
  readonly assets: AssetProvider;
}
export type LayerFactory = (dependencies: LayerDependencies) => readonly RenderLayer[];
