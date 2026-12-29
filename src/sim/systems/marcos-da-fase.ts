/**
 * K-COMBATE-FASE-COM-MARCOS — o que a fase conta alem das ondas: a fuga de quem se quer capturar, o portao que abre por um tempo
 * e os marcos (tempo, predio ferido ou caido, onda vencida, area alcancada) em que o roteiro fala.
 *
 * - FUGA: calma ate a tropa do jogador chegar a `raioDaAmeaca_tiles`; `preparo` ticks de aviso; e corre pela rota. Com tropa do
 *   jogador a `raioDoCerco_tiles` ela para onde esta (so cercada da para capturar), e volta a correr quando o cerco se abre.
 * - PORTAO: fechado, cada tile dele tem um recurso que nao deixa passar, como a arvore em pe. Abrir e tirar o recurso; fechar e
 *   por de volta, e espera o ultimo sair de cima. Assim o caminho, a construcao e a nevoa nao ganham regra nova.
 * - MARCO: acontece uma vez, no tick em que a condicao vale, e sai em `phase-milestone`. A sim nao sabe o que a tela diz nele.
 */
import type { FaseData, FugaDaFaseData, GameData, MomentoDaFuga, PortaoDaFaseData, QuandoDoMarco } from '../data/types';
import type { EstadoDaFase, GameEvent, GameState, Unidade } from '../state';
import { direcaoAproximada, direcaoDe } from '../combate';
import { classeDaUnidade } from '../condicao';
import { chavesDoPortao, comPortaoTrancado } from '../fase';
import { hpTotalDoTipo } from '../obra';
import { FSM_MARCHANDO } from './marcha';
import { mandarMarchar, tileDeParada } from './grupos';

interface Ponto { readonly gx: number; readonly gy: number }
const longe = (a: Ponto, b: Ponto): number => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy));
const vivas = (s: GameState): Unidade[] => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u): u is Unidade => u !== undefined);
const tropaDe = (s: GameState, lados: readonly number[], dados: GameData): Unidade[] =>
  vivas(s).filter((u) => lados.includes(u.lado) && classeDaUnidade(u.tipo, dados) === 'militar');

/** Quem foge, ou `null` se ja nao vive. */
export const quemFoge = (s: GameState, f: FugaDaFaseData): Unidade | null => vivas(s).find((u) => u.lado === f.lado && u.tipo === f.unidade) ?? null;

function andarAFuga(s: GameState, estado: EstadoDaFase, f: FugaDaFaseData, dados: GameData, tick: number): { readonly s: GameState; readonly estado: EstadoDaFase } {
  const u = quemFoge(s, f);
  const antes = estado.fuga;
  if (u === null || antes?.momento === 'escapou') return { s, estado };
  const perto = Math.min(...tropaDe(s, s.ladosHumanos, dados).map((m) => longe(m, u)));
  const vira = (momento: MomentoDaFuga, trecho = 0, novo = s): { s: GameState; estado: EstadoDaFase } =>
    ({ s: novo, estado: { ...estado, fuga: { momento, desde: tick, trecho } } });
  if (antes === undefined) return perto <= f.raioDaAmeaca_tiles ? vira('preparo') : { s, estado };
  if (antes.momento === 'preparo' && tick - antes.desde < f.preparo) return { s, estado };
  const chegou = longe(u, f.rota[antes.trecho] as Ponto) <= f.raioDoPonto_tiles;
  const trecho = antes.trecho + (chegou ? 1 : 0);
  const ponto = f.rota[trecho];
  if (ponto === undefined) return vira('escapou', antes.trecho);
  const marchar = (para: Ponto): GameState => mandarMarchar(s, [u.id], para, direcaoAproximada(tileDeParada(u), para) ?? direcaoDe(u), undefined, dados);
  if (perto <= f.raioDoCerco_tiles) return antes.momento === 'cercada' ? { s, estado } : vira('cercada', trecho, marchar(tileDeParada(u)));
  // parada no meio do caminho (o passo estava tomado, ou a ordem acabou): sai de novo
  if (antes.momento === 'correndo') {
    return u.fsm === FSM_MARCHANDO && !chegou ? { s, estado } : { s: marchar(ponto), estado: { ...estado, fuga: { ...antes, trecho } } };
  }
  return vira('correndo', trecho, marchar(ponto));
}

