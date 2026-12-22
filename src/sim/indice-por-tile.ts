/**
 * K-MOVIMENTO-INDICE-POR-TILE — quem esta em cada tile, sem varrer `unidades.ordem`.
 *
 * E MEMORIA DERIVADA, como a visao da nevoa (`sim/nevoa.ts`): mora fora do `GameState`, por referencia do mapa
 * `unidades.porId`, nao vai para o save e nao entra em hash nenhum. Vale so DENTRO de um `step`: cada passo monta o dele,
 * entao o resultado nunca depende do que rodou antes. Fora do `step` (tela, teste) a mesma pergunta varre o proprio
 * estado, como antes: e tambem a conferencia do teste, os dois caminhos tem de responder igual.
 * Perder o indice so custa tempo; quem escreve unidades por outro caminho nao erra, paga a montagem de novo.
 *
 * A ordem e a regra. As buscas de antes devolviam "o primeiro de `unidades.ordem`". Aqui a unidade e o POSTO dela nessa
 * ordem (um inteiro), toda lista fica em ordem de posto, e o desempate sai igual.
 */
import type { GameState, Unidade } from './state';

type PorId = GameState['unidades']['porId'];

/** Lado do quadrado grosso, em tiles: o das perguntas com alcance (o tiro). E so custo, nunca resultado. */
const LADO_DO_QUADRO = 8;

interface Indice {
  readonly sessao: number;
  /** A `unidades.ordem` que este indice descreve: outra referencia, outro indice. */
  readonly ordem: readonly string[];
  readonly posto: ReadonlyMap<string, number>;
  /** Pelo tile da unidade (`gx`, `gy`). */
  readonly porTile: Map<number, number[]>;
  /** Pela ocupacao logica: quem comecou o passo ja ocupa o tile seguinte (`tileOcupado`, `sim/colisao.ts`). */
  readonly porOcupado: Map<number, number[]>;
  readonly porQuadro: Map<number, number[]>;
  readonly porFsm: Map<string, number[]>;
  readonly porTipo: ReadonlyMap<string, number[]>;
  /** Quem tem `fsmData.largada`: poucos, e so durante o passo. */
  readonly largadas: number[];
  readonly tileDe: Int32Array;
  readonly ocupadoDe: Int32Array;
  readonly quadroDe: Int32Array;
  readonly fsmDe: (string | undefined)[];
  readonly tipoDe: (string | undefined)[];
}

let sessao = 0;
let aberta = false;
let montagens = 0;
const indices = new WeakMap<object, Indice>();
const NINGUEM: readonly number[] = [];
const VAZIO = -1;

/** O passo comeca: os indices do passo anterior nao valem mais. */
export function abrirIndice(): void { sessao += 1; aberta = true; montagens = 0; }
export function fecharIndice(): void { aberta = false; }
/** Quantas vezes o indice foi montado do zero no ultimo passo: o eixo deterministico do custo. */
export function montagensDoIndice(): number { return montagens; }

const chave = (gx: number, gy: number): number => (gy + 1) * 4096 + gx + 1;
const chaveDoQuadro = (gx: number, gy: number): number => chave(Math.floor(gx / LADO_DO_QUADRO), Math.floor(gy / LADO_DO_QUADRO));

function chaveDoOcupado(u: Unidade): number {
  const indo = u.fsmData.caminho?.[0];
  return indo !== undefined && (u.fsmData.progresso ?? 0) > 0 ? chave(indo.gx, indo.gy) : chave(u.gx, u.gy);
}

/** Poe o posto na lista, mantendo a ordem crescente. */
function inserir(lista: number[], posto: number): void {
  let i = lista.length;
  while (i > 0 && (lista[i - 1] as number) > posto) i -= 1;
  if (i === lista.length) lista.push(posto); else lista.splice(i, 0, posto);
}

function por<C>(mapa: Map<C, number[]>, onde: C, posto: number): void {
  const lista = mapa.get(onde);
  if (lista === undefined) mapa.set(onde, [posto]); else inserir(lista, posto);
}

