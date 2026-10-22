import { describe, expect, it, vi } from 'vitest';
import * as T from 'three';
import { createShadowPolicy } from './shadow-policy';
import { createInstanceCulling } from './instance-culling';
import { performanceModeFrom } from './index';
import { createAssetLoader } from '../assets/loader';

function fakeRenderer() {
  return { shadowMap: { autoUpdate: true, needsUpdate: false } } as unknown as T.WebGLRenderer;
}

describe('shadow policy (MIG-007-I)', () => {
  it('interval 1 / disabled refreshes every frame and keeps autoUpdate', () => {
    const r = fakeRenderer(), light = new T.DirectionalLight();
    const p = createShadowPolicy(r, light, { enabled: false });
    expect(r.shadowMap.autoUpdate).toBe(true);
    for (let i = 0; i < 5; i++) { p.begin(); expect(p.commit()).toBe(true); }
    expect(p.stats().updates).toBe(5);
  });
  it('throttles to every N frames, refreshing on light move, caster change and invalidate', () => {
    const r = fakeRenderer(), light = new T.DirectionalLight();
    const p = createShadowPolicy(r, light, { interval: 3 });
    expect(r.shadowMap.autoUpdate).toBe(false);
    const frame = (ids: string[]) => { p.begin(); for (const id of ids) p.requestCaster(id); return p.commit(); };
    expect([frame(['a']), frame(['a']), frame(['a']), frame(['a'])]).toEqual([true, false, false, true]);
    expect(r.shadowMap.needsUpdate).toBe(true);
    expect(frame(['a'])).toBe(false);
    expect(frame(['a', 'b'])).toBe(true); // caster set changed
    expect(frame(['a', 'b'])).toBe(false);
    light.position.x += 1;
    expect(frame(['a', 'b'])).toBe(true); // light (camera centre) moved
    p.invalidate();
    expect(frame(['a', 'b'])).toBe(true);
    p.dispose();
    expect(r.shadowMap.autoUpdate).toBe(true);
  });
  it('keeps the unit caster budget', () => {
    const p = createShadowPolicy(fakeRenderer(), new T.DirectionalLight(), { maxCasters: 32 });
    p.begin();
    const granted = Array.from({ length: 40 }, (_, i) => p.requestCaster(`u${i}`)).filter(Boolean).length;
    expect(granted).toBe(32);
  });
});

describe('instance culling (MIG-007-I)', () => {
  function setup() {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), 8);
    mesh.count = 0;
    const put = (xs: number[]) => { mesh.count = 0; for (const x of xs) { mesh.setMatrixAt(mesh.count++, new T.Matrix4().makeTranslation(x, 0, 0)); } mesh.instanceMatrix.needsUpdate = true; };
    const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0);
    return { mesh, put, camera, culling: createInstanceCulling(() => [mesh]) };
  }
  const xs = (m: T.InstancedMesh) => Array.from({ length: m.count }, (_, i) => { const mm = new T.Matrix4(); m.getMatrixAt(i, mm); return new T.Vector3().setFromMatrixPosition(mm).x; });

  it('draws only in-frustum instances, in source order, and restores', () => {
    const { mesh, put, camera, culling } = setup();
    put([-20, -2, 0, 3, 30]);
    culling.apply(camera, null);
    expect(xs(mesh)).toEqual([-2, 0, 3]);
    expect(culling.stats()).toMatchObject({ source: 5, drawn: 3 });
    camera.position.x = 25; camera.updateMatrixWorld();
    culling.apply(camera, null);
    expect(xs(mesh)).toEqual([30]); // keeps working from the snapshot, not the compacted buffer
    culling.restore();
    expect(xs(mesh)).toEqual([-20, -2, 0, 3, 30]);
  });
  it('adds light-frustum instances on shadow frames', () => {
    const { mesh, put, camera, culling } = setup();
    put([-20, 0, 30]);
    const lightCam = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 100); lightCam.position.set(30, 0, 10); lightCam.lookAt(30, 0, 0); lightCam.updateMatrixWorld();
    const f = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lightCam.projectionMatrix, lightCam.matrixWorldInverse));
    culling.apply(camera, f);
    expect(xs(mesh)).toEqual([0, 30]);
  });
  it('re-snapshots when the owning layer rewrites or clears the batch', () => {
    const { mesh, put, camera, culling } = setup();
    put([0, 40]);
    culling.apply(camera, null);
    expect(xs(mesh)).toEqual([0]);
    put([1, 2, 50]); // layer rebuild (version bump)
    culling.apply(camera, null);
    expect(xs(mesh)).toEqual([1, 2]);
    mesh.count = 0; // layer reset (no version bump)
    culling.apply(camera, null);
    expect(mesh.count).toBe(0);
  });
  it('is a no-op when disabled', () => {
    const { mesh, put, camera } = setup();
    put([-20, 0]);
    createInstanceCulling(() => [mesh], false).apply(camera, null);
    expect(mesh.count).toBe(2);
  });
});

