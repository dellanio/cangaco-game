import { timeDe } from './times';
import type { GameData } from './data/types';
import { gameData } from './data';
import { caixaDoPredio } from './footprint';
import type { GameState } from './state';

/**
 * F-TERRENO-NEVOA-DESCOBERTO — o que o lado do jogador ve agora e o que ja viu (GDD 6.5).
 *
 * Duas camadas, por tile:
 * - `descoberto` (no `GameState`, entra no save): ja foi visto alguma vez. MONOTONICO. 1 bit
 *   por tile, indice `gy * largura + gx`, empacotado em inteiros de 32 bits sem sinal.
 * - `visivel` (fora do estado): visto agora. DERIVADO das posicoes de quem enxerga e do raio
 *   de `data/`, entao sai identico depois do load sem ser salvo.
 *
 * So os lados HUMANOS (`state.ladosHumanos`; no solo, o do jogador): a IA ignora a nevoa (`systems/ia.ts`),
 * e camada sem consumidor nao nasce. J-SAVE-LADO-DO-COMANDO: a visao e o `descoberto` sao calculados por lado,
 * e o que so um lado viu nao aparece no outro. Quem enxerga: toda unidade do lado (o raio do tipo) e todo predio COMPLETO do lado
 * (o footprint mais o raio do predio). Obra nao revela: no KaM so a casa ativada revela
 * (src/houses/KM_Houses.pas:669-694, clone 731a8a4). O disco e o do KaM, `dx*dx + dy*dy <= r*r`
 * (src/game/KM_FogOfWar.pas:176), medido do tile ao footprint: e a uniao dos discos de cada
 * tile do footprint, como o KaM revela a casa (KM_Houses.pas:690-694).
 *
 * O `visivel` NAO limpa `largura x altura` por tick (GDD 6.5, item 2). Ele e uma CONTAGEM por
 * tile — quantos olhos o veem — e cada olho guarda onde carimbou. No `step`, so o olho que
 * mudou (andou, nasceu, morreu, o predio ficou pronto ou caiu) descarimba o disco velho e
 * carimba o novo. O tile que vai de 0 a 1 e o unico que pode virar descoberto.
 *
 * A contagem vive num cache por REFERENCIA de estado (`WeakMap`), como o indice das estradas
 * (`sim/estradas.ts`): memoria derivada, fora do JSON, sem efeito no determinismo. O `step`
 * PASSA o cache do estado de entrada para o de saida (e o atualiza no lugar); quem pedir a
 * visao de um estado sem cache (um load, um estado montado a mao, um ramo que voltou atras)
 * recebe a conta inteira, que da o mesmo resultado.
 */

/** O que um olho cobre: a caixa que ele ocupa (meio-aberta) e o raio alem dela. */
interface Olho {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly raio: number;
  /** A geracao do ultimo avanco que achou a entidade dele: quem fica para tras saiu. */
  visto: number;
}

export interface Visao {
  /** J-SAVE-LADO-DO-COMANDO: de quem e esta visao. */
  readonly lado: number;
  readonly dados: GameData;
  readonly largura: number;
  readonly altura: number;
  /** Quantos olhos veem cada tile. Visivel = contagem > 0. */
  readonly contagem: Uint16Array;
  /** Indices cuja contagem e positiva; evita varrer o mapa ao conferir um load/ramo. */
  readonly tilesVisiveis: Set<number>;
  /** Olho por id de entidade (unidade ou predio; os ids nao colidem). */
  readonly olhos: Map<string, Olho>;
  /** Eixo deterministico (aceite d): tiles carimbados ou descarimbados no ultimo avanco. */
  carimbados: number;
  /**
   * O array de `descoberto` que ja liga todo tile que esta visao ve, ou `null`. So `avancarNevoa`
   * o grava. O avanco seguinte so pode olhar o tile que acendeu se o `descoberto` do estado for
   * ESTE array (a mesma referencia): a visao feita por um leitor (`visaoDe` de um estado montado
   * a mao, de um load, de um ramo) nao garante nada, e um estado de outra linha tem outro array.
   */
  descobertoConferido: readonly number[] | null;
  /** O estado de quem esta visao e agora (a chave dela em `visoes`), para tira-la de la quando
   *  o avanco a reaproveita. */
  dono: GameState | null;
  /** Conta os avancos, para marcar os olhos achados (`Olho.visto`) sem montar mapa novo. */
  geracao: number;
}

const BITS = 32;

const visoes = new WeakMap<GameState, Map<number, Visao>>();

/** O lado que as perguntas sem lado explicito respondem: o primeiro humano (no solo, o do jogador). */
function ladoPadrao(state: GameState): number {
  const lado = state.ladosHumanos[0];
  if (lado === undefined) throw new Error('nevoa: a partida nao tem lado humano');
  return lado;
}