function tirar(lista: number[] | undefined, posto: number): void {
  if (lista === undefined) return;
  const i = lista.indexOf(posto);
  if (i >= 0) lista.splice(i, 1);
}

function montar(state: GameState): Indice {
  montagens += 1;
  const { ordem, porId } = state.unidades;
  const n = ordem.length;
  const posto = new Map<string, number>();
  const porTile = new Map<number, number[]>();
  const porOcupado = new Map<number, number[]>();
  const porQuadro = new Map<number, number[]>();
  const porFsm = new Map<string, number[]>();
  const porTipo = new Map<string, number[]>();
  const largadas: number[] = [];
  const tileDe = new Int32Array(n).fill(VAZIO);
  const ocupadoDe = new Int32Array(n).fill(VAZIO);
  const quadroDe = new Int32Array(n).fill(VAZIO);
  const fsmDe: (string | undefined)[] = new Array<string | undefined>(n).fill(undefined);
  const tipoDe: (string | undefined)[] = new Array<string | undefined>(n).fill(undefined);
  for (let i = 0; i < n; i += 1) {
    const id = ordem[i] as string;
    posto.set(id, i);
    const u = porId[id];
    if (u === undefined) continue;
    const tile = chave(u.gx, u.gy);
    const ocupado = chaveDoOcupado(u);
    const quadro = chaveDoQuadro(u.gx, u.gy);
    tileDe[i] = tile; ocupadoDe[i] = ocupado; quadroDe[i] = quadro; fsmDe[i] = u.fsm; tipoDe[i] = u.tipo;
    por(porTile, tile, i); por(porOcupado, ocupado, i); por(porQuadro, quadro, i); por(porFsm, u.fsm, i); por(porTipo, u.tipo, i);
    if (u.fsmData.largada === true) largadas.push(i);
  }
  return { sessao, ordem, posto, porTile, porOcupado, porQuadro, porFsm, porTipo, largadas, tileDe, ocupadoDe, quadroDe, fsmDe, tipoDe };
}

function indiceDe(state: GameState): Indice {
  const { porId, ordem } = state.unidades;
  const pronto = indices.get(porId);
  if (pronto !== undefined && pronto.sessao === sessao && pronto.ordem === ordem) return pronto;
  const novo = montar(state);
  indices.set(porId, novo);
  return novo;
}

/** A unidade mudou. Devolve falso quando o indice nao sabe descreve-la (nasceu fora da ordem dele, mudou de tipo). */
function atualizar(x: Indice, u: Unidade): boolean {
  const i = x.posto.get(u.id);
  if (i === undefined || x.tipoDe[i] !== u.tipo) return false;
  const tile = chave(u.gx, u.gy);
  const tileAntes = x.tileDe[i] as number;
  if (tileAntes !== tile) {
    tirar(x.porTile.get(tileAntes), i); por(x.porTile, tile, i); x.tileDe[i] = tile;
    const quadro = chaveDoQuadro(u.gx, u.gy);
    const quadroAntes = x.quadroDe[i] as number;
    if (quadroAntes !== quadro) { tirar(x.porQuadro.get(quadroAntes), i); por(x.porQuadro, quadro, i); x.quadroDe[i] = quadro; }
  }
  const ocupado = chaveDoOcupado(u);
  const ocupadoAntes = x.ocupadoDe[i] as number;
  if (ocupadoAntes !== ocupado) { tirar(x.porOcupado.get(ocupadoAntes), i); por(x.porOcupado, ocupado, i); x.ocupadoDe[i] = ocupado; }
  const fsmAntes = x.fsmDe[i] as string;
  if (fsmAntes !== u.fsm) { tirar(x.porFsm.get(fsmAntes), i); por(x.porFsm, u.fsm, i); x.fsmDe[i] = u.fsm; }
  const tinha = x.largadas.includes(i);
  if (tinha !== (u.fsmData.largada === true)) { if (tinha) tirar(x.largadas, i); else inserir(x.largadas, i); }
  return true;
}

