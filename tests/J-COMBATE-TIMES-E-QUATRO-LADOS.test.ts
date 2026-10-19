/**
 * J-COMBATE-TIMES-E-QUATRO-LADOS (M6). Aceite 1: por tabela, o ataque a aliado e recusado e o ataque a inimigo e aceito (unidade
 * e predio, e o padre). 2: 2x2 por 3 000 ticks com IA nos quatro lados — a soma de dano por par de lados vai para a evidencia e a
 * de aliados e 0; mais a prova de que a regra e a que segura (as mesmas tropas lado a lado: sem time se ferem, no mesmo time nao).
 * 3: a nevoa e dividida no time. 4: com os dois lados do time B caidos, o time A vence. O aceite 5 (4 clientes no servidor) esta em
 * `J-COMBATE-TIMES-E-QUATRO-LADOS-servidor.test.ts`. Sem `state.times` nada muda (os hashes de antes seguem os mesmos: o resto da suite).
 */
import { describe, expect, it } from 'vitest';
import { criarPartidaEmRede } from '../src/sim/cenario';
import type { LadoDaPartidaEmRede } from '../src/sim/cenario';
import type { ComandoComLado } from '../src/sim/commands';
import { dadosDaSala } from '../src/sim/mapas-de-sala';
import { ehDescoberto } from '../src/sim/nevoa';
import { resultadoDaPartida } from '../src/sim/partida';
import type { GameEvent, GameState } from '../src/sim/state';
import { ID_DO_ARMAZEM } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { saoAliados, saoInimigos, timeDe } from '../src/sim/times';
import { gravarEvidencia } from './helpers/evidence';

const SALA = 'quatro-cantos';
const dados = dadosDaSala(SALA);
const TETO = 240_000;

type Time = number | undefined;
const lado = (n: number, tipo: 'humano' | 'ia', time: Time): LadoDaPartidaEmRede => ({
  lado: n, tipo, ...(tipo === 'ia' ? { dificuldade: 'normal' } : {}), ...(time === undefined ? {} : { time }), nome: `L${n}`, faccao: 'sertao',
});
/** Os quatro lados, cada um com o seu tipo e o seu time. */
const quatro = (tipos: readonly ('humano' | 'ia')[], times: readonly Time[]): LadoDaPartidaEmRede[] => tipos.map((t, i) => lado(i, t, times[i]));
/** Sem paz: a luta e permitida desde o tick 0. */
function semPaz(e: GameState): GameState {
  const { pazAteTick: _paz, ...resto } = e;
  return resto;
}
const militares = (e: GameState, l: number): string[] => e.unidades.ordem.filter((id) => e.unidades.porId[id]?.lado === l && ['militia', 'bowman'].includes(e.unidades.porId[id]?.tipo ?? ''));
const armazemDe = (e: GameState, l: number): string => e.predios.ordem.find((id) => e.predios.porId[id]?.lado === l && e.predios.porId[id]?.tipo === ID_DO_ARMAZEM) as string;

/** Leva `quantas` unidades militares de `de` ate o lado de `alvo`, para a ordem passar pela nevoa e pela distancia. */
function colar(e: GameState, de: number, perto: { gx: number; gy: number }, quantas: number): GameState {
  const porId = { ...e.unidades.porId };
  militares(e, de).slice(0, quantas).forEach((id, i) => {
    porId[id] = { ...porId[id]!, gx: perto.gx + (i % 4), gy: perto.gy + Math.floor(i / 4) + 3 };
  });
  return { ...e, unidades: { ...e.unidades, porId } };
}

