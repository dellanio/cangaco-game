import * as T from 'three';
import type { GameEvent, GameState, Unidade } from '../../sim/state';
import { gameData } from '../../sim/data';
import { posicaoDaUnidade } from '../../sim/selectors';
import { classeDaUnidade, fracaoDeCondicao } from '../../sim/condicao';
import { hpDaUnidade, hpMaximoDoTipo } from '../../sim/vida';
import { unidadesInvisiveis } from '../../render/visibilidade';
import { deslocamentoDaUnidade } from '../../render/grid';
import { corDoBando } from '../../render/cor-do-bando';
import { desenhoDoPadre } from '../../render/padre-visual';
import padreStyle from '../../../data/padre-visual.json';
import type { LayerDependencies, RenderLayer } from './contracts';

/** Presentation dimensions only, in grid units. No gameplay numbers or model recolor. */
export const COMBAT_STYLE = Object.freeze({
  radius: 0.32, stroke: 0.025, floor: 0.045, labelHeight: 1.15,
  labelWidth: 2.4, labelScale: 0.36, textSize: 22, canvasWidth: 768, canvasHeight: 96,
  effectTicks: padreStyle.clarao.duracaoTicks,
  accent: padreStyle.aura.cor, hit: padreStyle.clarao.cor,
});
export const MISSING_COMBAT_CLIPS = Object.freeze(['attack', 'death'] as const);
export interface CombatOptions {
  /** Observe, do not dispatch commands. Called for ALL events, including noncombat. */
  readonly onEvent?: (event: GameEvent, tick: number) => void;
}

/** Same fractional grid position and stable offset as the original unit renderer. */
export function combatPosition(state: GameState, previous: GameState | null, u: Unidade, alpha: number): T.Vector3 {
  const b = posicaoDaUnidade(state, u), old = previous?.unidades.porId[u.id];
  const a = old && previous?.tick === state.tick - 1 ? posicaoDaUnidade(previous, old) : b;
  const f = T.MathUtils.clamp(alpha, 0, 1), offset = deslocamentoDaUnidade(u.id, 1, 1);
  return new T.Vector3(a.gx + (b.gx - a.gx) * f + 0.5 + offset.x, 0, a.gy + (b.gy - a.gy) * f + 0.5 + offset.y);
}

/** These objects are never candidates for unit picking. Own materials/geometry only. */
export function feedbackRing(color: string, radius: number = COMBAT_STYLE.radius): T.Mesh<T.RingGeometry, T.MeshBasicMaterial> {
  const ring = new T.Mesh(new T.RingGeometry(Math.max(0, radius - COMBAT_STYLE.stroke), radius, 40),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = COMBAT_STYLE.floor;
  ring.raycast = () => {};
  return ring;
}
export function releaseFeedback(root: T.Object3D): void {
  root.removeFromParent();
  root.traverse(object => {
    if (object instanceof T.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; for (const material of materials) material.dispose(); }
    if (object instanceof T.Sprite) { object.material.map?.dispose(); object.material.dispose(); }
    if (object instanceof T.Line) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; for (const material of materials) material.dispose(); }
  });
}
function caption() {
  const canvas = document.createElement('canvas'); canvas.width = COMBAT_STYLE.canvasWidth; canvas.height = COMBAT_STYLE.canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Combat feedback requires Canvas2D');
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, depthWrite: false }));
  sprite.scale.set(COMBAT_STYLE.labelWidth, COMBAT_STYLE.labelScale, 1); sprite.position.y = COMBAT_STYLE.labelHeight; sprite.raycast = () => {};
  let last = '';
  return { sprite, set(text: string, color: string) {
    if (last === text + color) return; last = text + color;
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.font = `bold ${COMBAT_STYLE.textSize}px sans-serif`; ctx.textAlign = 'center';
    ctx.strokeStyle = '#1a1510'; ctx.lineWidth = 5; ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = color; ctx.fillText(text, canvas.width / 2, canvas.height / 2); texture.needsUpdate = true;
  } };
}

