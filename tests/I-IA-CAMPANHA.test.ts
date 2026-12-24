/**
 * I-IA-CAMPANHA — o roteiro da IA na fase (`lados[1].ia`, sim/systems/ia-campanha.ts): o reforco pelo
 * quartel com teto, a expansao pelas obras e o ataque que espera o prazo e os homens (o ADD_AI_ATTACK do KaM).
 * Mecanica, em horizonte curto; o equilibrio fica na evidencia de tools/jogar-campanha.js.
 */
import { describe, expect, it } from 'vitest';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { step } from '../src/sim/tick';
import type { GameState } from '../src/sim/state';
import { classeDaUnidade } from '../src/sim/condicao';
import { FSM_INDO_ATACAR } from '../src/sim/systems/cerco';
import type { GameData } from '../src/sim/data/types';

const correr = (s: GameState, ticks: number, d: GameData): GameState => { let a = s; for (let i = 0; i < ticks; i++) a = step(a, [], d); return a; };
const militares = (s: GameState, lado: number, d: GameData) => s.unidades.ordem.map((id) => s.unidades.porId[id]!)
  .filter((u) => u.lado === lado && classeDaUnidade(u.tipo, d) === 'militar');

describe('I-IA-CAMPANHA', () => {
  it('o roteiro sai do dado com os tempos em ticks, e toda fase de luta contra base tem um', () => {
    const d = dadosDaFase('fase-03-soledade');
    const ia = d.campanha.fases.find((f) => f.id === 'fase-03-soledade')!.lados.find((l) => l.lado === 1)!.ia!;
    expect(ia.reforco!.ticks).toBeGreaterThan(0);
    expect(ia.ataques[1]!.repetir).toBe(true);
    expect(ia.ataques[1]!.intervaloTicks).toBeGreaterThan(0);
    for (const f of d.campanha.fases) {
      const inimigo = f.lados.find((l) => l.lado === 1);
      if (inimigo !== undefined && inimigo.predios.some((p) => p.id === 'barracks')) expect(inimigo.ia, f.id).toBeDefined();
    }
  });

  it('o reforco equipa pelo quartel, a sobra para no teto, e para sem quartel', () => {
    // Patos, e nao mais Pianco: em Pianco o teto da sobra agora e zero (o caso seguinte)
    const id = 'fase-02-patos';
    const d = dadosDaFase(id);
    const ia = d.campanha.fases.find((f) => f.id === id)!.lados.find((l) => l.lado === 1)!.ia!;
    const s0 = criarFase(id, d);
    const antes = militares(s0, 1, d).length;
    const s1 = correr(s0, ia.reforco!.ticks + 2, d);
    expect(militares(s1, 1, d).length).toBe(antes + 1);
    // a guarnicao se completa e a sobra para no teto
    const s2 = correr(s1, ia.reforco!.ticks * 40, d);
    const vagas = (s2.ia?.['1']?.posicoes ?? []).reduce((n, p) => n + p.membros.length, 0);
    expect(militares(s2, 1, d).length - vagas).toBeLessThanOrEqual(ia.reforco!.maximoDaSobra);
    // sem quartel, nenhum reforco
    const semQuartel: GameState = { ...s0, predios: { ...s0.predios, ordem: s0.predios.ordem.filter((p) => !(s0.predios.porId[p]!.lado === 1 && s0.predios.porId[p]!.tipo === 'barracks')) } };
    expect(militares(correr(semQuartel, ia.reforco!.ticks + 2, d), 1, d).length).toBe(antes);
  }, 120_000);

  it('com teto zero o reforco so repoe a guarda: inteira, ninguem nasce; falta um, volta um', () => {
    const id = 'fase-01-pianco';
    const d = dadosDaFase(id);
    const { reforco } = d.campanha.fases.find((f) => f.id === id)!.lados.find((l) => l.lado === 1)!.ia!;
    expect(reforco!.maximoDaSobra).toBe(0);
    const s0 = criarFase(id, d);
    const guarda = militares(s0, 1, d);
    const primeiraLeva = Math.min(...d.campanha.fases.find((f) => f.id === id)!.ondas.map((o) => o.tick));
    expect(reforco!.ticks * 2).toBeLessThan(primeiraLeva);
    expect(militares(correr(s0, reforco!.ticks * 2, d), 1, d)).toHaveLength(guarda.length);
    // um a menos: a vaga dele volta a encher, e para ai
    const caiu = guarda[0]!.id;
    const porId = Object.fromEntries(Object.entries(s0.unidades.porId).filter(([k]) => k !== caiu));
    const semUm: GameState = { ...s0, unidades: { ...s0.unidades, porId, ordem: s0.unidades.ordem.filter((k) => k !== caiu) } };
    expect(militares(semUm, 1, d)).toHaveLength(guarda.length - 1);
    expect(militares(correr(semUm, reforco!.ticks * 2, d), 1, d)).toHaveLength(guarda.length);
  }, 120_000);

  it('as obras viram plantas do lado da IA depois do tick delas', () => {
    const id = 'fase-01-pianco';
    const d = dadosDaFase(id);
    const ia = d.campanha.fases.find((f) => f.id === id)!.lados.find((l) => l.lado === 1)!.ia!;
    const s0 = criarFase(id, d);
    const doLado = (s: GameState) => s.predios.ordem.filter((p) => s.predios.porId[p]!.lado === 1).length;
    const primeira = ia.obras[0]!;
    expect(doLado(correr(s0, primeira.tick - 5, d))).toBe(doLado(s0));
    const depois = correr(s0, primeira.tick + 200, d);
    expect(depois.predios.ordem.map((p) => depois.predios.porId[p]!).some((p) => p.lado === 1 && p.tipo === primeira.id)).toBe(true);
  }, 120_000);

  it('o ataque espera o prazo e os homens: antes do prazo, ninguem sai', () => {
    const id = 'fase-07-itabaiana';
    const d = dadosDaFase(id);
    const ia = d.campanha.fases.find((f) => f.id === id)!.lados.find((l) => l.lado === 1)!.ia!;
    const s0 = criarFase(id, d);
    const atacando = (s: GameState) => militares(s, 1, d).filter((u) => u.fsm === FSM_INDO_ATACAR).length;
    expect(atacando(correr(s0, ia.ataques[0]!.aPartirDoTick - 10, d))).toBe(0);
    const s = correr(s0, ia.ataques[0]!.aPartirDoTick + ia.reforco!.ticks * ia.ataques[0]!.homens + 20, d);
    expect(s.ia?.['1']?.campanha?.ultimoAtaque[0]).toBeGreaterThanOrEqual(s0.tick + ia.ataques[0]!.aPartirDoTick);
  }, 120_000);

  it('deterministico: a mesma fase da o mesmo estado', () => {
    const d = dadosDaFase('fase-02-patos');
    const a = correr(criarFase('fase-02-patos', d), 1500, d);
    const b = correr(criarFase('fase-02-patos', d), 1500, d);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  }, 120_000);
});
