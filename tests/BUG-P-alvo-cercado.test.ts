/**
 * BUG-P (o corpo a corpo trava indo atras de um alvo cercado): o alvo esta rodeado nos 8
 * tiles pelos colegas dele, nao ha tile livre encostado nele, e o atacante fica em
 * `indo_lutar` para sempre — com um inimigo ENCOSTADO nele, que ele nao ataca. Achado na
 * C-IA-03 (cenario de escaramuca): 1 cabra contra o bloco de 9 bodoqueiros, 10 000 ticks
 * parado. A C6 (revidar enquanto marcha) ja faz quem MARCHA revidar quem encosta (KaM
 * `CheckForEnemy`, KM_UnitWarrior.pas:664-702); faltava quem VAI LUTAR.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { createInitialState, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { condicaoCheiaDoTipo } from '../src/sim/condicao';

const IA = LADO_DO_JOGADOR + 1;
const u = (id: string, tipo: string, lado: number, gx: number, gy: number): Unidade =>
  ({ lado, id, tipo, gx, gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo), direcao: 6 } as Unidade);

describe('BUG-P — quem vai lutar revida o inimigo encostado', () => {
  it('o alvo cercado pelos colegas nao trava o atacante: ele luta com o que encosta, e o bloco cai', () => {
    const bloco: Unidade[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) bloco.push(u(`b${dx + 1}${dy + 1}`, 'bowman', IA, 60 + dx, 60 + dy));
    // I-MOVIMENTO-PEDREIRO-FORA-DO-LAJEDO (2026-10-13): a rocha passou a fechar o passo, e no mundo
    // transladado estas coordenadas absolutas caem num trecho com rocha. O assunto e o combate: sem recursos
    const s0 = { ...createInitialState(1), recursos: {} };
    const atacante = u('m', 'militia', LADO_DO_JOGADOR, 57, 60);
    let s: GameState = { ...s0, unidades: { porId: Object.fromEntries([atacante, ...bloco].map((x) => [x.id, x])), ordem: ['m', ...bloco.map((b) => b.id)] } };
    s = step(s, [{ type: 'AttackUnit', unidades: ['m'], alvo: 'b11' }], gameData);
    let lutou = -1;
    for (let t = 0; t < 400 && lutou < 0; t++) {
      s = step(s, [], gameData);
      if (s.unidades.porId['m']?.fsm === 'lutando') lutou = t;
    }
    expect(lutou, 'o atacante nunca chegou a lutar').toBeGreaterThanOrEqual(0);
    // e segue: com a ordem repetida sobre quem sobrou (o ocioso so revida o encostado, e a
    // regra de hoje), o bloco inteiro cai — o bodoqueiro nao luta encostado
    for (let t = 0; t < 3000 && bloco.some((b) => s.unidades.porId[b.id]); t++) {
      const vivo = bloco.find((b) => s.unidades.porId[b.id]);
      const ocioso = s.unidades.porId['m']?.fsm === 'ocioso';
      s = step(s, ocioso && vivo ? [{ type: 'AttackUnit', unidades: ['m'], alvo: vivo.id }] : [], gameData);
    }
    expect(bloco.filter((b) => s.unidades.porId[b.id]).map((b) => b.id)).toEqual([]);
  });

  it('quem ataca PREDIO larga o predio pelo guerreiro encostado, e nao volta a ele (KaM)', () => {
    const s0 = createInitialState(1);
    // o armazem inicial vira do outro lado: e o predio atacado
    const armazem = s0.predios.porId['p1'];
    if (armazem === undefined) throw new Error('armazem');
    const atacante = u('m', 'militia', LADO_DO_JOGADOR, armazem.gx + 1, armazem.gy + 4);
    const guarda = u('g', 'militia', IA, armazem.gx + 3, armazem.gy + 5);
    let s: GameState = {
      ...s0,
      predios: { ...s0.predios, porId: { ...s0.predios.porId, p1: { ...armazem, lado: IA } } },
      unidades: { porId: { m: atacante, g: guarda }, ordem: ['m', 'g'] },
    };
    s = step(s, [{ type: 'AttackBuilding', unidades: ['m'], predio: 'p1' }], gameData);
    expect(['indo_atacar', 'atacando']).toContain(s.unidades.porId['m']?.fsm);
    // o guarda encosta no atacante
    s = step(s, [{ type: 'AttackUnit', unidades: ['g'], alvo: 'm', lado: IA }], gameData);
    let revidou = false;
    for (let t = 0; t < 300 && !revidou; t++) {
      s = step(s, [], gameData);
      const m = s.unidades.porId['m'];
      revidou = m?.fsm === 'lutando' && m.fsmData.alvoUnidade === 'g';
      if (m === undefined) break;
    }
    expect(revidou, 'o atacante do predio nunca revidou o guarda encostado').toBe(true);
  });
});
