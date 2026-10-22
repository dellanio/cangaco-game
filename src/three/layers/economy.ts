import * as T from 'three';
import type { GameEvent, GameState } from '../../sim/state';
import { painelDoPredio, posicaoDaUnidade } from '../../sim/selectors';
import { gameData } from '../../sim/data';
import { rotuloDaCarga } from '../../render/rotulo-da-carga';
import { rotuloDoAlcance } from '../../render/rotulo-de-alcance';
import tema from '../../../data/theme-sertao.json';
import type { LayerDependencies, RenderLayer } from './contracts';
import { WorldLabel } from './cargo';

/** Visual lifetime, in simulation ticks; does not change production or game time. */
const FEEDBACK_TICKS = 30;
const MAX_FEEDBACK = 128;
const names: Readonly<Record<string, { readonly nome: string }>> = { ...tema.civis, ...tema.militares, ...tema.mercenarios };
const states: Readonly<Record<string, string>> = {
  trabalhando: 'Trabalhando', colhendo: 'Colhendo', esperando_insumo: 'Esperando insumo',
  saida_cheia: 'Saída cheia', ocioso: 'Ocioso', indo_comer: 'Indo comer', comendo: 'Comendo',
  semeando: 'Semeando', plantando: 'Plantando', descansando: 'Descansando',
};
interface Feedback { readonly label: WorldLabel; readonly until: number; readonly side: number }

/** Only formats authoritative selector/FSM output; never predicts recipe availability. */
export function economicBuildingText(state: GameState, id: string): string | null {
  const panel = painelDoPredio(state, id);
  const building = state.predios.porId[id];
  if (!panel || !building || panel.estado !== 'completo') return null;
  const lines: string[] = [];
  if (panel.pedeTrabalhador) {
    const worker = panel.ocupante ? state.unidades.porId[panel.ocupante.unidade] : undefined;
    lines.push(worker ? `${names[worker.tipo]?.nome ?? worker.tipo} · ${states[worker.fsm] ?? worker.fsm.replaceAll('_', ' ')}` : tema.painelPredio.semTrabalhador);
  }
  if (panel.pausado) lines.push(tema.painelPredio.pausado);
  if (panel.colheita) lines.push(rotuloDoAlcance(panel.colheita.recurso, panel.colheita.tiles, panel.colheita.unidades));
  if (panel.encomenda) lines.push(panel.encomenda.emCurso
    ? `${tema.painelPredio.encomendaEmCurso}: ${rotuloDaCarga(panel.encomenda.emCurso)}`
    : `${tema.painelPredio.encomenda}: ${panel.encomenda.saidas.map(s => `${rotuloDaCarga(s.mercadoria)} ${s.falta}`).join(' · ')}`);
  if (panel.acude) lines.push(`${tema.painelPredio.aguaDoAcude}: ${panel.acude.agua}/${panel.acude.capacidade}`);
  if (panel.irrigada) lines.push(tema.painelPredio.irrigada);
  return lines.length ? lines.join('\n') : null;
}

function eventText(event: GameEvent): { target: string; unit: boolean; text: string } | null {
  switch (event.type) {
    case 'goods-produced': return { target: event.predio, unit: false, text: `+${event.quantidade} ${rotuloDaCarga(event.mercadoria)}` };
    case 'task-completed': return { target: event.destino, unit: false, text: `${tema.painelPredio.entrada}: +1 ${rotuloDaCarga(event.mercadoria)}` };
    case 'cargo-returned': return { target: event.armazem, unit: false, text: `↩ ${rotuloDaCarga(event.mercadoria)}` };
    case 'unit-fed': return { target: event.unidade, unit: true, text: `✓ ${rotuloDaCarga(event.mercadoria)}` };
    case 'building-occupied': return { target: event.predio, unit: false, text: `${tema.painelPredio.ocupante}: ${names[event.tipo]?.nome ?? event.tipo}` };
    case 'production-order-completed': return { target: event.predio, unit: false, text: tema.painelPredio.feiraCumprida };
    default: return null;
  }
}

export function createEconomyLayer({ scene }: LayerDependencies): RenderLayer {
  const root = new T.Group(); root.name = 'mig-economy'; scene.add(root);
  const buildings = new Map<string, WorldLabel>();
  const feedback: Feedback[] = [];
  let current: GameState | null = null;
  let consumedTick: number | null = null;
  let disposed = false;
  function clearFeedback(): void { for (const f of feedback) f.label.dispose(); feedback.length = 0; }
  function reset(): void {
    for (const label of buildings.values()) label.dispose(); buildings.clear(); clearFeedback();
    current = null; consumedTick = null; root.userData.consumedEvents = 0;
  }
  return {
    sync(previous, state) {
      if (disposed || (previous !== null && state === current)) return;
      const replacement = previous === null || (current !== null && state.tick < current.tick);
      if (replacement) reset();
      current = state;
      for (let i = feedback.length - 1; i >= 0; i--) if (feedback[i]!.until < state.tick) { feedback[i]!.label.dispose(); feedback.splice(i, 1); }
      const seen = new Set<string>();
      for (const id of state.predios.ordem) {
        const p = state.predios.porId[id]; if (!p) continue;
        const text = economicBuildingText(state, id); if (!text) continue;
        const def = gameData.predios.find(d => d.id === p.tipo); if (!def) continue;
        seen.add(id); let label = buildings.get(id);
        if (!label) { label = new WorldLabel(); buildings.set(id, label); root.add(label.object); }
        label.setText(text); label.object.position.set(p.gx + (def.tamanho[0] ?? 1) / 2, 2, p.gy + (def.tamanho[1] ?? 1) / 2);
        label.object.userData.building = id;
      }
      for (const [id, label] of buildings) if (!seen.has(id)) { label.dispose(); buildings.delete(id); }
      // Snapshots (load/new game) hydrate visuals but never replay historical events.
      // Multiple notifications at one tick cannot play the same event twice.
      if (!replacement && consumedTick !== state.tick) for (const event of state.events) {
        const message = eventText(event); if (!message) continue;
        const entity = message.unit ? state.unidades.porId[message.target] : state.predios.porId[message.target];
        if (!entity) continue; // road completion is owned by the construction layer
        const def = message.unit ? undefined : gameData.predios.find(d => d.id === entity.tipo);
        const unit = message.unit ? state.unidades.porId[message.target] : undefined;
        const p = unit ? posicaoDaUnidade(state, unit) : entity;
        const label = new WorldLabel(); label.setText(message.text);
        label.object.position.set(p.gx + (def?.tamanho[0] ?? 1) / 2, 2.8 + feedback.filter(f => f.label.object.userData.target === message.target).length * 0.3, p.gy + (def?.tamanho[1] ?? 1) / 2);
        label.object.userData.target = message.target; label.object.userData.tick = state.tick;
        root.add(label.object); feedback.push({ label, until: state.tick + FEEDBACK_TICKS, side: entity.lado });
        root.userData.consumedEvents = (root.userData.consumedEvents as number ?? 0) + 1;
        if (feedback.length > MAX_FEEDBACK) feedback.shift()!.label.dispose();
      }
      consumedTick = state.tick;
    },
    draw(context) {
      if (!current || disposed) return;
      for (const [id, label] of buildings) {
        label.draw(context);
        const p = current.predios.porId[id];
        // Enemy stock/occupation is private even when a building is visible.
        label.object.visible &&= p?.lado === context.vision.side;
      }
      for (const f of feedback) { f.label.draw(context); f.label.object.visible &&= f.side === context.vision.side; }
    },
    reset,
    dispose() { if (disposed) return; reset(); root.removeFromParent(); disposed = true; },
  };
}
