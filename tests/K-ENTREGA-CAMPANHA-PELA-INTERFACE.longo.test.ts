/**
 * K-ENTREGA-CAMPANHA-PELA-INTERFACE (BUILD_PLAN.md, aceite 6) — as estrategias que a pagina joga com o mouse, jogadas aqui direto no `step`.
 * Cada fase se vence com o plano dela, e a vila das fases com economia e de verdade: planta, rua, roca, escola, encomenda e quartel, com o
 * estoque que a fase da. E cada fase se perde pelo jeito natural de perder nela.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { step } from '../src/sim/tick';
import { motivoDaDerrota } from '../src/sim/systems/fase';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { criarEstrategia, PLANOS } from './helpers/estrategias-da-campanha';
import { gravarEvidencia } from './helpers/evidence';

/** So para o caso travar: a fase mais comprida se decide bem antes. */
const TETO_DE_PASSOS = 40_000;
const TEMPO = 600_000;
const FASES = Object.keys(PLANOS);
const evidencia: Record<string, unknown> = {};

function jogarAteOFim(fase: string, quer: 'vencer' | 'perder') {
  const dados = dadosDaFase(fase);
  let s = criarFase(fase, dados);
  const estrategia = criarEstrategia(fase, quer, dados);
  const ordens: Record<string, number> = {}; const recusas: Record<string, number> = {};
  while (s.partida === undefined && s.tick < TETO_DE_PASSOS) {
    const cmds = estrategia.ordens(s);
    for (const c of cmds) ordens[c.type] = (ordens[c.type] ?? 0) + 1;
    s = step(s, cmds, dados);
    for (const e of s.events) if (e.type === 'command-rejected') { const k = `${e.command}:${e.motivo}`; recusas[k] = (recusas[k] ?? 0) + 1; }
  }
  return { fim: s.partida?.fim ?? 'em-curso', tick: s.tick, motivo: motivoDaDerrota(s, dados)?.tipo ?? null, ordens, recusas, hash: hashDoEstado(s) };
}

describe('K-ENTREGA-CAMPANHA-PELA-INTERFACE — sem tela', () => {
  afterAll(() => { gravarEvidencia('K-ENTREGA-CAMPANHA-SEM-TELA', evidencia); });

  it('ha um plano para cada uma das dez fases', () => { expect(FASES).toHaveLength(10); });

  it.each(FASES)('%s se vence com o plano dela', (fase) => {
    const r = jogarAteOFim(fase, 'vencer');
    evidencia[`${fase}:vencer`] = r;
    expect(r.fim, JSON.stringify(r)).toBe('vitoria');
    if ('robo' in PLANOS[fase]!.vencer) return;
    // a vila e feita com as ordens de quem joga
    for (const ordem of ['PlaceBlueprint', 'PlaceRoad', 'EnqueueTraining']) expect(r.ordens[ordem] ?? 0, `${fase}: ${ordem}`).toBeGreaterThan(0);
  }, TEMPO);

  it.each(FASES)('%s se perde pelo jeito natural de perder nela, com o motivo dito', (fase) => {
    const r = jogarAteOFim(fase, 'perder');
    evidencia[`${fase}:perder`] = r;
    expect(r.fim, JSON.stringify(r)).toBe('derrota');
    expect(r.motivo, fase).not.toBeNull();
  }, TEMPO);
});
