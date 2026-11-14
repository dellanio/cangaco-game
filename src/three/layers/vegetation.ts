import * as T from 'three';
import tema from '../../../data/theme-sertao.json';
import type { GameState, RecursoNoTile } from '../../sim/state';
import { gameData } from '../../sim/data';
import { especieNoTile, especiesDoTipo } from '../../sim/caatinga';
import { faseNoTick, ticksParaAmadurecer } from '../../sim/clima';
import { recursoBloqueiaPasso } from '../../sim/recursos';
import { tileDeChave } from '../../sim/estradas';
import { recursosDeRender, corDoRecurso } from '../../render/mapa';
import { degrauDaCaatinga, vegetacaoSeca } from '../../render/caatinga';
import { escalaDoPlaceholder, estadoDeCrescimento, estagioDaCultura, ALFA_DO_ESTAGIO } from '../../render/crescimento';
import type { EstadoDeCrescimento, EstagioDaCultura } from '../../render/crescimento';
import type { AssetProvider } from '../assets/catalog';
import type { FrameContext, RenderLayer } from './contracts';

/** Presentation state of a resource tile, derived ONLY from the original sim/render selectors. */
export type ResourceStage =
  | 'adulta' | EstadoDeCrescimento // vegetation with species
  | 'maduro' | EstagioDaCultura // crops (`maduro` = born from the map, no clock)
  | 'toco' | 'pousio' | 'esgotado' | 'presente';

export interface ResourceDescriptor {
  readonly key: string;
  readonly gx: number;
  readonly gy: number;
  readonly type: string;
  /** `especieNoTile`; null for types without species. */
  readonly species: string | null;
  readonly stage: ResourceStage;
  /** `vegetacaoSeca(degrauDaCaatinga(faseNoTick(tick)))`, standing vegetation only. */
  readonly dry: boolean;
  readonly quantity: number;
  readonly yieldPerTile: number;
  readonly blocksStep: boolean;
  /** `tipo:especie:estagio[:seca]` — the exact key an AssetProvider entry must match. */
  readonly artKey: string;
}

/** Shared mask from MIG-004-B (`VisibilityMask`), structurally. Absent → FrameContext.vision. */
export interface DiscoveryMask {
  discovered(gx: number, gy: number): boolean;
  readonly revision?: number;
}

export interface VegetationOptions {
  readonly scene: T.Scene;
  readonly assets?: AssetProvider;
  /** artKey → provider type. Only exact matches render an asset; everything else is a labelled proxy. */
  readonly assetTypes?: Readonly<Record<string, string>>;
  readonly vision?: DiscoveryMask;
  /** DOM root for `sem asset 3D` labels (pointer-events none, positioned by the composer).
   * One label per on-screen artKey, nearest the view centre, up to maxLabels (default 16). */
  readonly labelRoot?: HTMLElement;
  readonly maxLabels?: number;
  /** Crops stay CLASSIFIED (descriptor/describe) but are drawn by roads-fields (MIG-003-A, composed in
   * d47efea) unless this is true — avoids two representations of the same field tile. */
  readonly drawCrops?: boolean;
}

export interface VegetationLayer extends RenderLayer {
  readonly group: T.Group;
  descriptors(): readonly ResourceDescriptor[];
  describe(gx: number, gy: number): ResourceDescriptor | null;
  /** Instances filled at the last rebuild (after the discovery filter; crops excluded unless drawCrops). */
  stats(): { readonly total: number; readonly drawn: number; readonly hiddenByDiscovery: number;
    readonly byArtKey: Readonly<Record<string, number>>; readonly proxies: number; readonly assets: number; readonly labels: number };
}

const CROPS = new Set(recursosDeRender.culturas);
const paleta = tema.paleta;

/** Classification: pure function of state + data. No RNG, no clock beyond `state.tick`. */
export function classifyResource(state: GameState, key: string, recurso: RecursoNoTile, dryStep: number): ResourceDescriptor {
  const { gx, gy } = tileDeChave(key);
  const type = recurso.tipo;
  const def = gameData.recursos.tipos[type];
  const hasSpecies = especiesDoTipo(type) !== null;
  const species = especieNoTile(gx, gy, recurso);
  const crescer = recursosDeRender.ticksDeCrescer[type] ?? 0;
  let stage: ResourceStage;
  if (recurso.quantidade <= 0) stage = CROPS.has(type) ? 'pousio' : hasSpecies ? 'toco' : 'esgotado';
  else if (CROPS.has(type)) {
    // Same call as WorldScene.pintarEstagio (I-CLIMA-CRESCIMENTO: season of sowing).
    stage = estagioDaCultura(recurso, state.tick, recurso.semeadoEm === undefined ? crescer
      : ticksParaAmadurecer(type, crescer, recurso.semeadoEm, undefined, recurso.irrigado === true)) ?? 'maduro';
  } else if (hasSpecies) stage = estadoDeCrescimento(recurso, state.tick, crescer) ?? 'adulta';
  else stage = 'presente';
  const dry = hasSpecies && recurso.quantidade > 0 && vegetacaoSeca(gx, gy, dryStep);
  return {
    key, gx, gy, type, species, stage, dry,
    quantity: recurso.quantidade, yieldPerTile: def?.rendimentoPorTile ?? 0,
    blocksStep: recursoBloqueiaPasso(recurso),
    artKey: `${type}:${species ?? '-'}:${stage}${dry ? ':seca' : ''}`,
  };
}

