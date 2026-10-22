/** Construction presentation only. All values come from the original state/selectors.
 * Indicators complement (never rescale/retexture) the integrator's building models. */
import * as T from 'three';
import type { GameState } from '../../sim/state';
import type { Ferramenta } from '../../input/ferramenta';
import type { TileClicado } from '../../input/colocar';
import { gameData } from '../../sim/data';
import { canPlace } from '../../sim/placement';
import { alvoDeNivelamento, entreguesPorMercadoria, hpTotalDoTipo, obraNivelada } from '../../sim/obra';
import { canteiroDaObra, ordemDeNivelamento } from '../../render/nivelamento-obra';
import type { CanteiroDaObra } from '../../render/nivelamento-obra';
import { estagioDoPredio } from '../../render/estagio-obra';
import { previaDeAlcance } from '../../render/alcance-de-colheita';
import type { PreviaDeAlcance } from '../../render/alcance-de-colheita';
import type { FrameContext, LayerDependencies, RenderLayer } from './contracts';
import theme from '../../../data/theme-sertao.json';

const STYLE = { footprintY: 0.065, previewY: 0.11, barY: 0.16, barDepth: 0.1,
  labelY: 0.65, labelWidth: 4, labelHeight: 0.75, line: 0.035 };
const PREVIEW = { valid: 0x5fbf5a, invalid: 0xd64b3f, opacity: 0.35 };
export interface ConstructionInput {
  readonly tool: Ferramenta;
  hover(): TileClicado | null;
  /** Existing building selection, not FrameContext.selection (military IDs). */
  selectedBuilding(): string | null;
}
export interface ConstructionView {
  readonly id: string;
  readonly gx: number;
  readonly gy: number;
  readonly width: number;
  readonly depth: number;
  readonly side: number;
  readonly status: 'obra' | 'completo';
  readonly stage: string;
  readonly hp: number;
  readonly hpTotal: number;
  readonly repair: boolean;
  readonly delivered: Readonly<Record<string, number>>;
  readonly missing: Readonly<Record<string, number>>;
  readonly leveling: CanteiroDaObra | null;
  readonly label: string;
}
const buildingsTheme: Readonly<Record<string, { readonly nome: string } | undefined>> = theme.predios;
const goodsTheme: Readonly<Record<string, string | undefined>> = theme.mercadorias;
export function readConstruction(state: GameState): readonly ConstructionView[] {
  return state.predios.ordem.flatMap(id => {
    const p = state.predios.porId[id];
    if (!p) return [];
    const def = gameData.predios.find(d => d.id === p.tipo);
    if (!def) return [];
    const width = def.tamanho[0]!, depth = def.tamanho[1]!;
    const total = hpTotalDoTipo(p.tipo);
    const leveling = p.estado === 'obra' ? canteiroDaObra(p.obra.nivelamento,
      alvoDeNivelamento(p.tipo), width * depth) : null;
    const stage = estagioDoPredio(p.estado, p.hp, total, p.estado === 'completo' || obraNivelada(p));
    const delivered = entreguesPorMercadoria(p);
    const missing = p.estado === 'obra' ? p.obra.faltam : {};
    const name = buildingsTheme[p.tipo]?.nome ?? p.tipo;
    const materials = Object.entries(delivered).map(([good, quantity]) =>
      `${goodsTheme[good] ?? good}: ${quantity}/${quantity + (missing[good] ?? 0)}`);
    // Include goods with ZERO delivered too; otherwise an empty site looks paid.
    for (const [good, quantity] of Object.entries(missing)) if (delivered[good] === undefined) {
      materials.push(`${goodsTheme[good] ?? good}: 0/${quantity}`);
    }
    const label = p.estado === 'obra'
      ? `${name} · ${stage === 'completo' ? 'completo' : theme.obra[stage]}\nChão: ${leveling!.tilesProntos}/${leveling!.tilesTotais} · Vida: ${p.hp}/${total}\n${materials.join(' · ')}`
      : `${name} · Vida: ${p.hp}/${total}${p.reparo ? '\nReparo ligado' : ''}`;
    return [{ id, gx: p.gx, gy: p.gy, width, depth, side: p.lado, status: p.estado,
      stage, hp: p.hp, hpTotal: total, repair: p.estado === 'completo' && p.reparo, delivered, missing, leveling, label }];
  });
}
interface Visual {
  readonly group: T.Group;
  readonly bars: T.Group;
  readonly label: T.Sprite | null;
  text: string;
  signature: string;
}
export interface ConstructionLayer extends RenderLayer {
  readonly root: T.Group;
  snapshot(): { readonly buildings: readonly ConstructionView[]; readonly placement: boolean | null;
    readonly reach: PreviaDeAlcance | null };
}
export function createConstructionLayer(deps: LayerDependencies, input: ConstructionInput): ConstructionLayer {
  const root = new T.Group(); root.name = 'construction-indicators'; deps.scene.add(root);
  const geometry = new T.BoxGeometry(1, 1, 1);
  const materials = new Map<string, T.MeshBasicMaterial>();
  const visuals = new Map<string, Visual>();
  let state: GameState | null = null, views: readonly ConstructionView[] = [], disposed = false;
  let placement: boolean | null = null, reach: PreviaDeAlcance | null = null;
  const preview = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: PREVIEW.valid,
    transparent: true, opacity: PREVIEW.opacity, depthWrite: false }));
  preview.name = 'blueprint-preview'; preview.visible = false; root.add(preview);
  const range = new T.Group(); range.name = 'harvest-reach'; root.add(range);
  const rangeLabel = makeLabel(); if (rangeLabel) range.add(rangeLabel);
  let rangeText = '', rangeKey = '';
  function material(color: string) {
    let m = materials.get(color);
    if (!m) { m = new T.MeshBasicMaterial({ color }); materials.set(color, m); }
    return m;
  }
  function box(parent: T.Group, color: string, x: number, y: number, z: number,
    width: number, height: number, depth: number) {
    const mesh = new T.Mesh(geometry, material(color));
    mesh.position.set(x, y, z); mesh.scale.set(width, height, depth); parent.add(mesh); return mesh;
  }
  function border(parent: T.Group, x: number, z: number, width: number, depth: number, color: string) {
    box(parent, color, x + width / 2, STYLE.footprintY, z, width, STYLE.line, STYLE.line);
    box(parent, color, x + width / 2, STYLE.footprintY, z + depth, width, STYLE.line, STYLE.line);
    box(parent, color, x, STYLE.footprintY, z + depth / 2, STYLE.line, STYLE.line, depth);
    box(parent, color, x + width, STYLE.footprintY, z + depth / 2, STYLE.line, STYLE.line, depth);
  }
  function makeLabel(): T.Sprite | null {
    if (typeof document === 'undefined') return null; // Node smoke has no canvas; no fabricated pixels.
    const sprite = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }));
    sprite.scale.set(STYLE.labelWidth, STYLE.labelHeight, 1); return sprite;
  }
  function text(sprite: T.Sprite | null, value: string) {
    if (!sprite) return;
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 192;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = theme.paleta.madeira; ctx.globalAlpha = 0.92; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1; ctx.fillStyle = theme.paleta.cal; ctx.font = '28px sans-serif';
    value.split('\n').forEach((line, i) => ctx.fillText(line, 12, 43 + i * 52, 1000));
    sprite.material.map?.dispose(); sprite.material.map = new T.CanvasTexture(canvas); sprite.material.needsUpdate = true;
  }
  function freeLabel(sprite: T.Sprite | null) { sprite?.material.map?.dispose(); sprite?.material.dispose(); }
  function clearVisual(id: string) {
    const v = visuals.get(id); if (!v) return; freeLabel(v.label); v.group.removeFromParent(); visuals.delete(id);
  }
  function updateVisual(view: ConstructionView) {
    let v = visuals.get(view.id);
    if (!v) {
      const group = new T.Group(), bars = new T.Group(), label = makeLabel();
      group.name = `construction:${view.id}`; group.add(bars); if (label) group.add(label);
      root.add(group); v = { group, bars, label, text: '', signature: '' }; visuals.set(view.id, v);
    }
    const signature = JSON.stringify(view);
    if (v.signature === signature) return;
    v.signature = signature;
    v.group.position.set(view.gx, 0, view.gy); v.group.visible = false;
    v.bars.clear(); // Only Object3D wrappers; shared geometry/materials are retained.
    border(v.bars, 0, 0, view.width, view.depth, theme.paleta.algodaoCru);
    const fraction = T.MathUtils.clamp(view.hp / Math.max(1, view.hpTotal), 0, 1);
    box(v.bars, theme.paleta.madeira, view.width / 2, STYLE.barY, view.depth + 0.15, view.width, 0.04, STYLE.barDepth);
    if (fraction > 0) box(v.bars, view.repair ? theme.paleta.ceu : theme.paleta.verdeSeco,
      view.width * fraction / 2, STYLE.barY + 0.025, view.depth + 0.15, view.width * fraction, 0.04, STYLE.barDepth);
    if (view.leveling) {
      const l = view.leveling;
      const order = ordemDeNivelamento(view.width, view.depth);
      for (let i = 0; i < l.tilesProntos; i++) {
        const tile = order[i]!;
        box(v.bars, theme.paleta.terra, tile.gx + 0.5, STYLE.footprintY, tile.gy + 0.5, 0.92, 0.02, 0.92);
      }
      if (!l.nivelada && l.oitavosDoTileEmCurso > 0) {
        const tile = order[l.tilesProntos]!, f = l.oitavosDoTileEmCurso / 8;
        box(v.bars, theme.paleta.terra, tile.gx + f / 2, STYLE.footprintY, tile.gy + 0.5, f, 0.02, 0.92);
      }
    }
    if (v.label) v.label.position.set(view.width / 2, STYLE.labelY, view.depth + 0.6);
    if (v.text !== view.label) { text(v.label, view.label); v.text = view.label; }
  }
  function reset() {
    for (const id of [...visuals.keys()]) clearVisual(id);
    state = null; views = []; placement = null; reach = null; preview.visible = range.visible = false;
    rangeKey = ''; rangeText = '';
    // Drop obsolete range meshes, but retain reusable label and its material.
    range.clear(); if (rangeLabel) { rangeLabel.material.map?.dispose(); rangeLabel.material.map = null; range.add(rangeLabel); }
  }
  return {
    root,
    snapshot: () => ({ buildings: views, placement, reach }),
    sync(_previous, current) {
      if (disposed) return; state = current; views = readConstruction(current);
      const ids = new Set(views.map(v => v.id));
      for (const id of visuals.keys()) if (!ids.has(id)) clearVisual(id); // Includes demolish/cancel.
      for (const view of views) updateVisual(view);
    },
    draw(context: FrameContext) {
      if (!state || disposed) return;
      const selected = input.selectedBuilding();
      for (const view of views) {
        const v = visuals.get(view.id)!;
        const visible = view.side === context.vision.side ? context.vision.discovered(view.gx, view.gy)
          : context.vision.visible(view.gx, view.gy);
        v.group.visible = visible && (view.status === 'obra' || selected === view.id || view.repair || view.hp < view.hpTotal);
      }
      const hover = input.hover(), type = input.tool.predioAtivo;
      preview.visible = false; placement = null; reach = null;
      if (hover && type && input.tool.modo === 'predio') {
        const def = gameData.predios.find(d => d.id === type);
        if (def) {
          placement = canPlace(state, type, hover.gx, hover.gy).ok;
          preview.visible = context.vision.discovered(hover.gx, hover.gy);
          preview.position.set(hover.gx + def.tamanho[0]! / 2, STYLE.previewY, hover.gy + def.tamanho[1]! / 2);
          preview.scale.set(def.tamanho[0]!, 0.05, def.tamanho[1]!);
          preview.material.color.set(placement ? PREVIEW.valid : PREVIEW.invalid);
          if (preview.visible) reach = previaDeAlcance(state, type, hover.gx, hover.gy);
        }
      } else if (selected) {
        const p = state.predios.porId[selected];
        if (p && p.lado === context.vision.side && context.vision.discovered(p.gx, p.gy)) {
          reach = previaDeAlcance(state, p.tipo, p.gx, p.gy);
        }
      }
      range.visible = reach !== null;
      if (reach) {
        const b = reach.moldura, key = `${b.x0},${b.y0},${b.x1},${b.y1},${reach.cor}`;
        if (rangeKey !== key) {
          range.clear(); if (rangeLabel) range.add(rangeLabel);
          border(range, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, reach.cor); rangeKey = key;
        }
        if (rangeText !== reach.rotulo) { text(rangeLabel, reach.rotulo); rangeText = reach.rotulo; }
        rangeLabel?.position.set((b.x0 + b.x1) / 2, STYLE.labelY, b.y1);
      }
    },
    reset,
    dispose() {
      if (disposed) return; reset(); disposed = true; root.removeFromParent();
      freeLabel(rangeLabel); preview.material.dispose(); geometry.dispose();
      for (const m of materials.values()) m.dispose(); materials.clear();
    },
  };
}