describe('performance mode (A/B per URL)', () => {
  it('parses perf/shadowEvery', () => {
    expect(performanceModeFrom('')).toEqual({ shadow: true, cull: true, shadowInterval: 2 });
    expect(performanceModeFrom('?perf=off')).toEqual({ shadow: false, cull: false, shadowInterval: 1 });
    expect(performanceModeFrom('?escaramuca&perf=shadow&shadowEvery=3')).toEqual({ shadow: true, cull: false, shadowInterval: 3 });
    expect(performanceModeFrom('?perf=cull')).toEqual({ shadow: false, cull: true, shadowInterval: 1 });
    expect(performanceModeFrom('?shadowEvery=99').shadowInterval).toBe(2);
  });
});

describe('asset loader (MIG-007-I)', () => {
  function skinnedScene() {
    const bone = new T.Bone(), root = new T.Group();
    const mat = new T.MeshStandardMaterial({ map: new T.Texture() });
    const mesh = new T.SkinnedMesh(new T.BoxGeometry(), mat);
    root.add(bone, mesh); mesh.bind(new T.Skeleton([bone]));
    return root;
  }
  it('dedupes loads, shares geometry/material, owns skeletons and releases them', async () => {
    const loadGltf = vi.fn(async () => ({ scene: skinnedScene(), animations: [] }));
    const loaded: string[] = [];
    const a = createAssetLoader({ files: { serf: 's.glb' }, baseUrl: './', loadGltf, onLoaded: t => loaded.push(t) });
    await Promise.all([a.load('serf'), a.load('serf')]);
    expect(loadGltf).toHaveBeenCalledTimes(1);
    expect(loadGltf).toHaveBeenCalledWith('./meshy/s.glb');
    expect(loaded).toEqual(['serf']);
    const i1 = a.instantiate('serf')!, i2 = a.instantiate('serf')!;
    const m1 = i1.object.children.find(o => o instanceof T.SkinnedMesh) as T.SkinnedMesh;
    const m2 = i2.object.children.find(o => o instanceof T.SkinnedMesh) as T.SkinnedMesh;
    expect(m1.geometry).toBe(m2.geometry);
    expect(m1.material).toBe(m2.material);
    expect(m1.skeleton).not.toBe(m2.skeleton);
    const parent = new T.Group(); parent.add(i1.object);
    const disposeSkeleton = vi.spyOn(m1.skeleton, 'dispose');
    const mixer = new T.AnimationMixer(i1.object);
    const stop = vi.spyOn(mixer, 'stopAllAction');
    a.release(i1.object, mixer);
    expect(disposeSkeleton).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(i1.object.parent).toBeNull();
    expect(a.stats()).toMatchObject({ types: 1, liveInstances: 1, sharedGeometries: 1, sharedMaterials: 1, sharedTextures: 1, releasedSkeletons: 1 });
    const geometryDispose = vi.spyOn(m2.geometry, 'dispose');
    a.dispose(); a.dispose();
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(a.has('serf')).toBe(false);
    expect(a.instantiate('serf')).toBeNull();
  });
  it('rejects unknown types and allows retry after a failed load', async () => {
    let fail = true;
    const a = createAssetLoader({ files: { t: 't.glb' }, baseUrl: '/', loadGltf: async () => { if (fail) throw new Error('net'); return { scene: new T.Group(), animations: [] }; } });
    await expect(a.load('x')).rejects.toThrow('Unknown visual asset: x');
    await expect(a.load('t')).rejects.toThrow('net');
    fail = false;
    await a.load('t');
    expect(a.has('t')).toBe(true);
  });
});