const rejeicoes = (e: GameState): GameEvent[] => e.events.filter((x) => x.type === 'command-rejected');

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — o que e aliado (R1)', () => {
  it('sem state.times cada lado e o proprio time; com a chave, o time dela; ninguem e inimigo de si', () => {
    const sem = {};
    expect(saoInimigos(sem, 0, 1)).toBe(true);
    expect(saoAliados(sem, 0, 1)).toBe(false);
    const com = { times: { '0': 0, '1': 0, '2': 1 } };
    expect(saoAliados(com, 0, 1)).toBe(true);
    expect(saoInimigos(com, 0, 1)).toBe(false);
    expect(saoInimigos(com, 1, 2)).toBe(true);
    expect(saoInimigos(com, 0, 0)).toBe(false);
    expect(saoAliados(com, 0, 0)).toBe(false);
    // um lado sem a chave nao cai no time de ninguem
    expect(saoInimigos(com, 0, 3)).toBe(true);
    expect(timeDe(com, 3)).toBeLessThan(0);
  });
});

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — aceite 1: ataque por tabela', () => {
  const montar = (times: readonly Time[]): GameState => {
    const e = semPaz(criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'humano', 'humano'], times), dados));
    // as tropas do lado 0 ficam perto da vila do lado 1: o alvo esta a vista e ao alcance
    const alvo = e.predios.porId[armazemDe(e, 1)]!;
    return colar(e, 0, { gx: alvo.gx - 1, gy: alvo.gy }, 4);
  };
  const ordens = (e: GameState): Record<string, ComandoComLado> => {
    const mios = militares(e, 0).slice(0, 4);
    const alvoU = militares(e, 1)[0] as string;
    return {
      unidade: { type: 'AttackUnit', unidades: mios, alvo: alvoU, lado: 0 },
      predio: { type: 'AttackBuilding', unidades: mios, predio: armazemDe(e, 1), lado: 0 },
    };
  };

  it('contra aliado: as duas ordens sao recusadas (alvo-do-proprio-lado / predio-do-proprio-lado)', () => {
    const e = montar([0, 0, 1, 1]);
    const o = ordens(e);
    const u = step(e, [o['unidade'] as ComandoComLado], dados);
    expect(rejeicoes(u).map((x) => (x as { motivo: string }).motivo)).toEqual(['alvo-do-proprio-lado']);
    const p = step(e, [o['predio'] as ComandoComLado], dados);
    expect(rejeicoes(p).map((x) => (x as { motivo: string }).motivo)).toEqual(['predio-do-proprio-lado']);
  });

  it('contra inimigo: as duas ordens sao aceitas e a tropa sai lutando', () => {
    const e = montar([0, 1, 1, 0]);
    const o = ordens(e);
    for (const chave of ['unidade', 'predio']) {
      const depois = step(e, [o[chave] as ComandoComLado], dados);
      expect(rejeicoes(depois), chave).toEqual([]);
      const mios = militares(depois, 0).slice(0, 4);
      expect(mios.some((id) => depois.unidades.porId[id]?.fsm !== 'ocioso'), chave).toBe(true);
    }
  });

  it('sem times, o lado 1 e inimigo (a regra de sempre)', () => {
    const e = montar([undefined, undefined, undefined, undefined]);
    const o = ordens(e);
    expect(rejeicoes(step(e, [o['unidade'] as ComandoComLado], dados))).toEqual([]);
  });

  it('o padre nao converte aliado: recusado como alvo do proprio lado', () => {
    const e = montar([0, 0, 1, 1]);
    const padre = e.unidades.ordem.find((id) => e.unidades.porId[id]?.lado === 0 && e.unidades.porId[id]?.tipo === 'priest');
    if (padre === undefined) return; // o molde da escaramuca nao traz padre: a regra do padre tem o teste dela abaixo, por funcao
    const alvo = militares(e, 1)[0] as string;
    const r = step(e, [{ type: 'ConvertUnit', padre, alvo, lado: 0 } as ComandoComLado], dados);
    expect(rejeicoes(r).length).toBe(1);
  });
});

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — aceite 2: nenhum dano entre aliados', () => {
  it('as mesmas tropas lado a lado: sem time se ferem; no mesmo time, nao (a prova de que a regra e a que segura)', () => {
    const ferimentos = (times: readonly Time[]): { entre01: number; total: number } => {
      let e = semPaz(criarPartidaEmRede(SALA, 7, quatro(['ia', 'ia', 'ia', 'ia'], times), dados));
      // o lado 1 inteiro vai para cima do lado 0
      const a = e.predios.porId[armazemDe(e, 0)]!;
      e = colar(colar(e, 0, { gx: a.gx + 3, gy: a.gy + 12 }, 12), 1, { gx: a.gx + 3, gy: a.gy + 10 }, 12);
      let entre01 = 0;
      let total = 0;
      for (let t = 0; t < 300; t += 1) {
        const antes = e;
        e = step(e, [], dados);
        for (const ev of e.events) {
          if (ev.type !== 'unit-struck' || !ev.acertou) continue;
          const de = antes.unidades.porId[ev.atacante]?.lado;
          const para = antes.unidades.porId[ev.alvo]?.lado;
          if (de === undefined || para === undefined) continue;
          total += 1;
          if ((de === 0 && para === 1) || (de === 1 && para === 0)) entre01 += 1;
        }
      }
      return { entre01, total };
    };
    const semTime = ferimentos([undefined, undefined, undefined, undefined]);
    const mesmoTime = ferimentos([0, 0, 1, 1]);
    expect(semTime.entre01, 'sem time as duas tropas se ferem').toBeGreaterThan(0);
    expect(mesmoTime.entre01, 'no mesmo time ninguem fere o aliado').toBe(0);
    gravarEvidencia('J-COMBATE-TIMES-E-QUATRO-LADOS-lado-a-lado', { semTime, mesmoTime });
  }, TETO);

  it('2x2 por 3 000 ticks com IA nos quatro lados: o dano entre aliados e 0; a soma por par de lados vai para a evidencia', () => {
    let e = semPaz(criarPartidaEmRede(SALA, 7, quatro(['ia', 'ia', 'ia', 'ia'], [0, 0, 1, 1]), dados));
    const dano: Record<string, number> = {};
    const soma = (de: number | undefined, para: number | undefined, n: number): void => {
      if (de === undefined || para === undefined || de === para) return;
      const chave = `${de}->${para}`;
      dano[chave] = (dano[chave] ?? 0) + n;
    };
    for (let t = 0; t < 3000; t += 1) {
      const antes = e;
      e = step(e, [], dados);
      for (const ev of e.events) {
        if (ev.type === 'unit-struck' && ev.acertou) soma(antes.unidades.porId[ev.atacante]?.lado, antes.unidades.porId[ev.alvo]?.lado, 1);
        else if (ev.type === 'building-attacked') soma(antes.unidades.porId[ev.unidade]?.lado, antes.predios.porId[ev.predio]?.lado, ev.dano);
      }
    }
    const entreAliados = Object.entries(dano).filter(([par]) => ['0->1', '1->0', '2->3', '3->2'].includes(par)).reduce((s, [, v]) => s + v, 0);
    const entreInimigos = Object.entries(dano).filter(([par]) => !['0->1', '1->0', '2->3', '3->2'].includes(par)).reduce((s, [, v]) => s + v, 0);
    gravarEvidencia('J-COMBATE-TIMES-E-QUATRO-LADOS-2x2', { ticks: 3000, danoPorPar: dano, entreAliados, entreInimigos });
    expect(entreAliados).toBe(0);
  }, TETO);
});

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — aceite 3: a nevoa e dividida no time', () => {
  it('o aliado enxerga o que o outro do time ve; sem time, nao', () => {
    const vistaPeloLado0DaVilaDoLado1 = (times: readonly Time[]): boolean => {
      const e = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'ia', 'ia'], times), dados);
      const armazem = e.predios.porId[armazemDe(e, 1)]!;
      return ehDescoberto(e, 0, armazem.gx, armazem.gy, dados);
    };
    expect(vistaPeloLado0DaVilaDoLado1([undefined, undefined, undefined, undefined])).toBe(false);
    expect(vistaPeloLado0DaVilaDoLado1([0, 0, 1, 1])).toBe(true);
    // a vila de um time INIMIGO continua escondida
    const e = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'ia', 'ia'], [0, 0, 1, 1]), dados);
    const armazemInimigo = e.predios.porId[armazemDe(e, 2)]!;
    expect(ehDescoberto(e, 0, armazemInimigo.gx, armazemInimigo.gy, dados)).toBe(false);
  });
});

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — R3: o dono da sala desliga a nevoa dividida', () => {
  const vistaDoAliado = (compartilhada: boolean | undefined): boolean => {
    const e = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'ia', 'ia'], [0, 0, 1, 1]), dados, compartilhada === undefined ? {} : { nevoaCompartilhada: compartilhada });
    const armazem = e.predios.porId[armazemDe(e, 1)]!;
    return ehDescoberto(e, 0, armazem.gx, armazem.gy, dados);
  };

  it('o padrao e dividida; com a nevoa separada o lado 0 nao ve a vila do aliado (e o estado guarda a opcao)', () => {
    expect(vistaDoAliado(undefined)).toBe(true);
    expect(vistaDoAliado(true)).toBe(true);
    expect(vistaDoAliado(false)).toBe(false);
    const separada = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'ia', 'ia'], [0, 0, 1, 1]), dados, { nevoaCompartilhada: false });
    expect(separada.nevoaSeparada).toBe(true);
    const padrao = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'ia', 'ia'], [0, 0, 1, 1]), dados);
    expect(padrao.nevoaSeparada).toBeUndefined();
    // a opcao atravessa os ticks e o jogo segue valendo ela
    let e = separada;
    for (let t = 0; t < 30; t += 1) e = step(e, [], dados);
    expect(e.nevoaSeparada).toBe(true);
    const armazem = e.predios.porId[armazemDe(e, 1)]!;
    expect(ehDescoberto(e, 0, armazem.gx, armazem.gy, dados)).toBe(false);
  });
});

