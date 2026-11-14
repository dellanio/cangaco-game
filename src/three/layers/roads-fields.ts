/** Read-only world indicators, not final road/crop art. No commands are emitted here. */
import * as T from 'three';
import type { GameState } from '../../sim/state';
import type { TileDeGrid } from '../../sim/estradas';
import { canPlaceRoad, chaveDeTile, pontesDiagonais, tileDeChave } from '../../sim/estradas';
import { canPlowField, culturasAraveis } from '../../sim/campos';
import { gameData } from '../../sim/data';
import { tileMaduro } from '../../sim/recursos';
import { ticksParaAmadurecer } from '../../sim/clima';
import { corDoRecurso } from '../../render/mapa';
import { estagiosDaRuaEmObra } from '../../render/rua-em-obra';
import type { EstagioDaRua } from '../../render/rua-em-obra';
import type { EntradaDoMapa, TileClicado } from '../../input/colocar';
import type { Ferramenta } from '../../input/ferramenta';
import type { FrameContext, LayerDependencies, RenderLayer } from './contracts';
import theme from '../../../data/theme-sertao.json';

// Same semantic preview colours as the original render/estradas and render/campos.
const PREVIEW = { valid: 0x5fbf5a, invalid: 0xd64b3f, opacity: 0.55 };
const STYLE = { roadWidth: 0.94, groundY: 0.035, planY: 0.045, previewY: 0.09, furrows: 3 };
export interface RoadsFieldsInput {
  readonly tool: Ferramenta;
  readonly entry: Pick<EntradaDoMapa, 'trecho'>;
  /** Null outside the canvas/map, including pan/blur/cancel. Never a clamped tile. */
  hover(): TileClicado | null;
}
export interface RoadFieldTile extends TileDeGrid {
  readonly kind: 'road' | 'road-plan' | 'field' | 'field-plan';
  readonly crop: string | null;
  readonly stage: string;
  readonly growth: number;
  readonly stone: number;
}
export interface DragPreview {
  readonly tiles: readonly TileDeGrid[];
  readonly valid: boolean;
  readonly reason: string | null;
  /** Informational future material cost, never a debit. */
  readonly cost: number;
  readonly erase: boolean;
}
export function readRoadsFields(state: GameState): readonly RoadFieldTile[] {
  const result: RoadFieldTile[] = [];
  const arable = new Set(culturasAraveis());
  const stages = estagiosDaRuaEmObra(state, gameData.construcao.ticksAssentarEstradaPorTile);
  const add = (key: string, kind: RoadFieldTile['kind'], crop: string | null, stage: string, growth = 0) => {
    result.push({ ...tileDeChave(key), kind, crop, stage, growth, stone: state.pedraNoCanteiro[key] ?? 0 });
  };
  for (const key of Object.keys(state.estradas)) add(key, 'road', null, 'completo');
  for (const key of Object.keys(state.estradasPlanejadas)) add(key, 'road-plan', null, stages[key] ?? 'marcado');
  const plowing = new Map<string, number>();
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u?.tipo !== 'laborer' || u.fsm !== 'martelando' || !u.fsmData.tarefa) continue;
    const job = state.jobs.tarefas.porId[u.fsmData.tarefa];
    if (job?.tipo !== 'arar') continue;
    const duration = gameData.recursos.tipos[job.recurso]?.aradura?.ticks ?? 0;
    plowing.set(chaveDeTile(job.destinoTile), T.MathUtils.clamp((u.fsmData.progresso ?? 0) / Math.max(1, duration), 0, 1));
  }
  for (const [key, crop] of Object.entries(state.camposPlanejados)) {
    add(key, 'field-plan', crop, plowing.has(key) ? 'arando' : 'planejado', plowing.get(key) ?? 0);
  }
  // A ready field is a RESOURCE even when its quantity is ZERO (fallow/unseeded).
  for (const [key, resource] of Object.entries(state.recursos)) {
    if (!arable.has(resource.tipo)) continue;
    const growing = resource.semeadoEm !== undefined && !tileMaduro(state, resource);
    const duration = ticksParaAmadurecer(resource.tipo,
      gameData.recursos.tipos[resource.tipo]?.reposicao?.ticksDeCrescer ?? 0,
      resource.semeadoEm ?? state.tick, gameData, resource.irrigado === true);
    const growth = growing ? T.MathUtils.clamp((state.tick - resource.semeadoEm!) / Math.max(1, duration), 0, 1) : 1;
    add(key, 'field', resource.tipo, growing ? 'crescendo' : resource.quantidade > 0 ? 'maduro' : 'pousio', growth);
  }
  return result;
}
export function readDragPreview(state: GameState, input: RoadsFieldsInput): DragPreview | null {
  const { tool } = input;
  if (tool.modo === 'nenhum' || tool.modo === 'predio') return null;
  const path = input.entry.trecho();
  const hover = input.hover();
  // Do not keep a stale path after pointer cancellation. The composer cancels entry too.
  if (hover === null) return null;
  const tiles = [...new Map((path ?? [hover]).map(t => [chaveDeTile(t), t])).values()];
  if (tool.modo === 'apagar-campo' || tool.modo === 'demolir-estrada') {
    const erase = tiles.filter(t => tool.modo === 'apagar-campo'
      ? state.camposPlanejados[chaveDeTile(t)] !== undefined
      : state.estradas[chaveDeTile(t)] === true || state.estradasPlanejadas[chaveDeTile(t)] === true);
    return { tiles: erase, valid: erase.length > 0, reason: null, cost: 0, erase: true };
  }
  if (tool.modo === 'campo' && tool.culturaAtiva === null) return null;
  const answer = tool.modo === 'estrada' ? canPlaceRoad(state, tiles)
    : canPlowField(state, tool.culturaAtiva!, tiles);
  return { tiles, valid: answer.ok, reason: answer.ok ? null : answer.motivo,
    cost: tool.modo === 'estrada' && answer.ok ? answer.novos.length * gameData.terreno.estrada.custoStonePorTile : 0,
    erase: false };
}