/**
 * O mapa `de` virou `para` (a mesma referencia, na escrita no lugar do `comUnidade`) com `u` trocada: o indice acompanha.
 * Ele SAI de `de`: se alguem ainda perguntar pelo estado velho, a conta e refeita do proprio estado.
 */
export function acompanharTroca(de: PorId, para: PorId, u: Unidade): void {
  const x = indices.get(de);
  if (x === undefined) return;
  const vale = x.sessao === sessao && atualizar(x, u);
  if (de !== para || !vale) indices.delete(de);
  if (vale) indices.set(para, x);
}

/** Troca unidades num mapa NOVO (nunca no lugar), com o indice acompanhando. */
export function trocarUnidades(state: GameState, ...trocadas: readonly Unidade[]): GameState {
  const de = state.unidades.porId;
  const para: Record<string, Unidade> = { ...de };
  let anterior = de;
  for (const u of trocadas) { para[u.id] = u; acompanharTroca(anterior, para, u); anterior = para; }
  return { ...state, unidades: { ...state.unidades, porId: para } };
}

const aUnidade = (state: GameState, x: Indice, posto: number): Unidade | undefined => state.unidades.porId[x.ordem[posto] as string];

/** Fora do `step`: a varredura inteira, na ordem de `unidades.ordem`. */
function varrer(state: GameState, serve: (u: Unidade) => boolean): Unidade | null {
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u !== undefined && serve(u)) return u;
  }
  return null;
}
function varrerTodos(state: GameState, serve: (u: Unidade) => boolean): Unidade[] {
  const r: Unidade[] = [];
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u !== undefined && serve(u)) r.push(u);
  }
  return r;
}

function primeiroDa(state: GameState, x: Indice, lista: readonly number[], serve: (u: Unidade) => boolean): Unidade | null {
  for (const posto of lista) {
    const u = aUnidade(state, x, posto);
    if (u !== undefined && serve(u)) return u;
  }
  return null;
}

/** A primeira unidade de `unidades.ordem` que esta no tile e passa em `serve`. */
export function primeiroNoTile(state: GameState, gx: number, gy: number, serve: (u: Unidade) => boolean): Unidade | null {
  if (!aberta) return varrer(state, (u) => u.gx === gx && u.gy === gy && serve(u));
  const x = indiceDe(state);
  return primeiroDa(state, x, x.porTile.get(chave(gx, gy)) ?? NINGUEM, serve);
}

/** A primeira de `unidades.ordem` que OCUPA o tile (quem comecou o passo ocupa o seguinte) e passa em `serve`. */
export function primeiroQueOcupa(state: GameState, gx: number, gy: number, serve: (u: Unidade) => boolean): Unidade | null {
  if (!aberta) return varrer(state, (u) => chaveDoOcupado(u) === chave(gx, gy) && serve(u));
  const x = indiceDe(state);
  return primeiroDa(state, x, x.porOcupado.get(chave(gx, gy)) ?? NINGUEM, serve);
}

function todosDa(state: GameState, x: Indice, lista: readonly number[], serve: (u: Unidade) => boolean): Unidade[] {
  const r: Unidade[] = [];
  for (const posto of lista) {
    const u = aUnidade(state, x, posto);
    if (u !== undefined && serve(u)) r.push(u);
  }
  return r;
}

/** Todas as que ocupam o tile e passam em `serve`, na ordem de `unidades.ordem`. */
export function todosQueOcupam(state: GameState, gx: number, gy: number, serve: (u: Unidade) => boolean): Unidade[] {
  if (!aberta) return varrerTodos(state, (u) => chaveDoOcupado(u) === chave(gx, gy) && serve(u));
  const x = indiceDe(state);
  return todosDa(state, x, x.porOcupado.get(chave(gx, gy)) ?? NINGUEM, serve);
}

