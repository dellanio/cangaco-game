/**
 * K-IA-INVESTIDA-FINAL (decisao do operador, 2026-12-27) — quem ficou sem tropa e sem ouro para formar mais nao ganha nem perde, e a
 * partida nao acabava. Onde o dado da fase manda (`investidaFinal` no roteiro da IA), depois da ultima onda a guarda larga os postos e vai
 * a vila, e o quartel dela manda gente ate o teto do dado. Sem guarda e sem quartel, a ultima onda da fase chega de novo: a partida acaba.
 * Dispara uma vez e nao volta atras: quem chegou aqui nao tem como se refazer.
 */
import type { AndamentoDaIADaFase, GameEvent, GameState, Unidade } from '../state';
import type { GameData, IADaFaseData } from '../data/types';
import { classeDaUnidade } from '../condicao';
import { custoDeTreino, filaDaEscola } from '../escola';
import { ehAlvoDeCaptura, faseDaCampanha } from '../fase';
import { ehQuartelCompleto, recrutasNoQuartel } from '../quartel';
import { emAtaque, partirParaOAtaque } from './ataque';
import { nascerOnda } from './nascer-onda';

const RECRUTA = 'recruit';
const OURO = 'gold';

/** O `lado` nao tem ninguem armado, nem recruta (andando, no quartel ou em treino), nem ouro que ainda sirva. Ouro sem escola de pe so
 *  serve enquanto houver obreiro para levantar uma. */
export function semComoReagir(state: GameState, lado: number, dados: GameData): boolean {
  let ouro = 0;
  let obreiro = false;
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u === undefined || u.lado !== lado) continue;
    if (u.tipo === RECRUTA || classeDaUnidade(u.tipo, dados) === 'militar') return false;
    if (u.fsmData.carga === OURO) ouro += 1;
    obreiro ||= u.tipo === 'laborer';
  }
  let escola = false;
  for (const id of state.predios.ordem) {
    const p = state.predios.porId[id];
    if (p === undefined || p.lado !== lado || p.estado !== 'completo') continue;
    if (ehQuartelCompleto(p) && recrutasNoQuartel(p) > 0) return false;
    if (p.tipo === 'schoolhouse') {
      escola = true;
      if (filaDaEscola(state, id).some((i) => i.estado === 'treinando' && i.unidade === RECRUTA)) return false;
    }
    ouro += (p.estoque.entrada[OURO] ?? 0) + (p.estoque.saida[OURO] ?? 0);
  }
  return ouro < custoDeTreino(dados) || !(escola || obreiro);
}

/** Um tick da investida do `lado`: decide se comeca e, comecada, poe a caminho quem esta parado. Fora dela devolve o que recebeu. */
export function andarAInvestida(
  state: GameState, lado: number, roteiro: IADaFaseData, and: AndamentoDaIADaFase, tick: number, dados: GameData,
  alvoDoAtaque: (s: GameState, grupo: readonly Unidade[], lado: number, d: GameData) => string | null,
): { readonly state: GameState; readonly and: AndamentoDaIADaFase; readonly events: readonly GameEvent[] } {
  const f = state.fase;
  if (roteiro.investidaFinal === undefined || f === undefined) return { state, and, events: [] };
  const ondas = faseDaCampanha(f.id, dados).ondas;
  const comeca = and.investidaFinal === undefined;
  if (comeca && (f.ondasDisparadas < ondas.length || !state.ladosHumanos.every((h) => semComoReagir(state, h, dados)))) return { state, and, events: [] };
  const daGuarda = state.unidades.ordem.map((id) => state.unidades.porId[id])
    .filter((u): u is Unidade => u !== undefined && u.lado === lado && classeDaUnidade(u.tipo, dados) === 'militar' && !ehAlvoDeCaptura(state, u, dados));
  const ia = state.ia?.[String(lado)];
  let atual = comeca && ia !== undefined ? { ...state, ia: { ...state.ia, [String(lado)]: { ...ia, posicoes: [] } } } : state;
  const ultima = ondas.at(-1);
  const semNinguem = daGuarda.length === 0 && !state.predios.ordem.some((id) => { const p = state.predios.porId[id]; return p?.lado === lado && ehQuartelCompleto(p); });
  let homens: readonly Unidade[] = daGuarda;
  if (semNinguem && ultima !== undefined) ({ state: atual, nascidas: homens } = nascerOnda(atual, ultima, dados));
  const noAtaque = emAtaque(atual);
  const parados = homens.filter((u) => u.fsm === 'ocioso' && !noAtaque.has(u.id));
  const alvo = parados.length === 0 ? null : alvoDoAtaque(atual, parados, lado, dados);
  if (alvo !== null) atual = partirParaOAtaque(atual, parados.map((u) => u.id), { predio: alvo }, dados);
  return {
    state: atual, and: comeca ? { ...and, investidaFinal: tick } : and,
    events: comeca || semNinguem ? [{ type: 'wave-arrived', atacante: lado, unidades: homens.length }] : [],
  };
}