export function createCombatLayer({ scene }: LayerDependencies, options: CombatOptions = {}) {
  const root = new T.Group(); root.name = 'mig-combat-feedback'; root.userData.missingClips = MISSING_COMBAT_CLIPS; scene.add(root);
  const live = new Map<string, { group: T.Group; ring: ReturnType<typeof feedbackRing>; arrow: T.Mesh; label: ReturnType<typeof caption> }>();
  const pulses: { group: T.Group; tick: number; gx: number; gy: number }[] = [];
  const padre = new T.Group(); root.add(padre);
  let state: GameState | null = null, before: GameState | null = null;
  let consumed = 0, disposed = false;
  const counts: Partial<Record<GameEvent['type'], number>> = {};
  function reset() {
    for (const v of live.values()) releaseFeedback(v.group); live.clear();
    for (const p of pulses) releaseFeedback(p.group); pulses.length = 0;
    for (const child of [...padre.children]) releaseFeedback(child); padre.userData.tick = null;
    state = before = null; consumed = 0; for (const k of Object.keys(counts)) delete counts[k as GameEvent['type']];
  }
  function pulse(s: GameState, previous: GameState, id: string, color: string) {
    const u = s.unidades.porId[id] ?? previous.unidades.porId[id];
    const b = s.predios.porId[id] ?? previous.predios.porId[id];
    if (!u && !b) return;
    if (u && unidadesInvisiveis(s.unidades.porId[id] ? s : previous).has(id)) return;
    const p = u ? combatPosition(s.unidades.porId[id] ? s : previous, null, u, 1) : new T.Vector3(b!.gx + 0.5, 0, b!.gy + 0.5);
    const group = new T.Group(); group.position.copy(p); group.add(feedbackRing(color)); root.add(group);
    pulses.push({ group, tick: s.tick, gx: u?.gx ?? b!.gx, gy: u?.gy ?? b!.gy });
  }
  const layer: RenderLayer = {
    sync(previous, current) {
      if (disposed || current === state) return;
      const consecutive = previous !== null && previous === state && current.tick === previous.tick + 1;
      if (!consecutive) reset();
      before = consecutive ? previous : null; state = current;
      const hidden = unidadesInvisiveis(current);
      for (const [id, v] of live) if (!current.unidades.porId[id] || hidden.has(id) || classeDaUnidade(current.unidades.porId[id]!.tipo) !== 'militar') { releaseFeedback(v.group); live.delete(id); }
      for (const id of current.unidades.ordem) {
        const u = current.unidades.porId[id]; if (!u || hidden.has(id) || classeDaUnidade(u.tipo) !== 'militar') continue;
        let v = live.get(id);
        if (!v) {
          const group = new T.Group(), ring = feedbackRing(corDoBando(u.lado)), label = caption();
          const arrow = new T.Mesh(new T.ConeGeometry(COMBAT_STYLE.stroke * 2, COMBAT_STYLE.radius / 2, 3), new T.MeshBasicMaterial({ color: corDoBando(u.lado) }));
          arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, COMBAT_STYLE.floor, -COMBAT_STYLE.radius); arrow.raycast = () => {};
          group.add(ring, arrow, label.sprite); root.add(group); v = { group, ring, arrow, label }; live.set(id, v);
        }
        const hp = hpDaUnidade(u), max = hpMaximoDoTipo(u.tipo);
        v.group.userData = { id, side: u.lado, fsm: u.fsm, condition: fracaoDeCondicao(u), hp, maxHp: max, foodRequested: u.pedidoDeComida === true, target: u.fsmData.alvoTile ?? null, direction: u.direcao ?? 4, missingClips: MISSING_COMBAT_CLIPS };
        v.ring.material.color.set(corDoBando(u.lado)); (v.arrow.material as T.MeshBasicMaterial).color.set(corDoBando(u.lado));
        const food = u.pedidoDeComida ? ' • refeição pedida' : '';
        v.label.set(`${hp ?? '—'}/${max ?? '—'} • condição ${Math.round(fracaoDeCondicao(u) * 100)}% • ${u.fsm}${food}`, corDoBando(u.lado));
      }
      if (consecutive) for (const event of current.events) {
        consumed++; counts[event.type] = (counts[event.type] ?? 0) + 1; options.onEvent?.(event, current.tick);
        switch (event.type) {
          case 'unit-struck': pulse(current, previous, event.alvo, event.acertou ? COMBAT_STYLE.hit : COMBAT_STYLE.accent); break;
          case 'building-attacked': pulse(current, previous, event.predio, COMBAT_STYLE.hit); break;
          case 'unit-converted': pulse(current, previous, event.unidade, padreStyle.clarao.cor); break;
          case 'unit-fed': case 'unit-trained': pulse(current, previous, event.unidade, COMBAT_STYLE.accent); break;
          // Original DOM owns text, peace rejection, training panels and match end. No duplicate HUD.
          default: break;
        }
      }
      for (let i = pulses.length - 1; i >= 0; i--) if (current.tick - pulses[i]!.tick >= COMBAT_STYLE.effectTicks) { releaseFeedback(pulses[i]!.group); pulses.splice(i, 1); }
    },
    draw(context) {
      if (!state || disposed) return;
      const selected = new Set(context.selection);
      for (const [id, v] of live) {
        const u = state.unidades.porId[id]!; v.group.position.copy(combatPosition(state, before, u, context.alpha));
        v.group.visible = context.vision.visible(u.gx, u.gy);
        v.ring.visible = selected.has(id); v.label.sprite.visible = selected.has(id) || u.pedidoDeComida === true || u.fsm !== 'ocioso';
        const next = u.fsmData.caminho?.[0];
        v.arrow.rotation.z = next ? -Math.atan2(next.gx - u.gx, -(next.gy - u.gy)) : -(u.direcao ?? 4) * Math.PI / 4;
      }
      for (const p of pulses) { p.group.visible = context.vision.visible(p.gx, p.gy); p.group.scale.setScalar(1 + (state.tick - p.tick + context.alpha) / COMBAT_STYLE.effectTicks); }
      // Cache priest feedback by tick; no GPU-resource allocation in the rAF hot path.
      const visual = desenhoDoPadre(state, gameData.combate.padre.raioDaBencao_tiles, state.tick + context.alpha, padreStyle);
      if (padre.userData.tick !== state.tick) {
        for (const child of [...padre.children]) releaseFeedback(child);
        padre.userData.tick = state.tick;
        for (const a of visual.aneis) {
          const ring = feedbackRing(padreStyle.aura.cor, a.raio); ring.position.set(a.gx + 0.5, COMBAT_STYLE.floor, a.gy + 0.5); ring.userData = { kind: 'aura', id: a.padre, gx: a.gx, gy: a.gy }; padre.add(ring);
        }
        for (const f of visual.fachos) {
          const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(f.de.gx + 0.5, 0.6, f.de.gy + 0.5), new T.Vector3(f.para.gx + 0.5, 0.6, f.para.gy + 0.5)]), new T.LineBasicMaterial({ color: padreStyle.facho.cor, transparent: true }));
          line.userData = { kind: 'beam', id: f.padre, gx: f.de.gx, gy: f.de.gy, tx: f.para.gx, ty: f.para.gy }; line.raycast = () => {}; padre.add(line);
        }
      }
      for (const object of padre.children) {
        const d = object.userData;
        object.visible = context.vision.side === 0 && context.vision.visible(d.gx, d.gy) && (d.kind !== 'beam' || context.vision.visible(d.tx, d.ty));
        if (object instanceof T.Mesh) object.material.opacity = visual.aneis.find(a => a.padre === d.id)?.alfa ?? 0;
        if (object instanceof T.Line) object.material.opacity = visual.fachos.find(f => f.padre === d.id)?.alfa ?? 0;
      }
    },
    reset,
    dispose() { if (disposed) return; reset(); root.removeFromParent(); disposed = true; },
  };
  return Object.assign(layer, { root, snapshot: () => ({ tick: state?.tick ?? null, consumed, counts: { ...counts }, units: [...live.values()].map(v => ({ ...v.group.userData, visible: v.group.visible })), effects: pulses.length, missingClips: MISSING_COMBAT_CLIPS }) });
}