/**
 * A ultima visao que o `step` deixou. O avanco reaproveita ela quando o estado de entrada nao
 * tem a sua — o teste que troca o estado entre dois `step` (`{ ...s, ... }`) cairia na conta
 * inteira a cada tick. A diferenca entre olhos vale a partir de QUALQUER visao: so muda o custo,
 * nunca o resultado.
 */
const ultimaPorLado = new Map<number, Visao>();

function mesmoOlho(a: Olho, b: Olho): boolean {
  return a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1 && a.raio === b.raio;
}

/** O raio do tipo de unidade. Tipo sem raio no dado e erro de dado, nao nevoa. */
function raioDaUnidade(tipo: string, dados: GameData): number {
  const raio = dados.visao.porTipoDeUnidade[tipo];
  if (raio === undefined) throw new Error(`nevoa: o tipo de unidade '${tipo}' nao tem visao em data/units.json`);
  return raio;
}

/** Os olhos de `lado` neste estado, por id. */
function olhosDoEstado(state: GameState, dados: GameData, lado: number): Map<string, Olho> {
  const olhos = new Map<string, Olho>();
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u === undefined || timeDe(state, u.lado) !== timeDe(state, lado)) continue;
    olhos.set(id, { x0: u.gx, y0: u.gy, x1: u.gx + 1, y1: u.gy + 1, raio: raioDaUnidade(u.tipo, dados), visto: 0 });
  }
  for (const id of state.predios.ordem) {
    const p = state.predios.porId[id];
    if (p === undefined || timeDe(state, p.lado) !== timeDe(state, lado) || p.estado !== 'completo') continue;
    const caixa = caixaDoPredio(p, dados);
    if (caixa === null) continue;
    olhos.set(id, { ...caixa, raio: dados.visao.porTipoDePredio[p.tipo] ?? dados.visao.predio, visto: 0 });
  }
  return olhos;
}

/**
 * Soma `delta` a contagem de todo tile que o olho ve, e devolve quantos tocou. `aoAcender`
 * recebe o indice de cada tile que foi de 0 a 1.
 */
function carimbar(v: Visao, o: Olho, delta: 1 | -1, aoAcender: ((i: number) => void) | null): number {
  const r2 = o.raio * o.raio;
  const ya = Math.max(0, o.y0 - o.raio);
  const yb = Math.min(v.altura - 1, o.y1 - 1 + o.raio);
  const xa = Math.max(0, o.x0 - o.raio);
  const xb = Math.min(v.largura - 1, o.x1 - 1 + o.raio);
  let n = 0;
  for (let y = ya; y <= yb; y++) {
    const dy = y < o.y0 ? o.y0 - y : y >= o.y1 ? y - (o.y1 - 1) : 0;
    const dy2 = dy * dy;
    for (let x = xa; x <= xb; x++) {
      const dx = x < o.x0 ? o.x0 - x : x >= o.x1 ? x - (o.x1 - 1) : 0;
      if (dx * dx + dy2 > r2) continue;
      const i = y * v.largura + x;
      const c = (v.contagem[i] ?? 0) + delta;
      v.contagem[i] = c;
      if (c === 0) v.tilesVisiveis.delete(i);
      else if (c === 1 && delta === 1) v.tilesVisiveis.add(i);
      n += 1;
      if (c === 1 && delta === 1 && aoAcender !== null) aoAcender(i);
    }
  }
  return n;
}

/**
 * Leva os olhos de `v` para os de `state`, sem montar mapa novo: quem nao mudou so ganha a marca
 * da geracao; quem mudou descarimba o disco velho e carimba o novo; quem ficou sem marca saiu
 * (morreu, caiu, mudou de lado) e descarimba. So o carimbo de um olho que FICA pode acender um
 * tile (de 0 a 1), e nada que vem depois na mesma passada o apaga.
 */
