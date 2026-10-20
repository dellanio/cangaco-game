import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import light from "../../golden-scene/lighting.json";

let tex: THREE.Texture | null = null;
function blobTexture(): THREE.Texture {
  if (tex) return tex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grd.addColorStop(0, "rgba(0,0,0,1)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  return tex;
}

/** Sombra de contato curta (opacidade da Golden Scene) sob o pé/base de um objeto apoiado. radius em tiles. */
export function contactShadow(obj: THREE.Object3D, radius: number, opacity = light.contactShadow.opacity): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.012, 0);
  m.renderOrder = -1;
  m.userData.contactShadow = true;
  obj.add(m);
  return m;
}

/** Junta as sombras de contato de props estáticos (filhas marcadas) numa malha só: 1 draw call. */
export function mergeStaticContactShadows(root: THREE.Object3D): void {
  const found: THREE.Mesh[] = [];
  root.traverse((o) => { if (o.userData.contactShadow && (o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh); });
  if (!found.length) return;
  root.updateMatrixWorld(true);
  const geos = found.map((m) => { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); return g; });
  const merged = mergeGeometries(geos, false);
  if (!merged) return;
  for (const m of found) m.removeFromParent();
  const out = new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, opacity: light.contactShadow.opacity, depthWrite: false }));
  out.renderOrder = -1;
  out.name = "sombras-de-contato";
  root.add(out);
}
