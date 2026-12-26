/**
 * K-OBRA-SAIDA-DO-CANTEIRO (BUILD_PLAN.md, Fase K) — a planta foi marcada em cima do carregador, e a saida dele passa pela celula do
 * obreiro que espera o material. Sem outro posto e sem troca possivel, os dois ficavam ali para sempre, e a obra tambem.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { ehObreiroNoPosto } from '../src/sim/colisao';
import type { TileDeGrid } from '../src/sim/estradas';
import { tilesDaPorta } from '../src/sim/estradas';
import { caixaDoPredio } from '../src/sim/footprint';
import { postosDaObra } from '../src/sim/jobs';
import { buscarCaminho, passoAndavel } from '../src/sim/pathfinding';
import type { GameState, PredioEmObra, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { naVila } from './helpers/ancoras';
import { armazemDoCenario, comEstradas, comObra, comUnidadeEm, inicial, laborersDoCenario, semAUnidade, serfsDoCenario } from './helpers/jobs-cenario';
import { violacoesDaColisao, violacoesDeInvariantes } from './helpers/jobs-invariantes';
import { violacoesDaFsmDoLaborer } from './helpers/laborer-invariantes';

const ID = 'obra-a';
const mesmo = (a: TileDeGrid, b: TileDeGrid): boolean => a.gx === b.gx && a.gy === b.gy;
const um = (s: GameState, id: string): Unidade => s.unidades.porId[id] as Unidade;
const obraDe = (s: GameState): PredioEmObra => s.predios.porId[ID] as PredioEmObra;

/** O obreiro no posto, esperando; o carregador numa celula da planta ao lado dele, com a saida pelo posto; nos outros postos, rua. */
function carregadorNoCanteiro(): { s: GameState; obreiro: string; serf: string; posto: TileDeGrid } {
  let s = comObra(inicial, ID, { ...naVila(-3, 4), faltam: { timber: 30 } });
  const [obreiro, outro] = laborersDoCenario(s) as [string, string];
  s = semAUnidade(s, outro);
  for (let i = 0; i < 300 && !ehObreiroNoPosto(um(s, obreiro)); i += 1) s = step(s, []);
  const caixa = caixaDoPredio(obraDe(s), gameData);
  if (caixa === null) throw new Error('fixture: obra sem caixa');
  const naPlanta = (t: TileDeGrid): boolean => t.gx >= caixa.x0 && t.gx < caixa.x1 && t.gy >= caixa.y0 && t.gy < caixa.y1;
  const aoLado = (t: TileDeGrid): TileDeGrid | undefined => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ gx: t.gx + (x as number), gy: t.gy + (y as number) })).find(naPlanta);
  // um posto que encosta na planta de lado (o da quina nao da passo reto)
  const posto = postosDaObra(s, obraDe(s)).find((t) => aoLado(t) !== undefined);
  if (posto === undefined) throw new Error('fixture: nenhum posto encosta na planta');
  const dentro = aoLado(posto) as TileDeGrid;
  s = comUnidadeEm(s, obreiro, posto.gx, posto.gy);
  s = { ...s, unidades: { ...s.unidades, porId: { ...s.unidades.porId, [obreiro]: { ...um(s, obreiro), fsm: 'esperando_material', fsmData: { ...um(s, obreiro).fsmData, posto } } } } };
  s = comEstradas(s, postosDaObra(s, obraDe(s)).filter((t) => !mesmo(t, posto)));
  const serf = serfsDoCenario(s)[0] as string;
  s = comUnidadeEm(s, serf, dentro.gx, dentro.gy);
  const armazem = armazemDoCenario(s);
  const resto = buscarCaminho(s, posto, tilesDaPorta(armazem), 'livre');
  if (resto === null) throw new Error('fixture: sem caminho ate o armazem');
  const preso: Unidade = { ...um(s, serf), fsm: 'devolvendo', fsmData: { carga: 'timber', armazem: armazem.id, caminho: [posto, ...resto.tiles], progresso: 0 } };
  return { s: { ...s, unidades: { ...s.unidades, porId: { ...s.unidades.porId, [serf]: preso } } }, obreiro, serf, posto };
}

describe('K-OBRA-SAIDA-DO-CANTEIRO', () => {
  it('o obreiro da um passo de lado, o carregador sai da planta, e o obreiro volta ao posto com a mesma tarefa', () => {
    const cena = carregadorNoCanteiro();
    let s = cena.s;
    const { obreiro, serf, posto } = cena;
    const tarefa = um(s, obreiro).fsmData.tarefa;
    // a premissa: a troca de lugar nao cabe, porque a celula do carregador e da planta
    expect(passoAndavel(s, posto, um(s, serf), 'livre', gameData)).toBe(false);
    const violacoes: string[] = [];
    let saiu = -1;
    for (let i = 0; i < gameData.movimento.colisaoCivil.ticksPrazoDeProgresso && saiu < 0; i += 1) {
      s = step(s, []);
      violacoes.push(...violacoesDaColisao(s), ...violacoesDeInvariantes(s), ...violacoesDaFsmDoLaborer(s));
      if (mesmo(um(s, serf), posto)) saiu = i + 1;
    }
    expect(saiu, `carregador ${JSON.stringify(um(s, serf))}`).toBeGreaterThan(0);
    for (let i = 0; i < 80 && !ehObreiroNoPosto(um(s, obreiro)); i += 1) {
      s = step(s, []);
      violacoes.push(...violacoesDaColisao(s), ...violacoesDeInvariantes(s), ...violacoesDaFsmDoLaborer(s));
    }
    expect(ehObreiroNoPosto(um(s, obreiro))).toBe(true);
    expect(um(s, obreiro).fsmData.posto).toEqual(posto);
    expect(um(s, obreiro).fsmData.tarefa).toBe(tarefa);
    expect(violacoes).toEqual([]);
  });
});
