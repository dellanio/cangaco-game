/**
 * C-TELA-04 — botao direito sobre um militar inimigo, com a tropa na mao, e `AttackUnit`
 * (plano em docs/planos/2026-09-29-C-TELA-04-atacar-unidade.md). A decisao e de
 * `ui/ordem-militar.ts`; a prova passa pelo `step` real da escaramuca depois da paz.
 */
import { describe, expect, it } from 'vitest';
import { ordemDoBotaoDireito } from '../src/ui/ordem-militar';

import { gameData } from '../src/sim/data';
import { LADO_DA_IA, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { criarEscaramuca } from '../src/sim/cenario';
import { FSM_INDO_LUTAR } from '../src/sim/systems/combate';
import { gravarEvidencia } from './helpers/evidence';
import { comOlheiro } from './helpers/vista';

const s0 = criarEscaramuca(gameData.economia.estadoInicial.semente);
const unidades = (s: GameState, f: (u: Unidade) => boolean): Unidade[] =>
  s.unidades.ordem.map((id) => s.unidades.porId[id] as Unidade).filter(f);
const tropa = unidades(s0, (u) => u.lado === LADO_DO_JOGADOR && u.tipo === gameData.escaramuca.tropaDoJogador.tipo).map((u) => u.id);
const inimigo = unidades(s0, (u) => u.lado === LADO_DA_IA && u.tipo === 'militia')[0] as Unidade;
/** A mesma partida, sem a paz: a ordem de ataque em paz e recusada (C-IA-03b), e aqui se
 *  prova o que a ordem FAZ, nao a cerca. F-COMBATE-ALVO-NA-VISTA: com um olheiro do jogador
 *  perto do inimigo, que nasceu longe da vila — sem vista, a ordem e recusada. */
const semPaz: GameState = comOlheiro({ ...s0, pazAteTick: 0 }, inimigo);
const tileDo = (u: Unidade) => ({ gx: u.gx, gy: u.gy });

describe('C-TELA-04 — atacar unidade pelo mouse', () => {
  it('militar inimigo sob o ponteiro: AttackUnit com a tropa inteira, e a sim a aceita', () => {
    const ordem = ordemDoBotaoDireito(semPaz, gameData, LADO_DO_JOGADOR, tropa, tileDo(inimigo), [inimigo.id]);
    expect(ordem.comandos).toEqual([{ type: 'AttackUnit', unidades: tropa, alvo: inimigo.id }]);
    expect(ordem.marcarDestino).toBeNull();
    const s1 = step(semPaz, ordem.comandos, gameData);
    expect(s1.events.filter((e) => e.type === 'command-rejected')).toEqual([]);
    const indo = tropa.filter((id) => s1.unidades.porId[id]?.fsm === FSM_INDO_LUTAR && s1.unidades.porId[id]?.fsmData.alvoUnidade === inimigo.id);
    expect(indo).toHaveLength(tropa.length);
    gravarEvidencia('C-TELA-04', { alvo: inimigo.id, tropa: tropa.length, indoLutar: indo.length });
  });

  it('a unidade vence o predio do tile, e o proprio soldado sob o ponteiro nao e alvo', () => {
    const quartel = s0.predios.ordem.map((id) => s0.predios.porId[id]!).find((p) => p.lado === LADO_DA_IA)!;
    const noPredio = { gx: quartel.gx, gy: quartel.gy };
    expect(ordemDoBotaoDireito(semPaz, gameData, LADO_DO_JOGADOR, tropa, noPredio, [inimigo.id]).comandos[0]?.type).toBe('AttackUnit');
    expect(ordemDoBotaoDireito(semPaz, gameData, LADO_DO_JOGADOR, tropa, noPredio, []).comandos[0]?.type).toBe('AttackBuilding');
    const meu = s0.unidades.porId[tropa[0] as string] as Unidade;
    const sobreOMeu = ordemDoBotaoDireito(semPaz, gameData, LADO_DO_JOGADOR, tropa, tileDo(meu), [meu.id]);
    expect(sobreOMeu.comandos).toEqual([{ type: 'MoveUnits', unidades: tropa, destino: tileDo(meu) }]);
    expect(sobreOMeu.marcarDestino).toEqual(tileDo(meu));
  });

  it('grupo com arqueiro: uma ordem so, a sim a aceita, e o arqueiro nao recebe marcha (K-COMBATE-ATIRAR-POR-ORDEM)', () => {
    const lider = s0.unidades.porId[tropa[0] as string] as Unidade;
    // no tile de um cabra que sai: assim ha caminho ate o inimigo
    const arqueiro: Unidade = { ...lider, id: 'arq1', tipo: 'bowman' };
    const { [lider.id]: _sai, ...outros } = semPaz.unidades.porId;
    void _sai;
    const comArqueiro: GameState = {
      ...semPaz,
      unidades: { porId: { ...outros, arq1: arqueiro }, ordem: [...semPaz.unidades.ordem.filter((id) => id !== lider.id), 'arq1'] },
    };
    const grupo = [...tropa.filter((id) => id !== lider.id), 'arq1'];
    const ordem = ordemDoBotaoDireito(comArqueiro, gameData, LADO_DO_JOGADOR, grupo, tileDo(inimigo), [inimigo.id]);
    expect(ordem).toEqual({ comandos: [{ type: 'AttackUnit', unidades: grupo, alvo: inimigo.id }], marcarDestino: null });
    const s1 = step(comArqueiro, ordem.comandos, gameData);
    expect(s1.events.filter((e) => e.type === 'command-rejected')).toEqual([]);
  });

  it('sem tropa na mao, nada', () => {
    expect(ordemDoBotaoDireito(semPaz, gameData, LADO_DO_JOGADOR, [], tileDo(inimigo), [inimigo.id]).comandos).toEqual([]);
  });
});