function atualizarOlhos(v: Visao, state: GameState, dados: GameData, acender: (i: number) => void): void {
  v.carimbados = 0;
  v.geracao += 1;
  const g = v.geracao;
  const trocar = (id: string, novo: Olho): void => {
    const velho = v.olhos.get(id);
    if (velho !== undefined && mesmoOlho(velho, novo)) {
      velho.visto = g;
      return;
    }
    if (velho !== undefined) v.carimbados += carimbar(v, velho, -1, null);
    v.carimbados += carimbar(v, novo, 1, acender);
    v.olhos.set(id, novo);
  };
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u === undefined || timeDe(state, u.lado) !== timeDe(state, v.lado)) continue;
    const velho = v.olhos.get(id);
    if (velho !== undefined && velho.x0 === u.gx && velho.y0 === u.gy && velho.x1 === u.gx + 1 && velho.y1 === u.gy + 1) {
      velho.visto = g;
      continue;
    }
    trocar(id, { x0: u.gx, y0: u.gy, x1: u.gx + 1, y1: u.gy + 1, raio: raioDaUnidade(u.tipo, dados), visto: g });
  }
  for (const id of state.predios.ordem) {
    const p = state.predios.porId[id];
    if (p === undefined || timeDe(state, p.lado) !== timeDe(state, v.lado) || p.estado !== 'completo') continue;
    // o tipo de um id nao muda: no mesmo canto, e a mesma caixa e o mesmo raio
    const velho = v.olhos.get(id);
    if (velho !== undefined && velho.x0 === p.gx && velho.y0 === p.gy) {
      velho.visto = g;
      continue;
    }
    const caixa = caixaDoPredio(p, dados);
    if (caixa !== null) trocar(id, { ...caixa, raio: dados.visao.porTipoDePredio[p.tipo] ?? dados.visao.predio, visto: g });
  }
  for (const [id, o] of v.olhos) {
    if (o.visto === g) continue;
    v.carimbados += carimbar(v, o, -1, null);
    v.olhos.delete(id);
  }
}

/** A visao inteira, do zero. */
function visaoInteira(state: GameState, dados: GameData, lado: number): Visao {
  const { largura, altura } = dados.mapa;
  const v: Visao = { lado, dados, largura, altura, contagem: new Uint16Array(largura * altura), tilesVisiveis: new Set(), olhos: olhosDoEstado(state, dados, lado), carimbados: 0, descobertoConferido: null, dono: state, geracao: 0 };
  for (const o of v.olhos.values()) v.carimbados += carimbar(v, o, 1, null);
  return v;
}

/** A visao de `lado` neste estado (padrao: o primeiro lado humano). Do cache, se o `step` a deixou; senao, inteira. */
export function visaoDe(state: GameState, dados: GameData = gameData, lado: number = ladoPadrao(state)): Visao {
  const v = visoes.get(state)?.get(lado);
  if (v !== undefined && v.dados === dados) return v;
  const nova = visaoInteira(state, dados, lado);
  guardarVisao(state, nova);
  return nova;
}

function guardarVisao(estado: GameState, v: Visao): void {
  let porLado = visoes.get(estado);
  if (porLado === undefined) {
    porLado = new Map<number, Visao>();
    visoes.set(estado, porLado);
  }
  porLado.set(v.lado, v);
}

/** O tile esta sendo visto agora pelo lado da visao. Fora do mapa: nao. */
export function ehVisivel(v: Visao, gx: number, gy: number): boolean {
  if (gx < 0 || gy < 0 || gx >= v.largura || gy >= v.altura) return false;
  return (v.contagem[gy * v.largura + gx] ?? 0) > 0;
}

/** O tile ja foi visto pelo `lado`. Estado sem a camada (montado a mao, save anterior a F):
 *  tudo descoberto — sem nevoa. */
export function ehDescoberto(state: GameState, lado: number, gx: number, gy: number, dados: GameData = gameData): boolean {
  const bits = state.descoberto?.[String(lado)];
  if (bits === undefined) return true;
  const { largura, altura } = dados.mapa;
  if (gx < 0 || gy < 0 || gx >= largura || gy >= altura) return false;
  const i = gy * largura + gx;
  return (((bits[Math.floor(i / BITS)] ?? 0) >>> (i % BITS)) & 1) === 1;
}

/** Quantos bits de 32 o mapa pede. */
function palavras(dados: GameData): number {
  return Math.ceil((dados.mapa.largura * dados.mapa.altura) / BITS);
}

/** Liga o bit `i` em `bits` (que o chamador ja copiou). */
function ligar(bits: number[], i: number): void {
  const w = Math.floor(i / BITS);
  bits[w] = ((bits[w] ?? 0) | (1 << (i % BITS))) >>> 0;
}

function aceso(bits: readonly number[], i: number): boolean {
  return (((bits[Math.floor(i / BITS)] ?? 0) >>> (i % BITS)) & 1) === 1;
}

/**
 * O `descoberto` de um estado que nasce agora (o tick 0 do jogo livre e da escaramuca): o
 * que o lado do jogador ve nele.
 */
export function descobertoInicial(state: GameState, dados: GameData = gameData): NonNullable<GameState['descoberto']> {
  const porLado: Record<string, readonly number[]> = {};
  for (const lado of state.ladosHumanos) {
    const v = visaoDe(state, dados, lado);
    const bits: number[] = new Array<number>(palavras(dados)).fill(0);
    for (const i of v.tilesVisiveis) ligar(bits, i);
    porLado[String(lado)] = bits;
  }
  return porLado;
}

