import { custoDoPassoDaUnidade } from '../carga';
/**
 * O movimento compartilhado por qualquer unidade com FSM (serf, e agora laborer — F11c).
 * Extraido de `systems/serfs.ts` sem mudar corpo: era privado ali, ganhou o segundo
 * consumidor (PROGRESS.md previa "extrair la, quando houver o segundo consumidor").
 *
 * `fsmData.caminho` (tiles a andar, sem o atual) e `fsmData.progresso` (ticks no passo em
 * curso). O passo custa `custoDoPasso` (dado); ao completa-lo a unidade passa ao tile seguinte.
 */
import type { DadosDaFsm, GameEvent, GameState, Predio, Unidade } from '../state';
import type { GameData } from '../data/types';
import type { TileDeGrid } from '../estradas';
import { passoAndavel } from '../pathfinding';
import { classeDaUnidade } from '../condicao';
import { colisaoCivilLigada, largadaCivil, largou } from '../colisao';
import type { ResultadoDeSistema } from '../systems/jobs';

type Passo = ResultadoDeSistema;

/** Monta `fsmData` OMITINDO o que falta (o JSON perderia um `undefined`; e o tipo o proibe). */
export function dadosDaFsm(d: {
  readonly tarefa?: string; readonly carga?: string; readonly caminho?: readonly TileDeGrid[];
  readonly progresso?: number; readonly armazem?: string; readonly posto?: TileDeGrid | undefined;
}): DadosDaFsm {
  return {
    ...(d.tarefa === undefined ? {} : { tarefa: d.tarefa }),
    ...(d.carga === undefined ? {} : { carga: d.carga }),
    ...(d.caminho === undefined ? {} : { caminho: [...d.caminho] }),
    ...(d.progresso === undefined ? {} : { progresso: d.progresso }),
    ...(d.armazem === undefined ? {} : { armazem: d.armazem }),
    ...(d.posto === undefined ? {} : { posto: d.posto }),
  };
}

/**
 * Copia na escrita, uma vez por etapa do tick. Dentro de `step` (e so la), o mapa `porId` que um `comUnidade`
 * da mesma etapa (um sistema, um comando: `tick.ts etapa`) ja copiou e reaproveitado: so essa etapa o conhece, e
 * o estado que entrou nela continua intacto. Antes, cada unidade alterada copiava o mapa inteiro (O(n) por unidade, O(n^2) por tick: 1/3 do
 * tick com 300 unidades). Fora de `step`, copia sempre, como antes.
 */
let geracao = 0;
let dentroDoStep = false;
const copiadoNaGeracao = new WeakMap<object, number>();
export function abrirTickDeEscrita(): void { geracao += 1; dentroDoStep = true; }
export function fecharTickDeEscrita(): void { dentroDoStep = false; }
/** Uma etapa nova dentro do tick (um sistema, um comando): o que a etapa anterior copiou nao muda mais. */
export function novaEtapaDeEscrita(): void { geracao += 1; }

export function comUnidade(state: GameState, unidade: Unidade): GameState {
  const porId = state.unidades.porId;
  if (dentroDoStep && copiadoNaGeracao.get(porId) === geracao) {
    (porId as Record<string, Unidade>)[unidade.id] = unidade;
    return { ...state, unidades: { ...state.unidades, porId } };
  }
  const novo = { ...porId, [unidade.id]: unidade };
  if (dentroDoStep) copiadoNaGeracao.set(novo, geracao);
  return { ...state, unidades: { ...state.unidades, porId: novo } };
}

/** Troca um predio no estado. Era privado em `systems/laborers.ts` (F11c) e
 *  subiu aqui ao ganhar o segundo consumidor (F14), como `andar`/`chegou`
 *  subiram de `systems/serfs.ts`. */
export function comPredio(state: GameState, predio: Predio): GameState {
  return { ...state, predios: { ...state.predios, porId: { ...state.predios.porId, [predio.id]: predio } } };
}

export const noTile = (u: Unidade): TileDeGrid => ({ gx: u.gx, gy: u.gy });

