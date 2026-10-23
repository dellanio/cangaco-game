import { Group, InstancedMesh, Mesh } from 'three';
import type { AnimationClip, Object3D } from 'three';

/** Keep the author's fixed scale/grounding and animation targets below a game pivot. */
export function prepareM4Unit(object: Object3D): Group {
  const pivot = new Group();
  pivot.add(object);
  pivot.updateMatrixWorld(true);
  return pivot;
}

export function m4Clip(type: string, clips: readonly AnimationClip[], role: 'idle' | 'walk' | 'run'): AnimationClip | undefined {
  const name = M4_CLIPS[type]?.[role];
  return name ? clips.find(clip => clip.name === name) : undefined;
}

/** Geometry is baked once per primitive; instance matrices only carry world placement. */
export function instanceM4Rock(object: Object3D, capacity: number): InstancedMesh[] {
  object.updateMatrixWorld(true);
  const parts: InstancedMesh[] = [];
  object.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const geometry = child.geometry.clone().applyMatrix4(child.matrixWorld);
    geometry.computeBoundingBox();
    const part = new InstancedMesh(geometry, child.material, capacity);
    part.receiveShadow = true;
    parts.push(part);
  });
  return parts;
}

/** Rebuild instance bounds after camera culling, depletion or state replacement. */
export function syncM4Rock(parts: readonly InstancedMesh[], count: number): void {
  for (const part of parts) {
    part.count = count;
    part.instanceMatrix.needsUpdate = true;
    part.computeBoundingSphere();
  }
}

/** Allowlist M4 (D-064/D-065). Generated from SHA-verified parent manifests. */

export const M4_FILES: Readonly<Record<string, string>> = {
  "sawmill": "lots/m4/sawmill.glb",
  "farm": "lots/m4/farm.glb",
  "mill": "lots/m4/mill.glb",
  "bakery": "lots/m4/bakery.glb",
  "inn": "lots/m4/inn.glb",
  "storehouse": "lots/m4/storehouse.glb",
  "schoolhouse": "lots/m4/schoolhouse.glb",
  "woodcutters": "lots/m4/cabana-lenhador.glb",
  "fishermans": "lots/m4/fishermans.glb",
  "barracks": "lots/m4/barracks.glb",
  "rock": "lots/m4/rock.glb",
  "carpenter": "lots/m4/carpenter-lod0.glb",
  "militia": "lots/m4/militia-lod0.glb"
};

export const M4_NORMALIZED_UNITS: ReadonlySet<string> = new Set(["carpenter", "militia"]);

export const M4_CLIPS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "carpenter": {
    "idle": "Armature|clip0|baselayer",
    "walk": "Armature|walking_man|baselayer",
    "run": "Armature|running|baselayer"
  },
  "militia": {
    "idle": "Armature|clip0|baselayer",
    "walk": "Armature|walking_man|baselayer",
    "run": "Armature|running|baselayer"
  }
};
