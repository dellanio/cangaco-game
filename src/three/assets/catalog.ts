import type { AnimationClip, Object3D } from 'three';

/** Registration fragments are delivered by workers; only INT consolidates them.
 * A missing hash/clip is unknown, never evidence of a converted asset. */
export interface AssetDescriptor {
  readonly url: string;
  readonly sha256: string | null;
  readonly scale: number;
  readonly pivot: readonly [number, number, number];
  readonly front: readonly [number, number, number];
  readonly clips: readonly string[];
  readonly placeholder: boolean;
}
export type AssetCatalog = Readonly<Record<string, AssetDescriptor>>;

/** MIG-006-R: only the released LOD0 is selected; released LOD1 is packaged for later opt-in.
 * Scale, grounding and +Z front are already baked into these files. */
export const RECOVERED_UNIT_FILES: Readonly<Record<string, string>> = {
  farmer: 'lots/mig-006-r/farmer-lod0.glb',
  baker: 'lots/mig-006-r/baker-lod0.glb',
  bowman: 'lots/mig-006-r/bowman-lod0.glb',
  laborer: 'lots/mig-006-r/laborer-lod0.glb',
  // Stand-ins: types with no model of their own reuse the closest rigged model (same Armature clip names)
  // instead of the grey box. Each entry is replaced when that type gets its own GLB.
  animal_breeder: 'lots/mig-006-r/farmer-lod0.glb',
  fisherman: 'lots/mig-006-r/farmer-lod0.glb',
  priest: 'lots/mig-006-r/farmer-lod0.glb',
  butcher: 'lots/mig-006-r/baker-lod0.glb',
  miner: 'lots/mig-006-r/laborer-lod0.glb',
  metallurgist: 'lots/m4/carpenter-lod0.glb',
  blacksmith: 'lots/m4/carpenter-lod0.glb',
  recruit: 'lots/m4/militia-lod0.glb',
  axe_fighter: 'lots/m4/militia-lod0.glb',
  sword_fighter: 'lots/m4/militia-lod0.glb',
  lance_carrier: 'lots/m4/militia-lod0.glb',
  pikeman: 'lots/m4/militia-lod0.glb',
  scout: 'lots/m4/militia-lod0.glb',
  knight: 'lots/m4/militia-lod0.glb',
  rebel: 'lots/m4/militia-lod0.glb',
  rogue: 'lots/m4/militia-lod0.glb',
  vagabond: 'lots/m4/militia-lod0.glb',
  barbarian: 'lots/m4/militia-lod0.glb',
  warrior: 'lots/m4/militia-lod0.glb',
  crossbowman: 'lots/mig-006-r/bowman-lod0.glb',
};
export const RECOVERED_UNIT_CLIPS: Readonly<Record<string, string>> = {
  idle: 'Armature|clip0|baselayer',
  walk: 'Armature|walking_man|baselayer',
  run: 'Armature|running|baselayer',
};

export interface AssetInstance {
  /** Skeleton is private; geometry/material/textures are shared with the cache. */
  readonly object: Object3D;
  readonly clips: readonly AnimationClip[];
}

export interface AssetProvider {
  /** Deduplicate both in-flight and completed loads by type. Failed loads reject. */
  load(type: string): Promise<void>;
  has(type: string): boolean;
  /** null means explicit fallback; never a silent substitute for a different type. */
  instantiate(type: string): AssetInstance | null;
  /** Called by the composition root AFTER all layers/instances are disposed. */
  dispose(): void;
}
