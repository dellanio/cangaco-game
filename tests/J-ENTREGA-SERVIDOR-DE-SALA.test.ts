/**
 * J-ENTREGA-SERVIDOR-DE-SALA (M4) — a sim: `Surrender` e `criarPartidaEmRede`; as regras do saguao e o servidor
 * de verdade entram nas proximas tarefas deste arquivo.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { resultadoDaPartida } from '../src/sim/partida';
import { step } from '../src/sim/tick';
import { doisHumanos, LADO_A, LADO_B } from './helpers/dois-humanos';

describe('Surrender (tarefa 1)', () => {
  it('o lado que desiste perde e o outro vence, pelo step', () => {
    const s0 = doisHumanos();
    expect(resultadoDaPartida(s0, LADO_A, gameData)).toBe('em-curso');
    const s1 = step(s0, [{ type: 'Surrender', lado: LADO_B }], gameData);
    expect(resultadoDaPartida(s1, LADO_B, gameData)).toBe('perdeu');
    expect(resultadoDaPartida(s1, LADO_A, gameData)).toBe('venceu');
    expect(s1.partida?.tick).toBe(s1.tick);
  });

  it('vale o lado do turno, nao o de quem escreveu: o outro lado segue em curso', () => {
    const s1 = step(doisHumanos(), [{ type: 'Surrender', lado: LADO_A }], gameData);
    expect(resultadoDaPartida(s1, LADO_A, gameData)).toBe('perdeu');
    expect(resultadoDaPartida(s1, LADO_B, gameData)).toBe('venceu');
  });

  it('persiste nos ticks seguintes e nao e recusado em paz', () => {
    let s = step(doisHumanos(), [{ type: 'Surrender', lado: LADO_B }], gameData);
    for (let i = 0; i < 20; i += 1) s = step(s, [], gameData);
    expect(resultadoDaPartida(s, LADO_B, gameData)).toBe('perdeu');
    expect(s.events.some((e) => e.type === 'command-rejected')).toBe(false);
  });

  it('desistir duas vezes e inofensivo', () => {
    const a = step(doisHumanos(), [{ type: 'Surrender', lado: LADO_B }], gameData);
    const b = step(a, [{ type: 'Surrender', lado: LADO_B }], gameData);
    expect(b.desistiram).toEqual([LADO_B]);
  });
});

import { criarPartidaEmRede, ID_DO_MAPA_EM_REDE } from '../src/sim/cenario';
import type { LadoDaPartidaEmRede } from '../src/sim/cenario';
import { hashDoEstado } from '../src/sim/hash-do-estado';

const DOIS_HUMANOS: LadoDaPartidaEmRede[] = [
  { lado: 0, tipo: 'humano', nome: 'Ana', faccao: 'sertao' },
  { lado: 1, tipo: 'humano', nome: 'Bia', faccao: 'sertao' },
];
const HUMANO_E_IA: LadoDaPartidaEmRede[] = [
  { lado: 0, tipo: 'humano', nome: 'Ana', faccao: 'sertao' },
  { lado: 1, tipo: 'ia', dificuldade: 'dificil', nome: 'IA', faccao: 'sertao' },
];

describe('criarPartidaEmRede (aceite 2)', () => {
  it('e pura: mesma entrada, mesmo hash; outra semente, outro hash', () => {
    const a = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    const b = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    expect(hashDoEstado(a)).toBe(hashDoEstado(b));
    expect(hashDoEstado(criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 8, DOIS_HUMANOS, gameData))).not.toBe(hashDoEstado(a));
  });

  it('ladosHumanos e state.ia batem com as vagas', () => {
    const dois = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    expect(dois.ladosHumanos).toEqual([0, 1]);
    expect(dois.ia).toBeUndefined();
    const solo = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, HUMANO_E_IA, gameData);
    expect(solo.ladosHumanos).toEqual([0]);
    expect(Object.keys(solo.ia ?? {})).toEqual(['1']);
    expect(solo.ia?.['1']?.nivel).toBe('dificil');
  });

  it('cada lado tem a sua vila e a nevoa de cada humano existe', () => {
    const e = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    for (const lado of [0, 1]) {
      expect(e.predios.ordem.some((id) => e.predios.porId[id]?.lado === lado)).toBe(true);
      expect(e.unidades.ordem.some((id) => e.unidades.porId[id]?.lado === lado)).toBe(true);
      expect(Object.keys(e.descoberto ?? {})).toContain(String(lado));
    }
  });

  it('recusa mapa desconhecido, lados fora de 0 e 1 e IA no lado 0', () => {
    expect(() => criarPartidaEmRede('nao-existe', 7, DOIS_HUMANOS, gameData)).toThrow(/mapa/);
    expect(() => criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, [DOIS_HUMANOS[0]!], gameData)).toThrow(/lados/);
    expect(() => criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, [{ ...HUMANO_E_IA[1]!, lado: 0 }, { ...DOIS_HUMANOS[1]! }], gameData)).toThrow(/IA/);
  });
});
