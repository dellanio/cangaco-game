import * as T from 'three';
import type { GameState } from '../../sim/state';
import { painelDoPredio, posicaoDaUnidade } from '../../sim/selectors';
import { gameData } from '../../sim/data';
import { deslocamentoDaUnidade } from '../../render/grid';
import { posicoesNaPilha, TETO_DA_PILHA } from '../../render/pilhas';
import { rotuloDaCarga } from '../../render/rotulo-da-carga';
import tema from '../../../data/theme-sertao.json';
import type { FrameContext, LayerDependencies, RenderLayer } from './contracts';

/** Presentation measurements only (tiles); not capacities or economic rules. */
const SIZE = { block: 0.14, step: 0.17, cargoHeight: 0.62, labelHeight: 1.15, font: 22, padding: 8 };
const colors: Readonly<Record<string, string>> = tema.pilhas;

/** Canvas-backed world labels: no new DOM, input, or substitute UI. Owns its texture. */
export class WorldLabel {
  readonly object: T.Sprite;
  private readonly texture: T.CanvasTexture;
  private readonly canvas = document.createElement('canvas');
  private text = '';
  private width = 1;
  private height = 1;
  constructor() {
    this.texture = new T.CanvasTexture(this.canvas);
    this.texture.colorSpace = T.SRGBColorSpace;
    this.object = new T.Sprite(new T.SpriteMaterial({ map: this.texture, depthTest: false, depthWrite: false }));
    this.object.renderOrder = 20;
  }
  setText(text: string): void {
    if (text === this.text) return;
    this.text = text;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('World label requires Canvas2D');
    ctx.font = `${SIZE.font}px sans-serif`;
    const lines = text.split('\n');
    const width = Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width)) + 2 * SIZE.padding);
    const height = lines.length * (SIZE.font + SIZE.padding) + SIZE.padding;
    // GPU storage is immutable in size: a resized canvas uploaded into the old texture overflows it
    // (GL_INVALID_VALUE glCopySubTextureCHROMIUM). Dispose so the next upload reallocates.
    if (width !== this.width || height !== this.height) this.texture.dispose();
    this.width = width; this.height = height;
    this.canvas.width = this.width; this.canvas.height = this.height;
    ctx.fillStyle = tema.paleta.madeira; ctx.fillRect(0, 0, this.width, this.height);
    ctx.font = `${SIZE.font}px sans-serif`; ctx.fillStyle = tema.paleta.cal;
    lines.forEach((line, i) => ctx.fillText(line, SIZE.padding, SIZE.font + i * (SIZE.font + SIZE.padding)));
    this.texture.needsUpdate = true;
    this.object.userData.text = text;
  }
  draw(context: FrameContext): void {
    const p = this.object.position;
    const projected = p.clone().project(context.camera);
    this.object.visible = context.vision.visible(Math.floor(p.x), Math.floor(p.z))
      && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && Math.abs(projected.z) <= 1;
    // Fixed CSS-pixel readability through the orthographic camera's zoom.
    const unitsPerPixel = (context.camera.top - context.camera.bottom) / context.camera.zoom / context.viewport.height;
    this.object.scale.set(this.width * unitsPerPixel / 2, this.height * unitsPerPixel / 2, 1);
  }
  dispose(): void { this.object.removeFromParent(); this.object.material.dispose(); this.texture.dispose(); }
}

interface CargoVisual { readonly group: T.Group; readonly label: WorldLabel; readonly goods: string }