function andarOPortao(s: GameState, estado: EstadoDaFase, p: PortaoDaFaseData, dados: GameData, decorrido: number): { readonly s: GameState; readonly estado: EstadoDaFase } {
  switch (estado.portao) {
    case 'trancado': return decorrido < p.avisa ? { s, estado } : { s, estado: { ...estado, portao: 'aviso' } };
    case 'aviso': {
      if (decorrido < p.abre) return { s, estado };
      const recursos = { ...s.recursos };
      for (const k of chavesDoPortao(p)) delete recursos[k];
      return { s: { ...s, recursos }, estado: { ...estado, portao: 'aberto' } };
    }
    case 'aberto': return decorrido < p.vaiFechar ? { s, estado } : { s, estado: { ...estado, portao: 'fechando' } };
    case 'fechando': {
      if (decorrido < p.fecha) return { s, estado };
      const tiles = new Set(chavesDoPortao(p));
      const embaixo = vivas(s).some((u) => tiles.has(`${String(u.gx)},${String(u.gy)}`) || (u.fsmData.caminho?.[0] !== undefined && tiles.has(`${String(u.fsmData.caminho[0].gx)},${String(u.fsmData.caminho[0].gy)}`)));
      return embaixo ? { s, estado } : { s: comPortaoTrancado(s, p, dados), estado: { ...estado, portao: 'fechado' } };
    }
    default: return { s, estado };
  }
}

function aconteceu(s: GameState, antes: EstadoDaFase, estado: EstadoDaFase, fase: FaseData, q: QuandoDoMarco, dados: GameData, decorrido: number): boolean {
  switch (q.tipo) {
    case 'tempo': return decorrido >= q.tick;
    case 'predio-caido': {
      const noComeco = (fase.lados.find((l) => l.lado === q.lado)?.predios ?? []).filter((p) => p.id === q.predio).length;
      const dePe = s.predios.ordem.filter((id) => { const p = s.predios.porId[id]; return p !== undefined && p.lado === q.lado && p.tipo === q.predio; }).length;
      return noComeco - dePe >= q.quantos;
    }
    case 'predio-ferido': return s.predios.ordem.some((id) => {
      const p = s.predios.porId[id];
      return p?.estado === 'completo' && p.lado === q.lado && p.tipo === q.predio && p.hp * 100 <= hpTotalDoTipo(p.tipo, dados) * q.porcento;
    });
    case 'onda-vencida': return estado.ondasDisparadas >= q.onda && !estado.tropasDasOndas.some((id) => s.unidades.porId[id] !== undefined);
    case 'area-alcancada': return tropaDe(s, [q.lado], dados).some((u) => longe(u, q) <= q.raio_tiles);
    // o momento passa por aqui no tick em que comeca: dois na mesma volta (cercada e solta) contam os dois
    case 'fuga': return estado.fuga?.momento === q.momento && estado.fuga !== antes.fuga;
    case 'portao': return estado.portao === q.momento && estado.portao !== antes.portao;
    case 'investida-final': return s.ia?.[String(q.lado)]?.campanha?.investidaFinal !== undefined;
  }
}

/** Um tick da fuga, do portao e dos marcos, depois das ondas e das contagens. */
export function andarOsMarcos(
  state: GameState, antes: EstadoDaFase, depois: EstadoDaFase, fase: FaseData, dados: GameData, tick: number,
): { readonly state: GameState; readonly estado: EstadoDaFase; readonly events: readonly GameEvent[] } {
  let r = { s: state, estado: depois };
  const decorrido = tick - depois.inicio;
  if (fase.fuga !== undefined) r = andarAFuga(r.s, r.estado, fase.fuga, dados, tick);
  if (fase.portao !== undefined) r = andarOPortao(r.s, r.estado, fase.portao, dados, decorrido);
  const novos = fase.marcos.filter((m) => r.estado.marcos?.[m.id] === undefined && aconteceu(r.s, antes, r.estado, fase, m.quando, dados, decorrido));
  if (novos.length === 0) return { state: r.s, estado: r.estado, events: [] };
  const marcos = { ...r.estado.marcos };
  for (const m of novos) marcos[m.id] = tick;
  return { state: r.s, estado: { ...r.estado, marcos }, events: novos.map((m) => ({ type: 'phase-milestone', marco: m.id })) };
}
