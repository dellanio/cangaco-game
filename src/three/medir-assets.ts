/** Harness isolado: um GLB por contexto, nunca carrega a partida ou a sim. */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { normalizarModelo } from './modelo';
import { cameraDoGrid } from './projecao';
declare global { interface Window { __migAsset?: { file: string; calls: number; triangles: number; materials: number }; __migAssetError?: string } }
async function measure(): Promise<void> {
  const file = new URLSearchParams(location.search).get('file');
  if (!file || !/^[a-z0-9-]+\.glb$/.test(file)) throw new Error('GLB inválido');
  const renderer = new T.WebGLRenderer({ antialias: false });renderer.setSize(256, 256);document.body.append(renderer.domElement);
  const scene = new T.Scene(), gltf = await new GLTFLoader().loadAsync(`/meshy/${file}`);
  const obj = normalizarModelo(gltf.scene, 2.6, false), materials = new Set<T.Material>();
  obj.traverse(o => { if (o instanceof T.Light) o.removeFromParent();if (o instanceof T.Mesh) { o.frustumCulled = false;for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m); } });
  scene.add(obj);const light = new T.DirectionalLight(0xffffff, 3);light.position.set(0, 30, 16);scene.add(light);
  renderer.render(scene, cameraDoGrid(256, 256, { gx: 0, gy: 0 }, 1));
  window.__migAsset = { file, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, materials: materials.size };
  obj.traverse(o => { if (o instanceof T.Mesh) o.geometry.dispose(); });
  for (const m of materials) { for (const value of Object.values(m)) if (value instanceof T.Texture) value.dispose();m.dispose(); }
  renderer.dispose();renderer.forceContextLoss();
}
void measure().catch(e => { window.__migAssetError = String(e); });