export const ocioso = (u: Unidade): Unidade => ({ ...u, fsm: 'ocioso', fsmData: {} });

export function ficarOcioso(state: GameState, u: Unidade, eventos: readonly GameEvent[] = []): Passo {
  return { state: comUnidade(state, ocioso(u)), events: eventos };
}

/**
 * C-MOVIMENTO-01 — algum OUTRO militar OCUPA o tile? A ocupacao e a do KaM (`UnitWalk` move a
 * ocupacao no INICIO do passo): quem esta no meio de um passo ocupa o tile para onde vai, e ja
 * liberou o de onde sai; quem esta parado ocupa o proprio tile. Assim a coluna flui colada.
 */
export function militarOcupa(state: GameState, tile: TileDeGrid, quem: string, dados: GameData): boolean {
  for (const id of state.unidades.ordem) {
    if (id === quem) continue;
    const o = state.unidades.porId[id];
    if (o === undefined || classeDaUnidade(o.tipo, dados) !== 'militar') continue;
    const indo = o.fsmData.caminho?.[0];
    const aqui = indo !== undefined && (o.fsmData.progresso ?? 0) > 0 ? indo : noTile(o);
    if (aqui.gx === tile.gx && aqui.gy === tile.gy) return true;
  }
  return false;
}

/** C-MOVIMENTO-01 — todo OUTRO militar no tile ja o deixou (esta no meio de um passo para
 *  fora) e ainda nao chegou ao ponto de segurar: o tile se libera sozinho, sem desvio. */
function saiAndandoLivre(state: GameState, tile: TileDeGrid, quem: string, dados: GameData): boolean {
  for (const id of state.unidades.ordem) {
    if (id === quem) continue;
    const o = state.unidades.porId[id];
    if (o === undefined || o.gx !== tile.gx || o.gy !== tile.gy || classeDaUnidade(o.tipo, dados) !== 'militar') continue;
    const saindo = o.fsmData.caminho?.[0] !== undefined && (o.fsmData.progresso ?? 0) > 0;
    if (!saindo || (o.fsmData.bloqueado ?? 0) > 0) return false;
  }
  return true;
}

/** C5 — algum OUTRO militar esta no tile? (GDD §6.4: "militares colidem"; civil nao conta.) */
function temOutroMilitar(
  state: GameState, tile: TileDeGrid, quem: string, dados: GameData, parceiro: string | null = null,
): boolean {
  for (const id of state.unidades.ordem) {
    if (id === quem || id === parceiro) continue;
    const o = state.unidades.porId[id];
    if (o !== undefined && o.gx === tile.gx && o.gy === tile.gy && classeDaUnidade(o.tipo, dados) === 'militar') return true;
  }
  return false;
}

const VIZINHOS_8: readonly TileDeGrid[] = [
  { gx: 0, gy: -1 }, { gx: 1, gy: -1 }, { gx: 1, gy: 0 }, { gx: 1, gy: 1 },
  { gx: 0, gy: 1 }, { gx: -1, gy: 1 }, { gx: -1, gy: 0 }, { gx: -1, gy: -1 },
];

/** C5 — o militar que esta PARADO (sem caminho) no tile, ou null. */
export function militarParadoEm(state: GameState, tile: TileDeGrid, quem: string, dados: GameData): Unidade | null {
  for (const id of state.unidades.ordem) {
    if (id === quem) continue;
    const o = state.unidades.porId[id];
    if (o !== undefined && o.gx === tile.gx && o.gy === tile.gy && classeDaUnidade(o.tipo, dados) === 'militar'
      // C-MOVIMENTO-02: quem tem `alvoTile` so esta entre duas rotas (acabou de receber a
      // ordem ou a troca de vaga), nao parado: trata-lo como parado largava o vizinho longe
      && (o.fsmData.caminho ?? []).length === 0 && o.fsmData.alvoTile === undefined) return o;
  }
  return null;
}

