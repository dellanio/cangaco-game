import { expect, it } from 'vitest';
import * as T from 'three';
import { createVegetationLayer } from '../src/three/layers/vegetation';
import type { AssetProvider } from '../src/three/assets/catalog';
import type { FrameContext } from '../src/three/layers/contracts';
import { criarFase, dadosDaFase } from '../src/sim/fase';

// The vegetation layer rebuilds only when the resources or the discovered tiles change. A model that
// finishes loading after the first build must still replace its stand-in box: on a cold load (first
// visit, slow disk) the trees, rocks and fish stayed as boxes labelled "sem asset 3D" until something
// else on the map changed.
it('MIG Three vegetacao: o modelo que chega depois da primeira montagem troca o bloco provisorio', () => {
  const id = 'fase-01-pianco';
  const state = criarFase(id, dadosDaFase(id));
  const loaded = new Set<string>();
  const assets: AssetProvider = {
    load: async () => {},
    has: (type) => loaded.has(type),
    instantiate: (type) => loaded.has(type) ? { object: new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()), clips: [] } : null,
    dispose: () => {},
  };
  const vision = { side: 0, revision: 1, visible: () => true, discovered: () => true };
  const layer = createVegetationLayer({ scene: new T.Scene(), assets, assetTypes: new Proxy({}, { get: (_t, k) => typeof k === 'string' && k.startsWith('tree:') ? 'tree' : undefined }), vision });
  const camera = new T.OrthographicCamera(-64, 64, 64, -64, 0.1, 500);
  const context: FrameContext = { nowMs: 0, deltaMs: 16, alpha: 1, camera, viewport: { width: 800, height: 600 }, selection: [], vision };
  layer.sync(null, state);
  layer.draw(context);
  const before = layer.stats();
  expect(before.assets).toBe(0);
  expect(before.proxies).toBeGreaterThan(0);
  // the model arrives; the game state is the same object, the fog did not move
  loaded.add('tree');
  layer.sync(state, state);
  layer.draw(context);
  expect(layer.stats().assets).toBeGreaterThan(0);
  expect(layer.stats().proxies).toBeLessThan(before.proxies);
  layer.dispose();
});
