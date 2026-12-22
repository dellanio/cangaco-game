/**
 * K-COMBATE-INVESTIDA-POR-FILEIRAS — a segunda fileira parte depois da primeira. Aceite no BUILD_PLAN.md (Fase K, bloco B2).
 * KaM: `fDelay := aRow * 5`, src/units/actions/KM_UnitActionStormAttack.pas:48, no 731a8a4. A rede esta em
 * K-COMBATE-FECHO-DA-BATALHA.
 */
import { describe, expect, it } from 'vitest';
import { criarGravador, reproduzir } from '../src/gravacao';
import { gameData } from '../src/sim/data';
import type { Command } from '../src/sim/commands';
import { FSM_EM_CARGA } from '../src/sim/carga';
import { grupoDaUnidade } from '../src/sim/grupos';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { carregar, salvar } from '../src/sim/save';
import type { GameState, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { campoAberto, campoVazio, com, eventosDe, soldado, SUL } from './helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 12, 24);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const nove = Array.from({ length: 9 }, (_, i) => soldado(`a${i}`, 'militia', 0, em(3 + (i % 3), 0).gx, em(0, 1 + Math.floor(i / 3)).gy, SUL));
const gente = nove.map((x) => x.id);
const andar = (s: GameState, n: number, ...comandos: readonly Command[]): GameState => {
  let atual = step(s, comandos, gameData);
  for (let i = 1; i < n; i += 1) atual = step(atual, [], gameData);
  return atual;
};
const u = (s: GameState, id: string): Unidade => s.unidades.porId[id] as Unidade;
const investir: Command = { type: 'StormAttack', unidades: gente };
const atraso = gameData.combate.stormAttack.ticksDeAtrasoPorFileira;
const formados = andar(com(base, ...nove), 80, { type: 'MoveUnits', unidades: gente, destino: em(4, 5), direcao: SUL, colunas: 3 });
const fileiraDe = (id: string): number => Math.floor((grupoDaUnidade(formados, id)?.membros.indexOf(id) ?? -1) / 3);

describe('K-COMBATE-INVESTIDA-POR-FILEIRAS', () => {
  it('o atraso vem do dado, em passos inteiros', () => {
    expect(Number.isInteger(atraso)).toBe(true);
    expect(atraso).toBeGreaterThan(0);
  });

  it('a primeira fileira parte na hora, e a fileira n espera n vezes o atraso', () => {
    expect(gente.map(fileiraDe).sort()).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
    // a fileira do homem no bando e a fileira dele no chao
    expect(gente.every((id) => u(formados, id).gy === em(0, 5).gy - fileiraDe(id))).toBe(true);
    const partiu = new Map<string, number>();
    let s = step(formados, [investir], gameData);
    expect(gente.every((id) => u(s, id).fsm === FSM_EM_CARGA)).toBe(true);
    for (let t = 1; t <= atraso * 3 + 5; t += 1) {
      for (const id of gente) if (!partiu.has(id) && (u(s, id).fsmData.caminho ?? []).length > 0) partiu.set(id, t);
      s = step(s, [], gameData);
    }
    const daFrente = partiu.get(gente.find((id) => fileiraDe(id) === 0) as string) as number;
    expect(daFrente).toBe(1);
    for (const id of gente) expect(partiu.get(id), `${id}, fileira ${String(fileiraDe(id))}`).toBe(daFrente + fileiraDe(id) * atraso);
  });

  it('quem espera a vez nao aceita ordem', () => {
    const s1 = step(formados, [investir], gameData);
    const ultimo = gente.find((id) => fileiraDe(id) === 2) as string;
    const s2 = step(s1, [{ type: 'MoveUnits', unidades: [ultimo], destino: em(9, 3) }], gameData);
    expect(u(s2, ultimo).fsm).toBe(FSM_EM_CARGA);
    expect(eventosDe(s2.events, 'command-rejected')).toHaveLength(0);
  });

  it('gravar e carregar no meio da espera nao muda a partida', () => {
    const jogar = (salvarEm: number | null): string[] => {
      let s = formados;
      const hashes: string[] = [];
      for (let t = 0; t < 90; t += 1) {
        s = step(s, t === 0 ? [investir] : [], gameData);
        if (t === salvarEm) s = carregar(salvar(s));
        if (t % 10 === 9) hashes.push(hashDoEstado(s));
      }
      return hashes;
    };
    const direto = jogar(null);
    expect(jogar(Math.floor(atraso * 1.5))).toEqual(direto);
    const gravador = criarGravador(formados);
    for (let t = 0; t < 90; t += 1) gravador.registrar(formados.tick + t + 1, t === 0 ? [investir] : []);
    const repetida: string[] = [];
    reproduzir(gravador.gravacao(), { ateTick: formados.tick + 90, aCadaTicks: 10, aoCheckpoint: (_t, h) => repetida.push(h) });
    expect(repetida).toEqual(direto);
  });
});