/**
 * C5 — o DESVIO do KaM ("Go around busy units", `AVOID_TIMEOUT`): uma busca em largura do
 * tile atual ao destino que trata os tiles de militares como bloqueados, numa caixa que cobre
 * os dois com `margemDoDesvioMilitar` tiles de folga (limite de busca). Vizinhanca 8 em ordem
 * fixa, passo pelo `passoAndavel` do A*: deterministico. Devolve o caminho SEM o tile atual,
 * ou `null` se nao ha como contornar dentro da caixa.
 */
function desvio(
  state: GameState, u: Unidade, destino: TileDeGrid, dados: GameData, soParados = false,
): readonly TileDeGrid[] | null {
  const ocupado = new Set<string>();
  for (const id of state.unidades.ordem) {
    const o = state.unidades.porId[id];
    if (o === undefined || id === u.id || classeDaUnidade(o.tipo, dados) !== 'militar') continue;
    // C-MOVIMENTO-02: `soParados` pergunta pela PAREDE, sem contar quem esta de passagem
    if (!soParados || militarParadoEm(state, noTile(o), u.id, dados) !== null) ocupado.add(`${o.gx},${o.gy}`);
  }
  const m = dados.movimento.margemDoDesvioMilitar;
  const x0 = Math.min(u.gx, destino.gx) - m;
  const x1 = Math.max(u.gx, destino.gx) + m;
  const y0 = Math.min(u.gy, destino.gy) - m;
  const y1 = Math.max(u.gy, destino.gy) + m;
  const chave = (t: TileDeGrid): string => `${t.gx},${t.gy}`;
  const veio = new Map<string, TileDeGrid | null>([[chave(u), null]]);
  const fila: TileDeGrid[] = [noTile(u)];
  for (let k = 0; k < fila.length; k += 1) {
    const aqui = fila[k] as TileDeGrid;
    if (aqui.gx === destino.gx && aqui.gy === destino.gy) {
      const caminho: TileDeGrid[] = [];
      for (let t: TileDeGrid | null = aqui; t !== null && chave(t) !== chave(u); t = veio.get(chave(t)) ?? null) caminho.unshift(t);
      return caminho;
    }
    for (const d of VIZINHOS_8) {
      const t = { gx: aqui.gx + d.gx, gy: aqui.gy + d.gy };
      if (t.gx < x0 || t.gx > x1 || t.gy < y0 || t.gy > y1 || veio.has(chave(t)) || ocupado.has(chave(t))) continue;
      if (!passoAndavel(state, aqui, t, 'livre', dados)) continue;
      veio.set(chave(t), aqui);
      fila.push(t);
    }
  }
  return null;
}

/**
 * C-MOVIMENTO-02 — o militar parado com quem `u` troca de vaga, ou null. Vale quando `u`
 * chegou ao fim da espera (`ticksDesvioMilitar`), o tile seguinte tem um militar PARADO do
 * mesmo lado, o destino esta vazio e nem contando so os parados ha contorno: ele esta
 * emparedado pela tropa que chegou antes (a vaga de dentro da formacao). Sem a troca,
 * `esperarOuDesviar` tenta de novo para sempre.
 */
export function vagaEmparedadaPor(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  const destino = caminho[caminho.length - 1];
  if (proximo === undefined || destino === undefined || caminho.length === 1) return null;
  if ((u.fsmData.progresso ?? 0) !== 0 || (u.fsmData.bloqueado ?? 0) + 1 < dados.movimento.ticksDesvioMilitar) return null;
  const parado = militarParadoEm(state, proximo, u.id, dados);
  if (parado === null || parado.lado !== u.lado) return null;
  // a vaga VAZIA e sem caminho mesmo contando so os parados: so assim e parede. Com gente de
  // passagem a espera resolve, e a troca tiraria do lugar quem ja estava na formacao
  if (militarOcupa(state, destino, u.id, dados)) return null;
  return desvio(state, u, destino, dados, true) === null ? parado : null;
}

