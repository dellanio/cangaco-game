import { Vector3 } from 'three';
import type { DirectionalLight, OrthographicCamera } from 'three';
import { pontoDoCanvas } from '../projecao';
import { DEFAULT_ELEVATION } from './yaw';

/** Preserve canonical shadows; expand only when the lower elevation needs it. */
export function fitOrbitShadow(light: DirectionalLight, camera: OrthographicCamera, width: number, height: number, elevation: number) {
  const shadow = light.shadow.camera;
  shadow.left = -20; shadow.right = 20; shadow.top = 20; shadow.bottom = -20;
  shadow.near = 0.5; shadow.far = 100;
  if (elevation < DEFAULT_ELEVATION) {
    light.updateMatrixWorld(); light.target.updateMatrixWorld();
    light.shadow.updateMatrices(light);
    for (const [x, y] of [[0, 0], [width, 0], [width, height], [0, height]]) {
      const p = pontoDoCanvas(camera, x!, y!, width, height);
      // Include ground and the standing geometry above it, with caster margin.
      for (const heightAbove of [0, 8]) {
        const q = new Vector3(p.gx, heightAbove, p.gy).applyMatrix4(shadow.matrixWorldInverse);
        shadow.left = Math.min(shadow.left, q.x - 2); shadow.right = Math.max(shadow.right, q.x + 2);
        shadow.bottom = Math.min(shadow.bottom, q.y - 2); shadow.top = Math.max(shadow.top, q.y + 2);
        shadow.near = Math.min(shadow.near, -q.z - 2); shadow.far = Math.max(shadow.far, -q.z + 2);
      }
    }
  }
  shadow.updateProjectionMatrix();
}