export interface RoadsFieldsLayer extends RenderLayer {
  /** Owns the populated fields mesh; integrator removes the old count=0 mesh. */
  readonly fields: T.InstancedMesh;
  readonly root: T.Group;
  snapshot(): { readonly tiles: readonly RoadFieldTile[]; readonly preview: DragPreview | null };
}
export function createRoadsFieldsLayer(deps: LayerDependencies, input: RoadsFieldsInput): RoadsFieldsLayer {
  const root = new T.Group(); root.name = 'roads-fields-indicators'; deps.scene.add(root);
  const geometry = new T.BoxGeometry(1, 1, 1);
  const materials: T.Material[] = [];
  const meshes: T.InstancedMesh[] = [];
  const capacity = gameData.terreno.mapaPadrao.largura * gameData.terreno.mapaPadrao.altura;
  function batch(name: string, color: T.ColorRepresentation, opacity = 1, multiplier = 1) {
    const material = new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
    materials.push(material);
    const mesh = new T.InstancedMesh(geometry, material, capacity * multiplier);
    mesh.name = name; mesh.count = 0; mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(mesh); meshes.push(mesh); return mesh;
  }
  const roads = batch('roads', theme.paleta.terra);
  const plans = batch('road-plans', theme.paleta.algodaoCru, 0.35);
  const bridges = batch('road-diagonal-links', theme.paleta.terra, 1, 2);
  // Finished roads are painted by the terrain shader's road mask; these batches keep their counts only.
  roads.visible = bridges.visible = false;
  const fields = batch('fields', theme.terreno.campoArado);
  const fieldPlans = batch('field-plans', theme.paleta.terra, 0.35);
  const furrows = batch('field-furrows', theme.paleta.terraQueimada, 1, STYLE.furrows);
  const crops = batch('crop-growth-indicators', theme.paleta.verdeCaatinga, 1, STYLE.furrows);
  const progress = batch('road-work-indicators', theme.recursos.rock);
  const preview = batch('full-drag-preview', PREVIEW.valid, PREVIEW.opacity);
  const previewLinks = batch('preview-diagonal-links', PREVIEW.valid, PREVIEW.opacity, 2);
  const dummy = new T.Object3D(), color = new T.Color();
  let state: GameState | null = null, tiles: readonly RoadFieldTile[] = [], drag: DragPreview | null = null;
  let dirty = true, side = -1, disposed = false, lastRefs: unknown[] = [], lastReadTick = -1;
  // Parsed once per theme colour: `Color.set(string)` per tile per tick showed in the profile with thousands of fields.
  const parsed = new Map<string, T.Color>();
  const colorOf = (base: string): T.Color => { let c = parsed.get(base); if (!c) { c = new T.Color(base); parsed.set(base, c); } return c; };
  const roadStage: Record<EstagioDaRua, number> = { marcado: 0, pedras: 0.25, 'obra-1': 0.5, 'obra-2': 0.8 };
  function put(mesh: T.InstancedMesh, x: number, z: number, sx: number, sy: number, sz: number,
    y: number, tint?: T.ColorRepresentation, angle = 0) {
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, angle, 0); dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count, dummy.matrix);
    if (tint !== undefined) mesh.setColorAt(mesh.count, color.set(tint));
    mesh.count++;
  }
  function visible(t: TileDeGrid, context: FrameContext) { return context.vision.discovered(t.gx, t.gy); }
  function link(mesh: T.InstancedMesh, a: TileDeGrid, b: TileDeGrid, tint?: T.ColorRepresentation) {
    put(mesh, (a.gx + b.gx) / 2 + 0.5, (a.gy + b.gy) / 2 + 0.5,
      0.65, 0.025, 0.65, mesh === bridges ? STYLE.groundY : STYLE.previewY, tint, Math.PI / 4);
  }
  function flush(mesh: T.InstancedMesh) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  function reset() {
    state = null; tiles = []; drag = null; dirty = true; side = -1; lastRefs = []; lastReadTick = -1;
    for (const mesh of meshes) mesh.count = 0;
  }
  return {
    root, fields,
    snapshot: () => ({ tiles, preview: drag }),
    sync(_previous, current) {
      if (disposed) return; state = current;
      // The state is immutable: when none of the maps this layer reads was replaced, only the crop growth
      // (a function of the tick) moves, and slowly. Re-read at most once a second then; re-uploading thousands
      // of field instances per tick showed in the profile.
      const refs = [current.estradas, current.estradasPlanejadas, current.camposPlanejados, current.recursos, current.pedraNoCanteiro, current.jobs];
      if (refs.every((r, i) => r === lastRefs[i]) && current.tick - lastReadTick < 10 && current.tick >= lastReadTick) return;
      lastRefs = refs; lastReadTick = current.tick;
      tiles = readRoadsFields(current); dirty = true;
    },
    draw(context) {
      if (!state || disposed) return;
      if (dirty || side !== context.vision.side) {
        side = context.vision.side; dirty = false;
        for (const mesh of meshes) if (mesh !== preview && mesh !== previewLinks) mesh.count = 0;
        for (const t of tiles) {
          if (!visible(t, context)) continue;
          const shade = context.vision.visible(t.gx, t.gy) ? 1 : 0.4;
          const tint = (base: string) => color.copy(colorOf(base)).multiplyScalar(shade).getHex();
          if (t.kind === 'road' || t.kind === 'road-plan') {
            put(t.kind === 'road' ? roads : plans, t.gx + 0.5, t.gy + 0.5,
              STYLE.roadWidth, 0.025, STYLE.roadWidth, STYLE.groundY,
              tint(t.kind === 'road' ? theme.paleta.terra : theme.paleta.algodaoCru));
            if (t.kind === 'road-plan') {
              const fraction = roadStage[t.stage as EstagioDaRua] ?? 0;
              if (fraction > 0) put(progress, t.gx + fraction / 2, t.gy + 0.5,
                fraction, 0.04, 0.5, STYLE.planY, tint(theme.recursos.rock));
            }
          } else {
            put(t.kind === 'field' ? fields : fieldPlans, t.gx + 0.5, t.gy + 0.5,
              0.96, 0.02, 0.96, STYLE.groundY, tint(theme.terreno.campoArado));
            if (t.kind === 'field-plan' && t.growth > 0) {
              put(progress, t.gx + t.growth / 2, t.gy + 0.9,
                t.growth, 0.04, 0.08, STYLE.planY, tint(theme.paleta.algodaoCru));
            }
            for (let i = 1; i <= STYLE.furrows; i++) {
              const z = t.gy + i / (STYLE.furrows + 1);
              put(furrows, t.gx + 0.5, z, 0.8, 0.025, 0.035, STYLE.planY, tint(theme.paleta.terraQueimada));
              if (t.kind === 'field' && t.stage !== 'pousio') {
                const height = 0.08 + 0.48 * t.growth;
                put(crops, t.gx + i / (STYLE.furrows + 1), t.gy + 0.5,
                  0.09, height, 0.6, height / 2 + STYLE.planY,
                  tint(t.stage === 'maduro' ? corDoRecurso(t.crop!) : theme.paleta.verdeCaatinga));
              }
            }
          }
        }
        for (const [a, b] of pontesDiagonais(state)) if (visible(a, context) && visible(b, context)) {
          link(bridges, a, b, color.set(theme.paleta.terra).multiplyScalar(
            context.vision.visible(a.gx, a.gy) && context.vision.visible(b.gx, b.gy) ? 1 : 0.4).getHex());
        }
        for (const mesh of meshes) flush(mesh);
      }
      preview.count = previewLinks.count = 0;
      drag = readDragPreview(state, input);
      if (drag) {
        const tint = drag.valid && !drag.erase ? PREVIEW.valid : PREVIEW.invalid;
        for (const t of drag.tiles) if (visible(t, context)) {
          put(preview, t.gx + 0.5, t.gy + 0.5, 0.98, 0.03, 0.98, STYLE.previewY, tint);
        }
        // Link only consecutive path samples, never unrelated erased tiles.
        if (!drag.erase) for (let i = 1; i < drag.tiles.length; i++) {
          const a = drag.tiles[i - 1]!, b = drag.tiles[i]!;
          if (Math.abs(a.gx - b.gx) === 1 && Math.abs(a.gy - b.gy) === 1 && visible(a, context) && visible(b, context)) {
            link(previewLinks, a, b, tint);
          }
        }
      }
      flush(preview); flush(previewLinks);
    },
    reset,
    dispose() {
      if (disposed) return; reset(); disposed = true; root.removeFromParent();
      for (const mesh of meshes) mesh.dispose();
      geometry.dispose(); for (const material of materials) material.dispose();
    },
  };
}
