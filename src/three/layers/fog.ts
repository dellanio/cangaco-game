import * as T from 'three';
import terrain from '../../../data/terrain.json';
import type { RenderLayer } from './contracts';
import type { VisibilityMask } from './visibility';

/** World-grid overlay using the SAME mask as entity labels/cargo/roads/picking.
 * Does not sync the mask: register mask first, fog second; share one generation.
 * Renderer must remove its old ground fog multiplication to avoid double dimming. */
export function createFogLayer(scene: T.Scene, mask: VisibilityMask): RenderLayer {
  const pixels = new Uint8Array(mask.width * mask.height * 4);
  const texture = new T.DataTexture(pixels, mask.width, mask.height, T.RGBAFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = T.SRGBColorSpace;
  // One quad per tile so the relief shader can lift the overlay onto the hills.
  const geometry = new T.PlaneGeometry(mask.width, mask.height, mask.width, mask.height).rotateX(-Math.PI / 2);
  // Plane V runs opposite world Z; flip it once, matching row-major gy*width+gx.
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const material = new T.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'solo-fog-overlay';
  mesh.position.set(mask.width / 2, 0, mask.height / 2);
  mesh.renderOrder = 800_000;
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const color = new T.Color(terrain.nevoa.cor);
  const rgb = [Math.round(color.r * 255), Math.round(color.g * 255), Math.round(color.b * 255)];
  let revision = -1, disposed = false;
  function refresh(): void {
    if (disposed) return;
    mesh.visible = mask.ready;
    if (revision === mask.revision) return;
    revision = mask.revision;
    for (let y = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++) {
      const i = (y * mask.width + x) * 4;
      pixels[i] = rgb[0]!; pixels[i + 1] = rgb[1]!; pixels[i + 2] = rgb[2]!;
      pixels[i + 3] = mask.visible(x, y) ? 0 : Math.round(255 * (mask.discovered(x, y) ? terrain.nevoa.alfaForaDaVista : terrain.nevoa.alfaNaoDescoberto));
    }
    texture.needsUpdate = true;
  }
  return {
    sync() { refresh(); },
    draw() { refresh(); },
    reset() { revision = -1; mesh.visible = false; },
    dispose() {
      if (disposed) return;
      disposed = true; mesh.removeFromParent(); geometry.dispose(); material.dispose(); texture.dispose();
    },
  };
}
