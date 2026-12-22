/**
 * K-COMBATE-GRUPO-PERMANENTE e K-COMBATE-PARAR-DIVIDIR-JUNTAR — da mao do jogador para os bandos da sim: quem o clique
 * escolhe, e o que Parar, Dividir e Juntar mandam para a tropa que esta na mao. Puro: le o estado e devolve comandos.
 *
 * A mao guarda homens, e a ordem e do bando. Bando inteiro na mao recebe a ordem dele; parte de um bando recebe uma marcha,
 * que na sim ja forma bando novo com os escolhidos.
 */
import type { Command } from '../sim/commands';
import type { GameData } from '../sim/data/types';
import type { GameState, GrupoMilitar } from '../sim/state';
import { direcaoDe } from '../sim/combate';
import { grupoDaUnidade } from '../sim/grupos';
import { quemAceitaOrdem } from './formacao';

/** O clique num soldado escolhe o bando dele, com o lider primeiro. */
export function bandoDoSoldado(estado: GameState, id: string): readonly string[] {
  return grupoDaUnidade(estado, id)?.membros ?? [id];
}

interface NaMao {
  readonly bando: GrupoMilitar;
  readonly homens: readonly string[];
  readonly inteiro: boolean;
}

/** Os bandos com gente na mao, na ordem em que ela os pegou. */
function bandosNaMao(estado: GameState, ids: readonly string[], dados: GameData): NaMao[] {
  const aceitam = new Set(quemAceitaOrdem(estado, ids, dados));
  const porBando = new Map<string, string[]>();
  for (const id of aceitam) {
    const g = grupoDaUnidade(estado, id);
    if (g === null) continue;
    const lista = porBando.get(g.id);
    if (lista === undefined) porBando.set(g.id, [id]);
    else lista.push(id);
  }
  return [...porBando].map(([idDoBando, homens]) => {
    const bando = estado.grupos?.lista.find((g) => g.id === idDoBando) as GrupoMilitar;
    return { bando, homens, inteiro: homens.length === bando.membros.length };
  });
}

/** Marcha para o tile do primeiro: junta os escolhidos ali, sem mudar a frente. */
function juntoDoPrimeiro(estado: GameState, homens: readonly string[]): Command[] {
  const lider = estado.unidades.porId[homens[0] ?? ''];
  return lider === undefined ? [] : [{ type: 'MoveUnits', unidades: homens, destino: { gx: lider.gx, gy: lider.gy }, direcao: direcaoDe(lider) }];
}

export function ordensDeParar(estado: GameState, ids: readonly string[], dados: GameData): Command[] {
  return bandosNaMao(estado, ids, dados)
    .flatMap(({ bando, homens, inteiro }): Command[] => (inteiro ? [{ type: 'HaltGroup', grupo: bando.id }] : juntoDoPrimeiro(estado, homens)));
}

/** Divide cada bando inteiro com dois homens ou mais. */
export function ordensDeDividir(estado: GameState, ids: readonly string[], dados: GameData): Command[] {
  return bandosNaMao(estado, ids, dados)
    .flatMap(({ bando, inteiro }): Command[] => (inteiro && bando.membros.length > 1 ? [{ type: 'SplitGroup', grupo: bando.id }] : []));
}

/** Junta, classe por classe, os que estao na mao vindos de bandos diferentes: os inteiros entram no primeiro; com algum pela
 *  metade, os escolhidos formam um bando novo em volta do primeiro. */
export function ordensDeJuntar(estado: GameState, ids: readonly string[], dados: GameData): Command[] {
  const porClasse = new Map<string, NaMao[]>();
  for (const x of bandosNaMao(estado, ids, dados)) porClasse.set(x.bando.classe, [...(porClasse.get(x.bando.classe) ?? []), x]);
  return [...porClasse.values()].flatMap((lista): Command[] => {
    const [primeiro, ...outros] = lista;
    if (primeiro === undefined || outros.length === 0) return [];
    if (lista.every((x) => x.inteiro)) return outros.map((x) => ({ type: 'LinkGroups', de: x.bando.id, para: primeiro.bando.id }));
    return juntoDoPrimeiro(estado, lista.flatMap((x) => x.homens));
  });
}

/** Quantos por fileira a tropa na mao usa agora, quando ela e um bando so; `null`: mais de um, ou parte de um. */
export function colunasDoBando(estado: GameState, ids: readonly string[], dados: GameData): number | null {
  const [unico, outro] = bandosNaMao(estado, ids, dados);
  return unico !== undefined && outro === undefined && unico.inteiro ? unico.bando.colunas : null;
}

/** Depois de dividir, a mao fica com os bandos de antes: assim a ordem seguinte ja vale so para uma das metades. */
export function restoDaDivisao(estado: GameState, bandos: readonly string[]): readonly string[] {
  return bandos.flatMap((id) => estado.grupos?.lista.find((g) => g.id === id)?.membros ?? []);
}