/**
 * O passo da nevoa, no fim do `step`: leva a visao de `antes` para `depois` mexendo so nos
 * olhos que mudaram, e liga em `descoberto` o tile que acendeu. Estado sem a camada passa
 * igual. A referencia de `descoberto` so muda quando algum bit novo acende.
 *
 * A visao de partida e a de `antes`, ou a ultima do `step` (`ultima`), ou a conta inteira. Se o
 * `descoberto` de entrada e o array que essa visao ja conferiu (`descobertoConferido`), ele ja
 * liga tudo o que ela via, e so o tile que acendeu agora pode ser novo. Senao (load, ramo, estado
 * montado, visao pedida por um leitor), TODO tile visivel e conferido contra ele, uma vez. Todos
 * os caminhos dao o mesmo `descoberto`.
 */
export function avancarNevoa(antes: GameState, depois: GameState, dados: GameData = gameData): GameState {
  if (depois.descoberto === undefined) return depois;
  let descoberto: NonNullable<GameState['descoberto']> = depois.descoberto;
  const avancadas: Visao[] = [];
  for (const lado of depois.ladosHumanos) {
    const chave = String(lado);
    const bitsAntes = descoberto[chave];
    if (bitsAntes === undefined) continue;

    let bits: number[] | null = null;
    const acender = (i: number): void => {
      if (aceso(bits ?? bitsAntes, i)) return;
      if (bits === null) bits = [...bitsAntes];
      ligar(bits, i);
    };

    const porLadoAntes = visoes.get(antes);
    const doAntes = porLadoAntes?.get(lado);
    const daUltima = ultimaPorLado.get(lado);
    const deOnde = doAntes !== undefined && doAntes.dados === dados ? doAntes : daUltima !== undefined && daUltima.dados === dados ? daUltima : null;
    let v: Visao;
    if (deOnde !== null) {
      v = deOnde;
      if (v.dono !== null) visoes.get(v.dono)?.delete(lado);
      atualizarOlhos(v, depois, dados, acender);
    } else {
      v = visaoInteira(depois, dados, lado);
    }
    if (v.descobertoConferido !== bitsAntes) {
      for (const i of v.tilesVisiveis) acender(i);
    }
    const bitsDepois: readonly number[] = bits ?? bitsAntes;
    if (bits !== null) descoberto = { ...descoberto, [chave]: bitsDepois };
    v.descobertoConferido = bitsDepois;
    avancadas.push(v);
  }
  const resultado: GameState = descoberto === depois.descoberto ? depois : { ...depois, descoberto };
  for (const v of avancadas) {
    v.dono = resultado;
    guardarVisao(resultado, v);
    ultimaPorLado.set(v.lado, v);
  }
  return resultado;
}

/**
 * F-COMBATE-ALVO-NA-VISTA — a ordem de ataque e de um lado HUMANO (alguma unidade dela e de um), o estado tem a nevoa
 * dele, e o alvo nao esta a vista dele (`naVista(lado)`, so perguntado nesse caso). A IA ignora a nevoa e nao passa
 * por aqui: ela da ordem pela FSM, sem comando (`systems/ia.ts`). O lado e o da primeira unidade da lista (a posse
 * ja tirou as alheias: `sim/posse.ts`).
 */
export function ordemDoJogadorSemVista(state: GameState, unidades: readonly string[], naVista: (lado: number) => boolean): boolean {
  for (const id of unidades) {
    const lado = state.unidades.porId[id]?.lado;
    if (lado === undefined || !state.ladosHumanos.includes(lado)) continue;
    if (state.descoberto?.[String(lado)] === undefined) return false;
    return !naVista(lado);
  }
  return false;
}

/**
 * F-COMBATE-ALVO-NA-VISTA — o inimigo que o `lado` ve agora (padrao: o primeiro humano): a unidade no tile dela, o
 * predio se algum tile do footprint esta visivel (um canto a vista ja mostra a casa). Alvo que
 * nao existe: nao.
 */
export function unidadeNaVista(state: GameState, id: string, dados: GameData = gameData, lado: number = ladoPadrao(state)): boolean {
  const u = state.unidades.porId[id];
  return u !== undefined && ehVisivel(visaoDe(state, dados, lado), u.gx, u.gy);
}

export function predioNaVista(state: GameState, id: string, dados: GameData = gameData, lado: number = ladoPadrao(state)): boolean {
  const p = state.predios.porId[id];
  const caixa = p === undefined ? null : caixaDoPredio(p, dados);
  if (caixa === null) return false;
  const v = visaoDe(state, dados, lado);
  for (let gy = caixa.y0; gy < caixa.y1; gy++) for (let gx = caixa.x0; gx < caixa.x1; gx++) if (ehVisivel(v, gx, gy)) return true;
  return false;
}