/** Todas as que estao no estado de FSM e passam em `serve`, na ordem de `unidades.ordem`. */
export function todosNoEstado(state: GameState, fsm: string, serve: (u: Unidade) => boolean): Unidade[] {
  if (!aberta) return varrerTodos(state, (u) => u.fsm === fsm && serve(u));
  const x = indiceDe(state);
  return todosDa(state, x, x.porFsm.get(fsm) ?? NINGUEM, serve);
}

/** A primeira do tipo que passa em `serve`, na ordem de `unidades.ordem`. */
export function primeiroDoTipo(state: GameState, tipo: string, serve: (u: Unidade) => boolean): Unidade | null {
  if (!aberta) return varrer(state, (u) => u.tipo === tipo && serve(u));
  const x = indiceDe(state);
  return primeiroDa(state, x, x.porTipo.get(tipo) ?? NINGUEM, serve);
}

/** A primeira com a largada marcada que passa em `serve`, na ordem de `unidades.ordem`. */
export function primeiroComLargada(state: GameState, serve: (u: Unidade) => boolean): Unidade | null {
  if (!aberta) return varrer(state, (u) => u.fsmData.largada === true && serve(u));
  const x = indiceDe(state);
  return primeiroDa(state, x, x.largadas, serve);
}

/** A primeira de `unidades.ordem`, entre as dos 8 tiles em volta, que passa em `serve`. */
export function primeiroEmVolta(state: GameState, gx: number, gy: number, serve: (u: Unidade) => boolean): Unidade | null {
  if (!aberta) return varrer(state, (u) => Math.max(Math.abs(u.gx - gx), Math.abs(u.gy - gy)) === 1 && serve(u));
  const x = indiceDe(state);
  let melhor: Unidade | null = null;
  let postoDoMelhor = Infinity;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const lista = x.porTile.get(chave(gx + dx, gy + dy));
      if (lista === undefined) continue;
      for (const posto of lista) {
        if (posto >= postoDoMelhor) break;
        const u = aUnidade(state, x, posto);
        if (u === undefined || !serve(u)) continue;
        melhor = u;
        postoDoMelhor = posto;
        break;
      }
    }
  }
  return melhor;
}

/**
 * A unidade com a menor `distancia`, entre as que estao a ate `raio` tiles em cada eixo; no empate, a primeira de
 * `unidades.ordem`. `distancia` devolve `null` para quem nao serve.
 */
export function maisPertoNoRaio(state: GameState, gx: number, gy: number, raio: number, distancia: (u: Unidade) => number | null): Unidade | null {
  const noRaio = (u: Unidade): number | null => (Math.abs(u.gx - gx) > raio || Math.abs(u.gy - gy) > raio ? null : distancia(u));
  if (!aberta) {
    let perto: Unidade | null = null;
    let menorDe = Infinity;
    varrer(state, (u) => {
      const d = noRaio(u);
      if (d !== null && d < menorDe) { perto = u; menorDe = d; }
      return false;
    });
    return perto;
  }
  const x = indiceDe(state);
  const x0 = Math.floor((gx - raio) / LADO_DO_QUADRO);
  const x1 = Math.floor((gx + raio) / LADO_DO_QUADRO);
  const y0 = Math.floor((gy - raio) / LADO_DO_QUADRO);
  const y1 = Math.floor((gy + raio) / LADO_DO_QUADRO);
  let melhor: Unidade | null = null;
  let menor = Infinity;
  let postoDoMelhor = Infinity;
  for (let qy = Math.max(0, y0); qy <= y1; qy += 1) {
    for (let qx = Math.max(0, x0); qx <= x1; qx += 1) {
      const lista = x.porQuadro.get(chave(qx, qy));
      if (lista === undefined) continue;
      for (const posto of lista) {
        const u = aUnidade(state, x, posto);
        const d = u === undefined ? null : noRaio(u);
        if (u === undefined || d === null || d > menor || (d === menor && posto > postoDoMelhor)) continue;
        melhor = u;
        menor = d;
        postoDoMelhor = posto;
      }
    }
  }
  return melhor;
}