/** BUG-TROPA-PRESA-NA-VARREDURA, emenda 14a — `u` nao tem contorno ate `destino` contando TODOS os
 *  militares como parede (o desvio de `esperarOuDesviar` falharia). */
export function semContorno(state: GameState, u: Unidade, destino: TileDeGrid, dados: GameData): boolean {
  return desvio(state, u, destino, dados) === null;
}

/** C-MOVIMENTO-01 — todo vizinho andavel do tile tem um militar PARADO: nao ha por onde entrar. */
function cercadoPorParados(state: GameState, tile: TileDeGrid, quem: string, dados: GameData): boolean {
  for (const d of VIZINHOS_8) {
    const t = { gx: tile.gx + d.gx, gy: tile.gy + d.gy };
    if (passoAndavel(state, t, tile, 'livre', dados) && militarParadoEm(state, t, quem, dados) === null) return false;
  }
  return true;
}

/**
 * C5 — militar nao entra em tile de outro militar: segura o passo em `segura` e conta a
 * espera; passado `ticksDesvioMilitar`, da o passo para o lado (ou, com o DESTINO ocupado,
 * para ali).
 */
function esperarOuDesviar(
  state: GameState, u: Unidade, caminho: readonly TileDeGrid[], segura: number, dados: GameData,
): Unidade {
  const bloqueado = (u.fsmData.bloqueado ?? 0) + 1;
  if (bloqueado < dados.movimento.ticksDesvioMilitar) return { ...u, fsmData: { ...u.fsmData, progresso: segura, bloqueado } };
  const destino = caminho[caminho.length - 1] as TileDeGrid;
  const { bloqueado: _b, ...resto } = u.fsmData;
  void _b;
  // o DESTINO tem um militar PARADO: para ali perto (quem so esta passando, espera-se)
  if (militarParadoEm(state, destino, u.id, dados) !== null && caminho.length === 1) {
    return { ...u, fsmData: { ...resto, caminho: [], progresso: 0 } };
  }
  const contorno = caminho.length === 1 ? null : desvio(state, u, destino, dados);
  // C-MOVIMENTO-01 — o destino CERCADO por militares parados (o grupo chegou antes, em volta
  // do tile dele) e o mesmo caso do destino ocupado: para ali perto, em vez de tentar sempre
  if (contorno === null && cercadoPorParados(state, destino, u.id, dados)) {
    return { ...u, fsmData: { ...resto, caminho: [], progresso: 0 } };
  }
  return contorno === null || contorno.length === 0
    // tenta de novo depois de outro periodo; BUG-TROPA-PRESA-NA-VARREDURA, emenda 14e: conta a tentativa
    ? { ...u, fsmData: { ...resto, progresso: segura, tentativasDeDesvio: (u.fsmData.tentativasDeDesvio ?? 0) + 1 } }
    : { ...u, fsmData: { ...resto, caminho: contorno, progresso: 0 } };
}

/**
 * Um tick de movimento: acumula 1 de progresso; ao completar o passo, a unidade passa ao tile seguinte.
 *
 * BUG-T — `parceiro` e o militar da TROCA MUTUA (`trocaMutuaCom`, `systems/marcha.ts`): ele esta
 * no tile seguinte e vem para o de `u`. Ele nao segura a largada, e na chegada `u` espera em
 * `custo - 1`, sem contar espera: quem troca os dois de tile, no mesmo passo, e a marcha.
 */
