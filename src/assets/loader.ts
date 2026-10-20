import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** Carregador de GLB (com meshopt) com cache e tempo de carga registrado. Assets passam antes por gltf-transform. */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group>>();
export const loadTimes: Record<string, number> = {};

export function loadModel(url: string): Promise<THREE.Group> {
  let p = cache.get(url);
  if (!p) {
    const t0 = performance.now();
    p = loader.loadAsync(url).then((g) => {
      loadTimes[url] = Math.round(performance.now() - t0);
      g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      return g.scene;
    });
    cache.set(url, p);
  }
  return p.then((g) => g.clone(true));
}
