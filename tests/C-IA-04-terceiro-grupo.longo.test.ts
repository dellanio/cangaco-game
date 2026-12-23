/**
 * C-IA-04 — o terceiro grupo da IA, ANDAIME (plano em
 * docs/planos/2026-09-29-C-IA-04-terceiro-grupo-andaime.md). Sai quando a C-IA-02 (economia
 * da IA) der a IA uma sobra vinda da reposicao. Aceite: depois da paz, a IA ataca a vila do
 * jogador na partida headless, sem ordem nenhuma do jogador.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { LADO_DA_IA, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, Predio, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { criarEscaramuca } from '../src/sim/cenario';
import { classeDaUnidade } from '../src/sim/condicao';
import { gravarEvidencia } from './helpers/evidence';
import { umaVez } from './helpers/uma-vez';

const SEMENTE = gameData.economia.estadoInicial.semente;
const AT = gameData.escaramuca.atacantes;
/** Depois da paz: a marcha de ~45 tiles e o primeiro golpe, com folga para o caso travar. */
const TICKS_DEPOIS_DA_PAZ = 3000;

const foraDasPosicoes = (s: GameState): string[] => {
  const membros = new Set(Object.values(s.ia ?? {}).flatMap((ia) => ia.posicoes.flatMap((p) => p.membros)));
  return s.unidades.ordem.filter((id) => {
    const u = s.unidades.porId[id];
    return u !== undefined && u.lado === LADO_DA_IA && classeDaUnidade(u.tipo, gameData) === 'militar' && !membros.has(id);
  });
};
const prediosDoJogador = (s: GameState): Predio[] =>
  s.predios.ordem.map((id) => s.predios.porId[id] as Predio).filter((p) => p.lado === LADO_DO_JOGADOR);

describe('C-IA-04 — o terceiro grupo da IA (andaime)', () => {
  const s0 = criarEscaramuca(SEMENTE);
  const atacantes = foraDasPosicoes(s0);

  it('nasce com o grupo do dado fora das posicoes, ocioso, sem pisar em ninguem', () => {
    expect(AT.quantidade).toBe(9);
    expect(atacantes).toHaveLength(AT.quantidade);
    expect(atacantes.every((id) => s0.unidades.porId[id]?.fsm === 'ocioso' && s0.unidades.porId[id]?.tipo === AT.tipo)).toBe(true);
    const tiles = s0.unidades.ordem.map((id) => s0.unidades.porId[id]).filter((u) => u !== undefined).map((u) => `${u.gx},${u.gy}`);
    expect(new Set(tiles).size).toBe(tiles.length);
  });

  // K-IA-ATAQUE-EM-FORMACAO: antes os nove passavam ao lado da tropa do jogador, sem um golpe, e queimavam o armazem. Agora quem tem
  // tropa inimiga perto da frente luta com ela primeiro. Os dois finais ficam provados: com a tropa em casa ha briga na vila; com a vila
  // sem tropa, a IA chega e bate no predio, como o aceite pede
  const fimDaPaz = s0.pazAteTick as number;
  /** A paz inteira, ate o ultimo passo dela: os dois casos de cada cenario partem daqui. */
  const pazAte = (semTropa: boolean): (() => GameState) => umaVez(() => {
    const fora = (id: string): boolean => semTropa && s0.unidades.porId[id]?.lado === LADO_DO_JOGADOR && classeDaUnidade(s0.unidades.porId[id]?.tipo ?? '', gameData) === 'militar';
    const ordem = s0.unidades.ordem.filter((id) => !fora(id));
    let s: GameState = { ...s0, unidades: { ordem, porId: Object.fromEntries(ordem.map((id) => [id, s0.unidades.porId[id] as Unidade])) } };
    while (s.tick < fimDaPaz - 1) s = step(s, [], gameData);
    return s;
  });
  const comTropaNoFimDaPaz = pazAte(false);
  const semTropaNoFimDaPaz = pazAte(true);

  it.each([['com a tropa do jogador em casa', comTropaNoFimDaPaz], ['com a vila sem tropa', semTropaNoFimDaPaz]] as const)('em paz ninguem sai: %s', (_nome, noFimDaPaz) => {
    const s = noFimDaPaz();
    expect(s.tick).toBe(fimDaPaz - 1);
    expect(atacantes.every((id) => s.unidades.porId[id]?.fsm === 'ocioso')).toBe(true);
  }, 20_000);

  it.each([['com a tropa do jogador em casa', false], ['com a vila sem tropa', true]] as const)('em paz ninguem sai; no fim da paz os 9 vao atacar; e a IA chega a bater na vila do jogador: %s', (_nome, semTropa) => {
    let s = semTropa ? semTropaNoFimDaPaz() : comTropaNoFimDaPaz();
    expect(atacantes.every((id) => s.unidades.porId[id]?.fsm === 'ocioso')).toBe(true);

    s = step(step(s, [], gameData), [], gameData);
    // K-IA-ATAQUE-EM-FORMACAO: a tropa sai junta, em formacao, para o lugar de se reunir; o predio e o do ataque
    const ataques = s.grupos?.ataques ?? [];
    expect(ataques).toHaveLength(1);
    const noAtaque = (s.grupos?.lista ?? []).filter((g) => ataques[0]?.bandos.includes(g.id)).flatMap((g) => g.membros);
    expect([...noAtaque].sort()).toEqual([...atacantes].sort());
    expect(atacantes.every((id) => s.unidades.porId[id]?.fsm === 'marchando')).toBe(true);
    const alvo = ataques[0]?.predio;
    const doJogador = new Set(prediosDoJogador(s0).map((p) => p.id));
    expect(doJogador.has(alvo as string)).toBe(true);
    const tickDoAtaque = s.tick;

    const hp0 = new Map(prediosDoJogador(s0).map((p) => [p.id, p.hp]));
    let tickDoGolpe: number | null = null;
    let golpesNaTropa = 0;
    let baixasDoJogador = 0;
    for (let t = 0; t < TICKS_DEPOIS_DA_PAZ && tickDoGolpe === null; t++) {
      s = step(s, [], gameData);
      if (prediosDoJogador(s).some((p) => p.hp < (hp0.get(p.id) ?? p.hp))) tickDoGolpe = s.tick;
      golpesNaTropa += s.events.filter((e) => e.type === 'unit-struck' && atacantes.includes(e.atacante)).length;
      baixasDoJogador += s.events.filter((e) => e.type === 'unit-killed' && e.lado === LADO_DO_JOGADOR).length;
    }
    if (semTropa) expect(tickDoGolpe, 'a IA deveria chegar e bater num predio do jogador').not.toBeNull();
    else {
      expect(golpesNaTropa, 'a tropa da IA deveria lutar na vila').toBeGreaterThan(9);
      expect(baixasDoJogador).toBeGreaterThan(0);
    }
    gravarEvidencia(semTropa ? 'C-IA-04' : 'C-IA-04-com-a-tropa-em-casa', {
      golpesNaTropa, baixasDoJogador, fimDaPaz, tickDoAtaque, alvo, tickDoGolpe, ticksAteOGolpe: tickDoGolpe === null ? null : tickDoGolpe - tickDoAtaque });
  }, 20_000);
});