/** Semantic geometry is an EXPLICIT temporary proxy, not converted 3D art. */
export function createCargoLayer({ scene }: LayerDependencies): RenderLayer {
  const root = new T.Group(); root.name = 'mig-cargo'; scene.add(root);
  const box = new T.BoxGeometry(SIZE.block, SIZE.block, SIZE.block);
  const plank = new T.BoxGeometry(SIZE.block * 2.8, SIZE.block / 2, SIZE.block);
  const trunk = new T.CylinderGeometry(SIZE.block / 2, SIZE.block / 2, SIZE.block * 2.8, 8).rotateZ(Math.PI / 2);
  const materials = new Map<string, T.MeshStandardMaterial>();
  const carried = new Map<string, CargoVisual>();
  const piles = new Map<string, CargoVisual>();
  let current: GameState | null = null;
  let previous: GameState | null = null;
  let disposed = false;
  function make(goods: string, quantity: number): CargoVisual {
    let material = materials.get(goods);
    if (!material) { material = new T.MeshStandardMaterial({ color: colors[goods] ?? tema.paleta.algodaoCru, roughness: 1 }); materials.set(goods, material); }
    const group = new T.Group();
    group.userData = { commodity: goods, quantity, placeholder: true, classification: 'semantic-proxy-not-migrated-art' };
    const geometry = goods === 'tree_trunk' ? trunk : goods === 'timber' ? plank : box;
    for (const [x, y] of posicoesNaPilha(Math.min(quantity, TETO_DA_PILHA))) {
      const mesh = new T.Mesh(geometry, material); mesh.position.set(x * SIZE.step, -y * SIZE.step, 0); group.add(mesh);
    }
    const label = new WorldLabel(); label.setText(`${rotuloDaCarga(goods)} ×${quantity}`);
    root.add(group, label.object);
    return { group, label, goods };
  }
  function remove(visual: CargoVisual): void { visual.group.removeFromParent(); visual.label.dispose(); }
  function reset(): void {
    for (const v of [...carried.values(), ...piles.values()]) remove(v);
    carried.clear(); piles.clear(); current = previous = null;
  }
  return {
    sync(before, state) {
      if (disposed || (before !== null && state === current)) return;
      if (before === null || (current && state.tick < current.tick)) reset();
      previous = before; current = state;
      const seen = new Set<string>();
      for (const id of state.unidades.ordem) {
        const u = state.unidades.porId[id]; const goods = u?.fsmData.carga;
        if (!u || !goods) continue;
        seen.add(id); const old = carried.get(id);
        if (!old || old.goods !== goods) { if (old) remove(old); carried.set(id, make(goods, 1)); }
      }
      for (const [id, v] of carried) if (!seen.has(id)) { remove(v); carried.delete(id); }
      const seenPiles = new Set<string>();
      for (const id of state.predios.ordem) {
        const p = state.predios.porId[id]; if (!p || p.estado !== 'completo') continue;
        const panel = painelDoPredio(state, id); const def = gameData.predios.find(d => d.id === p.tipo);
        if (!panel?.estoque || !def) continue;
        for (const drawer of ['entrada', 'saida'] as const) {
          const items = panel.estoque[drawer];
          items.forEach((item, i) => {
            const key = `${id}:${drawer}:${item.mercadoria}`; seenPiles.add(key);
            let v = piles.get(key);
            if (!v || v.group.userData.quantity !== item.quantidade) { if (v) remove(v); v = make(item.mercadoria, item.quantidade); piles.set(key, v); }
            const x = p.gx + (drawer === 'entrada' ? 0.25 : 0.75) * (def.tamanho[0] ?? 1);
            const z = p.gy + (def.tamanho[1] ?? 1) + 0.15 + i * 0.45;
            v.group.userData.side = p.lado;
            v.label.object.userData.side = p.lado;
            v.group.position.set(x, SIZE.block / 2, z);
            v.label.setText(`${drawer === 'entrada' ? tema.painelPredio.entrada : tema.painelPredio.saida}: ${rotuloDaCarga(item.mercadoria)} ×${item.quantidade}`);
            v.label.object.position.set(x, 0.45, z);
          });
        }
      }
      for (const [id, v] of piles) if (!seenPiles.has(id)) { remove(v); piles.delete(id); }
    },
    draw(context) {
      if (!current || disposed) return;
      for (const [id, v] of carried) {
        const u = current.unidades.porId[id]; if (!u) continue;
        const p = posicaoDaUnidade(current, u); const old = previous?.unidades.porId[id];
        const a = previous && old ? posicaoDaUnidade(previous, old) : p;
        const alpha = Math.max(0, Math.min(1, context.alpha)); const offset = deslocamentoDaUnidade(id, 1, 1);
        const x = a.gx + (p.gx - a.gx) * alpha + 0.5 + offset.x;
        const z = a.gy + (p.gy - a.gy) * alpha + 0.5 + offset.y;
        v.group.position.set(x, SIZE.cargoHeight, z); v.label.object.position.set(x, SIZE.labelHeight, z);
        v.group.visible = context.vision.visible(u.gx, u.gy); v.label.draw(context);
        v.label.object.visible &&= v.group.visible;
      }
      for (const v of piles.values()) {
        v.group.visible = v.group.userData.side === context.vision.side && context.vision.visible(Math.floor(v.group.position.x), Math.floor(v.group.position.z));
        v.label.draw(context); v.label.object.visible &&= v.group.visible;
      }
    },
    reset,
    dispose() { if (disposed) return; reset(); root.removeFromParent(); box.dispose(); plank.dispose(); trunk.dispose(); for (const m of materials.values()) m.dispose(); materials.clear(); disposed = true; },
  };
}