type Shape = 'copa' | 'coluna' | 'roseta' | 'toco' | 'cultura' | 'pousio' | 'mineral' | 'cardume';
/** Proxy silhouettes by CLASS (not art): columnar cacti, rosette bromeliad, canopy trees. */
const SPECIES_SHAPE: Readonly<Record<string, Shape>> = { mandacaru: 'coluna', facheiro: 'coluna', 'xique-xique': 'coluna', macambira: 'roseta' };
function shapeOf(d: ResourceDescriptor): Shape {
  if (d.stage === 'toco') return 'toco';
  if (d.stage === 'pousio') return 'pousio';
  if (CROPS.has(d.type)) return 'cultura';
  if (d.species !== null) return SPECIES_SHAPE[d.species] ?? 'copa';
  return d.type === 'fish' ? 'cardume' : 'mineral';
}
function geometryOf(shape: Shape): T.BufferGeometry {
  switch (shape) {
    case 'copa': return new T.ConeGeometry(0.38, 1.2, 7).translate(0, 0.6, 0);
    case 'coluna': return new T.CylinderGeometry(0.12, 0.16, 1.2, 6).translate(0, 0.6, 0);
    case 'roseta': return new T.ConeGeometry(0.4, 0.45, 8).translate(0, 0.225, 0);
    case 'toco': return new T.CylinderGeometry(0.16, 0.2, 0.18, 7).translate(0, 0.09, 0);
    case 'cultura': return new T.BoxGeometry(0.8, 0.3, 0.8).translate(0, 0.15, 0);
    case 'pousio': return new T.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2).translate(0, 0.02, 0);
    case 'mineral': return new T.DodecahedronGeometry(0.32).translate(0, 0.2, 0);
    case 'cardume': return new T.CircleGeometry(0.3, 12).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
  }
}
/** Theme tokens only: type colour (theme.recursos), dry → paleta.verdeSeco, stump → paleta.madeira. */
function colorOf(d: ResourceDescriptor): string {
  if (d.stage === 'toco') return paleta.madeira;
  if (d.stage === 'pousio') return tema.terreno.campoArado;
  if (d.dry) return paleta.verdeSeco;
  return corDoRecurso(d.type);
}
function scaleOf(d: ResourceDescriptor): T.Vector3 {
  const frac = d.yieldPerTile > 0 ? Math.min(1, d.quantity / d.yieldPerTile) : 1;
  if (d.species !== null && d.stage !== 'toco') {
    const growth = d.stage === 'adulta' ? 1 : escalaDoPlaceholder(d.stage as EstadoDeCrescimento);
    return new T.Vector3(growth * (0.7 + 0.3 * frac), growth, growth * (0.7 + 0.3 * frac));
  }
  if (CROPS.has(d.type) && d.stage !== 'pousio') {
    const alpha = d.stage === 'maduro' ? 1 : ALFA_DO_ESTAGIO[d.stage as EstagioDaCultura];
    return new T.Vector3(1, Math.max(0.1, alpha * frac), 1);
  }
  if (d.stage === 'presente') return new T.Vector3(0.6 + 0.4 * frac, 0.4 + 0.6 * frac, 0.6 + 0.4 * frac);
  return new T.Vector3(1, 1, 1);
}

interface Batch { mesh: T.InstancedMesh[]; readonly asset: boolean; readonly owned: T.BufferGeometry[]; readonly materials: T.Material[]; capacity: number }