export function andar(state: GameState, u: Unidade, dados: GameData, parceiro: string | null = null): Unidade {
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  if (proximo === undefined) return u;
  const custo = custoDoPassoDaUnidade(state, u, proximo, dados);
  const militar = classeDaUnidade(u.tipo, dados) === 'militar';
  // C-MOVIMENTO-01 — o militar confere o tile ANTES de comecar o passo e espera no proprio
  // tile. Conferir so no fim o deixava desenhado a `custo - 1`, dentro do tile ocupado, e o
  // desvio o puxava de volta: o "volta ao tile anterior" da primeira partida.
  // BUG-T — com parceiro de troca, a largada so espera quem esta DE FATO no tile (alem dele).
  // A reivindicacao de quem esta chegando ao tile do parceiro nao conta: a entrada so acontece
  // na troca atomica, e a chegada confere quem esta la. Contar a reivindicacao fechava um ciclo
  // de tres (medido, varredura do BUG-T, ordem k = 32)
  const tomado = parceiro !== null
    ? temOutroMilitar(state, proximo, u.id, dados, parceiro)
    : militarOcupa(state, proximo, u.id, dados);
  if (militar && (u.fsmData.progresso ?? 0) === 0 && tomado) {
    return esperarOuDesviar(state, u, caminho, 0, dados);
  }
  // I-MOVIMENTO-FILA-DE-CIVIS — o civil com a colisao ligada confere o tile seguinte na LARGADA (o
  // `Walk` do KaM reserva no inicio do passo): ocupado, espera no proprio tile; livre, larga e o tile
  // e dele (`tileOcupado`) ate chegar. No fim do passo so entra.
  const civilEmFila = colisaoCivilLigada(dados) && classeDaUnidade(u.tipo, dados) === 'civil';
  if (civilEmFila && (u.fsmData.progresso ?? 0) === 0) {
    const esperando = largadaCivil(state, u, dados);
    if (esperando !== null) return esperando;
    if (custo <= 1) return { ...u, gx: proximo.gx, gy: proximo.gy, fsmData: { ...largou(u.fsmData), caminho: caminho.slice(1), progresso: 0 } };
    return { ...u, fsmData: { ...largou(u.fsmData), progresso: 1 } };
  }
  const progresso = (u.fsmData.progresso ?? 0) + 1;
  if (progresso < custo) {
    // o passo comecou: a espera da largada nao conta para a da chegada
    if (progresso === 1 && u.fsmData.bloqueado !== undefined) {
      const { bloqueado: _b, ...largou } = u.fsmData;
      void _b;
      return { ...u, fsmData: { ...largou, progresso } };
    }
    return { ...u, fsmData: { ...u.fsmData, progresso } };
  }
  // C5 — rede de seguranca da invariante: quem sai do tile num passo mais caro (a diagonal)
  // ainda esta nele quando quem entra termina. Segura o passo ate ele sair; enquanto ele sai
  // andando livre, a espera nao conta para o desvio (desviar daqui e o recuo desenhado). Quem
  // sai e tambem esta segurando (fila ou ciclo) conta, e o desvio desfaz o ciclo.
  if (militar && parceiro !== null && !temOutroMilitar(state, proximo, u.id, dados, parceiro)
    && temOutroMilitar(state, proximo, u.id, dados)) {
    return { ...u, fsmData: { ...u.fsmData, progresso: custo - 1 } };
  }
  if (militar && temOutroMilitar(state, proximo, u.id, dados)) {
    if (saiAndandoLivre(state, proximo, u.id, dados)) return { ...u, fsmData: { ...u.fsmData, progresso: custo - 1 } };
    return esperarOuDesviar(state, u, caminho, custo - 1, dados);
  }
  // BUG-TROPA-PRESA-NA-VARREDURA, emenda 14e: mudou de tile, as tentativas de desvio somem
  const { bloqueado: _b, tentativasDeDesvio: _t, ...semEspera } = u.fsmData;
  void _b;
  void _t;
  return { ...u, gx: proximo.gx, gy: proximo.gy, fsmData: { ...semEspera, caminho: caminho.slice(1), progresso: 0 } };
}

export const chegou = (u: Unidade): boolean => (u.fsmData.caminho ?? []).length === 0;

/**
 * I-MOVIMENTO-FILA-DE-CIVIS — um tick do passo de lado do ocioso (o PUSH do KaM, andando): anda pelo
 * `andar`, e ao chegar volta a ocioso LIMPO (o `fsmData` vazio do ocioso).
 */
export function passoDeLado(state: GameState, u: Unidade, dados: GameData): Unidade {
  const andou = andar(state, u, dados);
  return chegou(andou) ? ocioso(andou) : andou;
}
