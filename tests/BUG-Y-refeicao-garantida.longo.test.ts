/**
 * BUG-Y (viagem inutil para comer) — aceite 4: na vila da calibracao, 20 000 ticks, zero chegadas
 * com a prateleira vazia e refeicoes >= a base (plano
 * `docs/planos/2026-10-01-BUG-Y-viagem-inutil-para-comer.md`, secao 5). Suite longa
 * (`*.longo.test.ts`, `npm run test:longo`; decisao do operador, 2026-10-01). Os outros aceites
 * estao em `BUG-Y-refeicao-garantida.test.ts`.
 *
 * K-COMIDA-REFEICAO-GARANTIDA (BUILD_PLAN.md, Fase K): o minimo fixo de 37 refeicoes saiu. A rua em tres
 * batidas e o plantio do lenhador mudaram de proposito o passo em que a vila fica pronta, e a contagem
 * nao mede fome: quem espera em casa come duas comidas de uma vez e volta mais tarde. O minimo agora
 * sai dos limiares do dado, e a mesma vila sem a garantia corre ao lado, para provar que ha corrida
 * pela prateleira.
 */
import { describe, expect, it, vi } from 'vitest';
import { gameData } from '../src/sim/data';
import { createInitialState } from '../src/sim/state';
import { step } from '../src/sim/tick';
import type * as bodegaReal from '../src/sim/bodega';
import { comidasNaBodega, ehBodegaCompleta } from '../src/sim/bodega';
import { condicaoCheiaDoTipo, emAlertaDeFome, precisaComer } from '../src/sim/condicao';
import { comandosDaVilaNoTick, vilaDaCalibracao } from './helpers/cal-vila';
import { gravarEvidencia } from './helpers/evidence';

/** Desligada, o portao volta a ser o de antes do BUG-Y: havendo uma comida, ha lugar para todos. */
const garantia = vi.hoisted(() => ({ ligada: true }));
vi.mock('../src/sim/bodega', async (importOriginal) => {
  const original = await importOriginal<typeof bodegaReal>();
  return {
    ...original,
    refeicoesGarantidas: (...args: Parameters<typeof original.refeicoesGarantidas>) => {
      if (garantia.ligada) return original.refeicoesGarantidas(...args);
      return original.comidasNaBodega(...args).length > 0 ? args[0].unidades.ordem.length : 0;
    },
  };
});

/** Guarda de travamento, NAO afirmacao de tempo (CLAUDE.md §8): duas corridas de 20 000 ticks da vila. */
const TIMEOUT_DA_CORRIDA = 120_000;
const TICKS = 20_000;

/** Da barra cheia ao alerta: o maior intervalo entre duas refeicoes de quem nao chega ao alerta. */
const INTERVALO_MAXIMO = condicaoCheiaDoTipo('serf', gameData) - gameData.condicao.ticksNoLimiar.civil.alertaVisual;

interface Contas {
  readonly refeicoes: number;
  readonly minimoPelaRegra: number;
  readonly saidasSemComer: number;
  readonly chegadasComPrateleiraVazia: number;
  readonly menorCondicaoDepoisDaPrimeira: number;
  readonly emAlertaDepoisDaPrimeira: readonly string[];
  readonly mortos: number;
}

function correrAVila(comGarantia: boolean): Contas {
  garantia.ligada = comGarantia;
  let s = createInitialState(gameData.economia.estadoInicial.semente);
  const vila = vilaDaCalibracao(s);
  let refeicoes = 0;
  let saidasSemComer = 0;
  let chegadasComPrateleiraVazia = 0;
  let menorCondicaoDepoisDaPrimeira = Infinity;
  let mortos = 0;
  const primeiroPedido = new Map<string, number>();
  const jaComeu = new Set<string>();
  const emAlerta = new Set<string>();
  for (let i = 0; i < TICKS; i += 1) {
    const antes = s;
    s = step(s, comandosDaVilaNoTick(s, vila, i));
    mortos += s.events.filter((e) => e.type === 'unit-starved').length;
    const aberta = s.predios.ordem.some((id) => ehBodegaCompleta(s.predios.porId[id]));
    for (const id of s.unidades.ordem) {
      const u = s.unidades.porId[id];
      if (u === undefined) continue;
      if (aberta && precisaComer(u, gameData) && !primeiroPedido.has(id)) primeiroPedido.set(id, s.tick);
      if (!jaComeu.has(id)) continue;
      menorCondicaoDepoisDaPrimeira = Math.min(menorCondicaoDepoisDaPrimeira, u.condicao);
      if (emAlertaDeFome(u, gameData)) emAlerta.add(id);
    }
    for (const id of antes.unidades.ordem) {
      const a = antes.unidades.porId[id];
      if (a?.fsm !== 'indo_comer') continue;
      const d = s.unidades.porId[id];
      if (d?.fsm === 'indo_comer') continue;
      if (d?.fsm === 'comendo') { refeicoes += 1; jaComeu.add(id); continue; }
      saidasSemComer += 1;
      const t = antes.jobs.tarefas.porId[a.fsmData.tarefa ?? ''];
      const destino = t !== undefined && 'destino' in t ? t.destino : '';
      if (ehBodegaCompleta(s.predios.porId[destino]) && comidasNaBodega(s, destino).length === 0) {
        chegadasComPrateleiraVazia += 1;
      }
    }
  }
  garantia.ligada = true;
  const minimoPelaRegra = [...primeiroPedido.values()].reduce((n, t) => n + 1 + Math.floor((TICKS - t) / INTERVALO_MAXIMO), 0);
  return {
    refeicoes, minimoPelaRegra, saidasSemComer, chegadasComPrateleiraVazia, menorCondicaoDepoisDaPrimeira,
    emAlertaDepoisDaPrimeira: [...emAlerta], mortos,
  };
}

describe('BUG-Y aceite 4 — a vila da calibracao, 20 000 ticks', () => {
  it('zero chegadas com a prateleira vazia, e ninguem passa fome por isso', () => {
    const sem = correrAVila(false);
    const com = correrAVila(true);
    // suite longa: evidencia propria (a de `BUG-Y.json` e da suite do `verify`)
    gravarEvidencia('BUG-Y-vila', { aceite4: { ticks: TICKS, intervaloMaximo: INTERVALO_MAXIMO, sem, com } });
    // o cenario exercita o caso: sem a garantia ha quem ande ate uma prateleira vazia
    expect(sem.chegadasComPrateleiraVazia).toBeGreaterThan(0);
    expect(com.chegadasComPrateleiraVazia).toBe(0);
    expect(com.refeicoes).toBeGreaterThanOrEqual(com.minimoPelaRegra);
    expect(com.emAlertaDepoisDaPrimeira).toEqual([]);
    expect(com.mortos).toBe(0);
  }, TIMEOUT_DA_CORRIDA);
});