/** Read-only resource/vegetation layer. Fills instances only for DISCOVERED tiles of the shared mask. */
export function createVegetationLayer(options: VegetationOptions): VegetationLayer {
  const group = new T.Group();
  group.name = 'mig-vegetation';
  options.scene.add(group);
  /** Proxies batch by SHAPE (8 meshes max); assets by exact artKey. */
  const batches = new Map<string, Batch>();
  const labels: HTMLDivElement[] = [];
  const dummy = new T.Object3D(), color = new T.Color(), point = new T.Vector3(), unit = new T.Vector3(1, 1, 1);
  let list: ResourceDescriptor[] = [], byTile = new Map<string, ResourceDescriptor>();
  let dirty = true, lastRevision: number | undefined, disposed = false, signature = 0, discoveredCount = -1;
  let lastRecursos: unknown = null, lastStep: unknown = null;
  let drawnProxies: ResourceDescriptor[] = [];
  // Asset types drawn as stand-ins because their model had not loaded yet at the last rebuild.
  let pendingTypes = new Set<string>();
  let counters = { total: 0, drawn: 0, hiddenByDiscovery: 0, byArtKey: {} as Record<string, number>, proxies: 0, assets: 0, labels: 0 };

  function instanced(geometry: T.BufferGeometry, material: T.Material | T.Material[], capacity: number, art: string): T.InstancedMesh {
    const part = new T.InstancedMesh(geometry, material, capacity);
    part.count = 0; part.frustumCulled = false; part.castShadow = true; part.receiveShadow = true;
    part.name = art; part.userData.migArt = art; group.add(part);
    return part;
  }
  function batchKey(d: ResourceDescriptor): string {
    const type = options.assetTypes?.[d.artKey];
    return type && options.assets?.has(type) ? `asset:${d.artKey}` : `proxy:${shapeOf(d)}`;
  }
  function createBatch(key: string, d: ResourceDescriptor, capacity: number): Batch {
    if (key.startsWith('asset:')) {
      const type = options.assetTypes![d.artKey]!;
      const instance = options.assets!.instantiate(type);
      if (instance) {
        instance.object.updateMatrixWorld(true);
        const mesh: T.InstancedMesh[] = [], owned: T.BufferGeometry[] = [];
        instance.object.traverse(o => {
          if (!(o instanceof T.Mesh)) return;
          const geometry = o.geometry.clone().applyMatrix4(o.matrixWorld); owned.push(geometry);
          const part = instanced(geometry, o.material, capacity, `asset:${type}:${d.artKey}`);
          // Translucent overlays (the fish shoal) must not cast solid shadows.
          if (!Array.isArray(o.material) && o.material.transparent) part.castShadow = false;
          mesh.push(part);
        });
        return { mesh, asset: true, owned, materials: [], capacity };
      }
    }
    const shape = shapeOf(d);
    const geometry = geometryOf(shape);
    const material = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    const part = instanced(geometry, material, capacity, `proxy:sem-asset:${shape}`);
    part.castShadow = shape !== 'pousio' && shape !== 'cardume';
    return { mesh: [part], asset: false, owned: [geometry], materials: [material], capacity };
  }
  /** Grow by recreating the InstancedMesh (fixed capacity in Three); geometry/material are reused. */
  function ensure(key: string, d: ResourceDescriptor, needed: number): Batch {
    let batch = batches.get(key);
    if (!batch) { batch = createBatch(key, d, Math.max(64, 2 ** Math.ceil(Math.log2(needed)))); batches.set(key, batch); }
    else if (batch.capacity < needed) {
      const capacity = 2 ** Math.ceil(Math.log2(needed));
      batch.mesh = batch.mesh.map(old => { old.removeFromParent(); old.dispose(); return instanced(old.geometry, old.material, capacity, old.name); });
      batch.capacity = capacity;
    }
    return batch;
  }
  function rebuild(vision: DiscoveryMask): void {
    for (const b of batches.values()) for (const m of b.mesh) m.count = 0;
    const byArtKey: Record<string, number> = {};
    let hidden = 0, proxies = 0, assets = 0;
    drawnProxies = []; pendingTypes = new Set();
    const visible: { d: ResourceDescriptor; key: string }[] = [];
    const needed = new Map<string, { d: ResourceDescriptor; n: number }>();
    for (const d of list) {
      if (!options.drawCrops && CROPS.has(d.type)) continue;
      if (!vision.discovered(d.gx, d.gy)) { hidden++; continue; }
      const key = batchKey(d);
      visible.push({ d, key });
      const entry = needed.get(key);
      if (entry) entry.n++; else needed.set(key, { d, n: 1 });
    }
    for (const [key, { d, n }] of needed) ensure(key, d, n);
    for (const { d, key } of visible) {
      const batch = batches.get(key)!;
      dummy.position.set(d.gx + 0.5, 0, d.gy + 0.5);
      dummy.scale.copy(batch.asset ? unit : scaleOf(d));
      dummy.updateMatrix();
      if (!batch.asset) color.set(colorOf(d));
      for (const m of batch.mesh) {
        m.setMatrixAt(m.count, dummy.matrix);
        if (!batch.asset) m.setColorAt(m.count, color);
        m.count++;
      }
      byArtKey[d.artKey] = (byArtKey[d.artKey] ?? 0) + 1;
      if (batch.asset) assets++; else {
        proxies++; drawnProxies.push(d);
        const type = options.assetTypes?.[d.artKey];
        if (type) pendingTypes.add(type);
      }
    }
    for (const b of batches.values()) for (const m of b.mesh) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    counters = { total: list.length, drawn: visible.length, hiddenByDiscovery: hidden, byArtKey, proxies, assets, labels: counters.labels };
  }
  function placeLabels(context: FrameContext): void {
    const root = options.labelRoot;
    if (!root) return;
    const max = options.maxLabels ?? 16;
    const { width, height } = context.viewport;
    const onScreen: { d: ResourceDescriptor; x: number; y: number; dist: number }[] = [];
    for (const d of drawnProxies) {
      point.set(d.gx + 0.5, 0.9, d.gy + 0.5).project(context.camera as T.OrthographicCamera);
      if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1) continue;
      onScreen.push({ d, x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2, dist: point.x * point.x + point.y * point.y });
    }
    onScreen.sort((a, b) => a.dist - b.dist || a.d.key.localeCompare(b.d.key));
    // One label per artKey (the instance nearest the view centre): legible, still names every missing asset on screen.
    const seenKeys = new Set<string>();
    const shown = onScreen.filter(s => !seenKeys.has(s.d.artKey) && seenKeys.add(s.d.artKey)).slice(0, max);
    while (labels.length < shown.length) {
      const e = document.createElement('div');
      e.dataset.migVegetation = '';
      e.style.cssText = 'position:absolute;color:#fff0d0;background:#29261dd9;font:10px sans-serif;white-space:nowrap;transform:translate(-50%,-100%);padding:1px 3px;pointer-events:none';
      root.append(e); labels.push(e);
    }
    labels.forEach((e, i) => {
      const s = shown[i];
      e.hidden = !s;
      if (!s) return;
      e.textContent = `sem asset 3D: ${s.d.artKey} · ${s.d.quantity}/${s.d.yieldPerTile}`;
      e.dataset.migResource = s.d.key;
      e.style.left = `${s.x}px`; e.style.top = `${s.y}px`;
    });
    counters = { ...counters, labels: shown.length };
  }
  function clear(): void {
    list = []; byTile = new Map(); drawnProxies = []; dirty = true; lastRevision = undefined; signature = 0; discoveredCount = -1; lastRecursos = null; lastStep = null;
    for (const b of batches.values()) for (const m of b.mesh) m.count = 0;
    for (const e of labels) e.hidden = true;
    counters = { total: 0, drawn: 0, hiddenByDiscovery: 0, byArtKey: {}, proxies: 0, assets: 0, labels: 0 };
  }
  return {
    group,
    descriptors: () => list,
    describe: (gx, gy) => byTile.get(`${gx},${gy}`) ?? null,
    stats: () => counters,
    sync(_previous, current) {
      if (disposed) return;
      const step = degrauDaCaatinga(faseNoTick(current.tick));
      // immutable state: same resource map and same drought step, nothing to re-read
      if (current.recursos === lastRecursos && step === lastStep) return;
      lastRecursos = current.recursos; lastStep = step;
      list = Object.entries(current.recursos).map(([key, r]) => classifyResource(current, key, r, step));
      byTile = new Map(list.map(d => [d.key, d]));
      // Rebuild only when what is drawn changed (art, stage, harvested quantity): a fresh state arrives every
      // tick, and re-uploading thousands of instances per tick was the next cost after the rock ridge.
      let h = list.length;
      for (const d of list) { const t = `${d.key}|${d.artKey}|${d.quantity}`; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0; }
      if (h !== signature) { signature = h; dirty = true; }
    },
    draw(context) {
      if (disposed) return;
      const vision: DiscoveryMask = options.vision ?? context.vision;
      if (!dirty && vision.revision !== lastRevision) {
        // the fog moves with every unit step: rebuild only if a resource tile was newly discovered
        lastRevision = vision.revision;
        let n = 0;
        for (const d of list) if (vision.discovered(d.gx, d.gy)) n++;
        if (n !== discoveredCount) dirty = true;
      }
      // a model that finished loading after the last rebuild replaces its stand-ins (cold load, slow disk)
      if (!dirty) for (const type of pendingTypes) if (options.assets?.has(type)) { dirty = true; break; }
      if (dirty) {
        rebuild(vision); dirty = false; lastRevision = vision.revision;
        discoveredCount = list.reduce((n, d) => n + (vision.discovered(d.gx, d.gy) ? 1 : 0), 0);
      }
      placeLabels(context);
    },
    reset: clear,
    dispose() {
      if (disposed) return;
      disposed = true; clear();
      for (const b of batches.values()) {
        for (const m of b.mesh) { m.removeFromParent(); m.dispose(); }
        for (const g of b.owned) g.dispose();
        for (const mat of b.materials) mat.dispose(); // asset materials belong to the provider
      }
      batches.clear();
      for (const e of labels) e.remove();
      labels.length = 0;
      group.removeFromParent();
    },
  };
}
