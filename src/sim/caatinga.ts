/**
 * I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE — a especie de cada arvore e a arvore seca, regra de jogo. As duas sao
 * funcao do tile (e do tick, a seca); nada disso mora no `GameState`. Eram da tela (`especieDoTile` em
 * `render/vento.ts`, `vegetacaoSeca` em `render/caatinga.ts`); a sim passou a precisar delas porque o lenhador so
 * corta o juazeiro verde, e a tela le as mesmas funcoes. Os numeros sao de `data/resources.json: tipos.<tipo>.especies`.
 */
import { gameData } from './data';
import type { EspeciesDoRecurso, GameData } from './data/types';
import { faseNoTick, pesoDoInverno } from './clima';
import type { FaseDoClima } from './clima';
import type { RecursoNoTile } from './state';

/** O hash do tile que sorteia a especie: o mesmo da tela desde a D-TELA-CACTO-NO-VENTO. */
export function hashDaEspecie(gx: number, gy: number): number {
  return (Math.imul(gx + 1, 73_856_093) ^ Math.imul(gy + 1, 19_349_663)) >>> 0;
}

/** O hash do tile com semente (o dos enfeites): da a ordem em que cada tile seca. */
export function hashComSemente(gx: number, gy: number, semente: number): number {
  let h = (Math.imul(gx, 0x1f123bb5) ^ Math.imul(gy, 0x5f356495) ^ semente) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function especiesDoTipo(tipo: string, dados: GameData = gameData): EspeciesDoRecurso | null {
  return dados.recursos.tipos[tipo]?.especies ?? null;
}

/** Onde comeca a contagem do sorteio por tile (`especies.origem`; ausente no dado, o canto do mapa). A mata e do MUNDO, e
 *  nao do canto da grade: quem desloca o mapa inteiro (`tools/transladar-mundo.js`) desloca a origem, e cada arvore continua
 *  a mesma. */
const CANTO_DO_MAPA = { gx: 0, gy: 0 };
export function origemDoSorteio(tipo: string, dados: GameData = gameData): { readonly gx: number; readonly gy: number } {
  return especiesDoTipo(tipo, dados)?.origem ?? CANTO_DO_MAPA;
}

/** A especie da arvore no tile, ou `null` para o tipo sem especies. A plantada pelo lenhador e sempre `plantada`. */
export function especieNoTile(
  gx: number, gy: number, recurso: Pick<RecursoNoTile, 'tipo' | 'semeadoEm'>, dados: GameData = gameData,
): string | null {
  const especies = especiesDoTipo(recurso.tipo, dados);
  if (especies === null || especies.lista.length === 0) return null;
  if (recurso.semeadoEm !== undefined) return especies.plantada;
  const { origem } = especies;
  return especies.lista[hashDaEspecie(gx - origem.gx, gy - origem.gy) % especies.lista.length] ?? null;
}

/** Quantos dos `degraus` da secagem a fase ja andou: 0 no inverno, todos na seca. */
export function degrauDaSecagem(fase: FaseDoClima | null, secagem: EspeciesDoRecurso['secagem']): number {
  return fase === null ? 0 : Math.floor((1 - pesoDoInverno(fase)) * secagem.degraus);
}

/** O tile ja secou no degrau: cada tile tem a sua vez, fixa nos dois sentidos da transicao. `gx` e `gy` contam da origem do
 *  sorteio (`origemDoSorteio`). */
export function secoNoDegrau(gx: number, gy: number, degrau: number, secagem: EspeciesDoRecurso['secagem']): boolean {
  return degrau > 0 && hashComSemente(gx, gy, secagem.semente) / 0x100000000 < degrau / secagem.degraus;
}

/** A arvore do tile esta seca no tick (o tipo sem especies nunca seca). */
export function secaNoTick(gx: number, gy: number, tipo: string, tick: number, dados: GameData = gameData): boolean {
  const especies = especiesDoTipo(tipo, dados);
  if (especies === null) return false;
  const { origem } = especies;
  return secoNoDegrau(gx - origem.gx, gy - origem.gy, degrauDaSecagem(faseNoTick(tick, dados), especies.secagem), especies.secagem);
}

/** O lenhador pode cortar: especie cortavel e nao seca no tick. O tipo sem especies nao tem essa restricao. */
export function especieColhivel(
  gx: number, gy: number, recurso: Pick<RecursoNoTile, 'tipo' | 'semeadoEm'>, tick: number, dados: GameData = gameData,
): boolean {
  const especies = especiesDoTipo(recurso.tipo, dados);
  if (especies === null) return true;
  const especie = especieNoTile(gx, gy, recurso, dados);
  return especie !== null && especies.cortaveis.includes(especie) && !secaNoTick(gx, gy, recurso.tipo, tick, dados);
}