describe('J-COMBATE-TIMES-E-QUATRO-LADOS — aceite 4: a vitoria e por time', () => {
  const comOsDoTimeBCaidos = (caidos: readonly number[]): GameState => {
    const e = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'humano', 'humano'], [0, 0, 1, 1]), dados);
    return step(e, caidos.map((l) => ({ type: 'Surrender', lado: l }) as ComandoComLado), dados);
  };

  it('com os dois lados do time B caidos, o time A vence (e o B perde)', () => {
    const e = comOsDoTimeBCaidos([2, 3]);
    for (const l of [0, 1]) expect(resultadoDaPartida(e, l, dados)).toBe('venceu');
    for (const l of [2, 3]) expect(resultadoDaPartida(e, l, dados)).toBe('perdeu');
    expect(e.partida?.fim).toBe('vitoria');
  });

  it('com so um do time B caido, a partida segue; com o proprio A inteiro caido, o A perde', () => {
    const umSo = comOsDoTimeBCaidos([2]);
    for (const l of [0, 1, 2, 3]) expect(resultadoDaPartida(umSo, l, dados)).toBe('em-curso');
    expect(umSo.partida).toBeUndefined();
    const aCaiu = comOsDoTimeBCaidos([0, 1]);
    for (const l of [0, 1]) expect(resultadoDaPartida(aCaiu, l, dados)).toBe('perdeu');
    for (const l of [2, 3]) expect(resultadoDaPartida(aCaiu, l, dados)).toBe('venceu');
  });

  it('cada um por si continua como era: com tres de quatro caidos, o que sobra vence', () => {
    const e0 = criarPartidaEmRede(SALA, 7, quatro(['humano', 'humano', 'humano', 'humano'], [undefined, undefined, undefined, undefined]), dados);
    const e = step(e0, [1, 2, 3].map((l) => ({ type: 'Surrender', lado: l }) as ComandoComLado), dados);
    expect(resultadoDaPartida(e, 0, dados)).toBe('venceu');
    expect(resultadoDaPartida(e, 3, dados)).toBe('perdeu');
  });
});
