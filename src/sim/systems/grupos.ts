/**
 * K-COMBATE-GRUPO-PERMANENTE — o que cada bando faz com a ordem que tem: da a cada homem o lugar dele, acompanha, e
 * da a ordem por cumprida. Quem esta em cada bando e de `sim/grupos.ts`.
 *
 * Referencia: `TKMUnitGroup` do KaM (`src/units/KM_UnitGroup.pas`, no `731a8a4`). O que cada homem faz continua nos
 * sistemas de sempre (marcha, carga, combate, cerco): aqui so se decide para onde ele vai e para onde ele olha.
 *
 * K-COMBATE-ATIRAR-POR-ORDEM — o bando que atira anda em formacao ate o lider alcancar o alvo, para, vira e atira; se o
 * alvo recua, acompanha; se ele acaba, fica onde esta (`OrderAttackUnit` e `CheckOrderDone`, `:1323-1450` e `:1041-1078`).
 * Quem escolhe em quem atirar e a regra do arco e do alcance (`alvoDoAtirador`): como no KaM, a ordem vira a tropa para
 * o alvo e nao fixa a mira nele.
 *
 * Ordem direta (CLAUDE.md §1): nao passa pelo JobBoard. Sem RNG.
 */
import { saoInimigos } from '../times';
import type { Command } from '../commands';
import type { GameState, GrupoMilitar, GruposMilitares, MotivoDeRecusaDeBando, OrdemDoGrupo, Unidade } from '../state';
import type { GameData } from '../data/types';
import { chaveDeTile, type TileDeGrid } from '../estradas';
import { direcaoAproximada, direcaoDe, distanciaEmTiles, ehADistancia, encostadas, noAlcance, noArco } from '../combate';
import { alvosDeAproximacao } from '../aproximacao';
import { primeiroQueOcupa, todosNoEstado } from '../indice-por-tile';
import { buscarCaminho, passoAndavel } from '../pathfinding';
import { comUnidade, militarOcupa, militarParadoEm, noTile, ocioso } from '../units/movimento';
import { posicaoDoMembro } from '../ia';
import { ordemDoJogadorSemVista, unidadeNaVista } from '../nevoa';
import { FSM_EM_CARGA, emCargaIncontrolavel } from '../carga';
import type { ResultadoDeSistema } from './jobs';
import { comGrupo, comGruposFormados, comMembros, disposicao, grupoDaUnidade, grupoDeId, organizarGrupos, reunir } from '../grupos';
import { distribuir } from '../formacao';
import { FSM_MARCHANDO, colunasDaFormacao, lugarNoDesenho, marchandoPara, tilesDaFormacao } from './marcha';
import { FSM_ATIRANDO, FSM_INDO_LUTAR, FSM_LUTANDO, semRetomar } from './combate';
import { FSM_ATACANDO, FSM_INDO_ATACAR } from './cerco';
import { passoDaDirecao } from '../combate';

const mesmoTile = (a: TileDeGrid, b: TileDeGrid): boolean => a.gx === b.gx && a.gy === b.gy;

/** Onde `u` fica se parar agora: o tile dele, ou o do passo que ja comecou. */
export function tileDeParada(u: Unidade): TileDeGrid {
  const indo = u.fsmData.caminho?.[0];
  return indo !== undefined && (u.fsmData.progresso ?? 0) > 0 ? { gx: indo.gx, gy: indo.gy } : noTile(u);
}

/** `u` para onde esta (terminando o passo comecado) e olha para `direcao`. */
function parado(u: Unidade, direcao: number): Unidade {
  const aqui = tileDeParada(u);
  if (!mesmoTile(aqui, u)) return marchandoPara(semRetomar(u), aqui, direcao);
  if (u.fsm === 'ocioso' && direcaoDe(u) === direcao) return u;
  return { ...ocioso(semRetomar(u)), direcao };
}

/** `u` para e vira para `alvo`. Quem ja atira com o alvo no arco continua como esta: recomecar a mira a cada
 *  ordem repetida atrasaria o tiro. */
function virado(u: Unidade, alvo: Unidade, dados: GameData): Unidade {
  if (u.fsm === FSM_ATIRANDO && noArco(u, alvo, dados)) return u;
  return parado(u, direcaoAproximada(tileDeParada(u), alvo) ?? direcaoDe(u));
}

/** Com o lider em `t`, virado para `alvo`, a fileira da frente inteira (`colunas` homens) o alcanca? */
function aFrenteAlcanca(t: TileDeGrid, alvo: TileDeGrid, colunas: number, dados: GameData): boolean {
  const [rx, ry] = passoDaDirecao((direcaoAproximada(t, alvo) ?? 0) + 2);
  const naPonta = (lado: number): TileDeGrid => ({ gx: t.gx + lado * rx, gy: t.gy + lado * ry });
  return [0, Math.ceil((colunas - 1) / 2), -Math.floor((colunas - 1) / 2)].every((lado) => noAlcance(naPonta(lado), alvo, dados));
}

/** De onde o lider atira em `alvo`: do lugar em que esta, se alcanca (perto demais tambem: ele nao recua); senao, do
 *  primeiro tile do caminho de onde a fileira da frente inteira o alcanca, a ate `folgaDaFrente_tiles` do primeiro de onde o
 *  lider alcanca. `null`: nao ha caminho. */
export function postoDeTiro(state: GameState, lider: Unidade, alvo: Unidade, colunas: number, dados: GameData): TileDeGrid | null {
  const { alcanceMaximo_tiles, folgaDaFrente_tiles } = dados.combate.aDistancia;
  const aqui = tileDeParada(lider);
  if (distanciaEmTiles(aqui, alvo) <= alcanceMaximo_tiles) return aqui;
  const rota = buscarCaminho(state, aqui, [noTile(alvo)], 'livre', dados);
  if (rota === null) return null;
  const primeiro = rota.tiles.findIndex((t) => distanciaEmTiles(t, alvo) <= alcanceMaximo_tiles);
  if (primeiro < 0) return null;
  const servem = rota.tiles.slice(primeiro, primeiro + 1 + folgaDaFrente_tiles);
  return servem.find((t) => aFrenteAlcanca(t, alvo, colunas, dados)) ?? servem[0] ?? null;
}

const homensDe = (state: GameState, g: GrupoMilitar): Unidade[] => g.membros
  .map((id) => state.unidades.porId[id])
  .filter((u): u is Unidade => u !== undefined);

/** `g` com a ordem nova: a de antes, e quem o atacava, ficam para tras. */
function comOrdem(
  g: GrupoMilitar, ordem: OrdemDoGrupo | null, extra: Partial<Pick<GrupoMilitar, 'lugar' | 'direcao' | 'deixados'>> = {},
): GrupoMilitar {
  const { ordem: _o, agressores: _a, deixados: _d, arrumando: _r, ...resto } = g;
  void _o;
  void _a;
  void _d;
  void _r;
  return { ...resto, ...extra, ...(ordem === null ? {} : { ordem }) };
}

/** K-COMBATE-SOCORRO — com quem o bando lutava quando chegou a ordem de fazer outra coisa. `alvos`: contra quem ela e. */
function aDeixar(state: GameState, g: GrupoMilitar, alvos: readonly string[] = []): Pick<GrupoMilitar, 'deixados'> {
  const quem = new Set(g.agressores ?? []);
  for (const u of homensDe(state, g)) if (u.fsm === FSM_LUTANDO && u.fsmData.alvoUnidade !== undefined) quem.add(u.fsmData.alvoUnidade);
  for (const id of alvos) quem.delete(id);
  return quem.size === 0 ? {} : { deixados: [...quem] };
}

/** Os bandos de `ids` com a ordem gravada. O que cada homem faz com ela e de quem chama. */
export function darOrdem(
  state: GameState, ids: readonly string[], ordem: OrdemDoGrupo, dados: GameData,
): { readonly state: GameState; readonly grupos: readonly GrupoMilitar[] } {
  const r = reunir(state, ids, dados);
  const alvo = ordem.tipo === 'atacar-unidade' ? ordem.alvo : undefined;
  // K-COMBATE-PERSEGUICAO: a ordem contra um homem e contra o bando dele
  const inimigo = alvo === undefined ? null : grupoDaUnidade(r.state, alvo);
  const completa = inimigo === null ? ordem : { ...ordem, bando: inimigo.id };
  const alvos = inimigo?.membros ?? (alvo === undefined ? [] : [alvo]);
  const grupos = r.grupos.map((g) => comOrdem(g, completa, aDeixar(r.state, g, alvos)));
  return { state: grupos.reduce(comGrupo, r.state), grupos };
}

const deOnde = (homens: readonly Unidade[]): TileDeGrid | undefined => (homens[0] === undefined ? undefined : tileDeParada(homens[0]));

/** O homem de cada lugar: o lider no primeiro, os outros sem cruzar a tropa (`distribuir`). `membros` passa a ser a ordem dos lugares. */
function arrumar(state: GameState, g: GrupoMilitar, lugar: TileDeGrid, direcao: number, dados: GameData, tomados?: Set<string>):
{ readonly homens: readonly Unidade[]; readonly tiles: readonly TileDeGrid[] } {
  const homens = homensDe(state, g);
  const tiles = tilesDaFormacao(state, lugar, homens.length, direcao, colunasDaFormacao(g.colunas, homens.length, dados), dados, tomados, deOnde(homens));
  const porLugar: Unidade[] = [];
  distribuir(homens.map(tileDeParada), tiles).forEach((v, i) => { porLugar[v] = homens[i] as Unidade; });
  return { homens: porLugar, tiles };
}

const aArrumar = (dados: GameData): Pick<GrupoMilitar, 'arrumando'> => ({ arrumando: dados.combate.grupo.conferidasDaFileira });

/** O lugar deste bando e o posto que a IA lhe deu (`systems/ia.ts`): ele nao se arruma em volta do lider. */
const guarneceUmPosto = (state: GameState, g: GrupoMilitar): boolean =>
  posicaoDoMembro(state.ia?.[String(g.lado)]?.posicoes ?? [], g.membros[0] ?? '') !== null;

/**
 * K-COMBATE-RECOMPOSICAO — a tropa parou: cada um esta no lugar dele? Quem ficou de fora (o caminho estava cheio de gente) vai para
 * a vaga mais perto. Com todos dentro e o lider fora do primeiro lugar, ele troca de lugar com o vizinho que esta mais perto de la, um
 * por vez. Quem ja esta num lugar da formacao olha para a frente dela (`KM_UnitGroup.pas:1013-1021`): e o que ainda golpeava quando a
 * briga acabou. `null`: a fileira esta feita, ou acabaram as conferidas.
 */
function acertarFileira(recebido: GameState, g: GrupoMilitar, dados: GameData): GameState | null {
  let state = recebido;
  const homens = homensDe(state, g);
  const [lider] = homens;
  if (g.arrumando === undefined || g.arrumando <= 0 || g.lugar === undefined || lider === undefined || guarneceUmPosto(state, g)) return null;
  const tiles = tilesDaFormacao(state, g.lugar, homens.length, g.direcao, colunasDaFormacao(g.colunas, homens.length, dados), dados, undefined, deOnde(homens));
  const frente = tiles[0] as TileDeGrid;
  // quem parou nao espera os outros: a vaga e a que ninguem ocupa e para a qual ninguem do bando vai
  const parados = homens.filter((u) => u.fsm === 'ocioso');
  const indo = homens.flatMap((u) => (u.fsm === FSM_MARCHANDO && u.fsmData.alvoTile !== undefined ? [u.fsmData.alvoTile] : []));
  const seguinte = (atual: GameState): GameState => comGrupo(atual, { ...g, arrumando: (g.arrumando as number) - 1 });
  for (const u of parados) if (direcaoDe(u) !== g.direcao && tiles.some((t) => mesmoTile(u, t))) state = comUnidade(state, parado(u, g.direcao));
  const vagas = tiles.filter((t) => militarParadoEm(state, t, '', dados) === null && !indo.some((d) => mesmoTile(d, t)));
  const deFora = parados.filter((u) => !tiles.some((t) => mesmoTile(u, t)));
  if (vagas.length > 0 && deFora.length > 0) {
    let atual = state;
    // com gente de passagem na vaga, ela fica para a conferida seguinte
    for (const vaga of vagas.filter((t) => !militarOcupa(state, t, '', dados))) {
      const perto = deFora.reduce<Unidade | null>((a, b) => (a === null || distanciaEmTiles(b, vaga) < distanciaEmTiles(a, vaga) ? b : a), null);
      if (perto === null) break;
      deFora.splice(deFora.indexOf(perto), 1);
      atual = comUnidade(atual, marchandoPara(perto, vaga, g.direcao));
    }
    return seguinte(atual);
  }
  if (parados.length < homens.length) return state;
  const vizinho = homens
    .filter((u) => u !== lider && Math.abs(u.gx - lider.gx) <= 1 && Math.abs(u.gy - lider.gy) <= 1
      && distanciaEmTiles(u, frente) < distanciaEmTiles(lider, frente) && passoAndavel(state, noTile(lider), noTile(u), 'livre', dados))
    .reduce<Unidade | null>((a, b) => (a === null || distanciaEmTiles(b, frente) < distanciaEmTiles(a, frente) ? b : a), null);
  if (vizinho === null) return state === recebido ? null : seguinte(state);
  return seguinte(comUnidade(comUnidade(state, marchandoPara(lider, noTile(vizinho), g.direcao)), marchandoPara(vizinho, noTile(lider), g.direcao)));
}

/** A fileira feita: `membros` volta a ser a ordem dos lugares. */
function fileiraFeita(state: GameState, g: GrupoMilitar, dados: GameData): GrupoMilitar {
  const { arrumando: _r, ...resto } = g;
  void _r;
  const homens = homensDe(state, g);
  if (g.lugar === undefined || homens.length !== g.membros.length) return resto;
  const tiles = tilesDaFormacao(state, g.lugar, homens.length, g.direcao, colunasDaFormacao(g.colunas, homens.length, dados), dados, undefined, deOnde(homens));
  const porLugar = tiles.map((t) => homens.find((u) => mesmoTile(u, t))?.id);
  return porLugar[0] === g.membros[0] && porLugar.every((id) => id !== undefined) ? { ...resto, membros: porLugar as string[] } : resto;
}

/** O bando marcha em formacao para `lugar`, virado para `direcao`. */
function marcharPara(
  state: GameState, g: GrupoMilitar, lugar: TileDeGrid, direcao: number, dados: GameData, tomados?: Set<string>,
): GameState {
  const { homens, tiles } = arrumar(state, g, lugar, direcao, dados, tomados);
  let atual = state;
  homens.forEach((u, i) => { atual = comUnidade(atual, marchandoPara(semRetomar(u), tiles[i] ?? lugar, direcao)); });
  return comGrupo(atual, { ...comOrdem(g, { tipo: 'marchar' }, { lugar, direcao, ...aDeixar(state, g) }), ...aArrumar(dados), membros: homens.map((u) => u.id) });
}

/** A ordem de marcha dada a `ids`: cada bando vai para o lugar dele na formacao conjunta (`disposicao`), a frente no `destino`.
 *  `parte`: os bandos que saem agora; o lugar dos outros fica guardado. */
export function mandarMarchar(
  state: GameState, ids: readonly string[], destino: TileDeGrid, direcao: number, colunas: number | undefined, dados: GameData,
  parte: (g: GrupoMilitar) => boolean = () => true,
): GameState {
  const r = reunir(state, ids, dados);
  const grupos = r.grupos.map((g): GrupoMilitar => (colunas === undefined ? g
    : { ...g, colunas: colunasDaFormacao(colunas, g.membros.length, dados), colunasFixas: true }));
  const lugares = disposicao(grupos);
  const [fx, fy] = passoDaDirecao(direcao);
  const [rx, ry] = passoDaDirecao(direcao + 2);
  const tomados = new Set<string>();
  let atual = grupos.reduce(comGrupo, r.state);
  for (const u of grupos.filter((g) => !parte(g)).flatMap((g) => homensDe(atual, g))) tomados.add(chaveDeTile(u.fsmData.alvoTile ?? tileDeParada(u)));
  grupos.forEach((g, i) => {
    if (!parte(g)) return;
    const { aDireita, atras } = lugares[i] ?? { aDireita: 0, atras: 0 };
    const lugar = { gx: destino.gx + aDireita * rx - atras * fx, gy: destino.gy + aDireita * ry - atras * fy };
    atual = marcharPara(atual, g, lugar, direcao, dados, tomados);
  });
  return atual;
}

/** Onde a ordem de marcha poria cada homem de `ids`, so pelo desenho: nada do mapa entra na conta, para a previa da tela nao
 *  denunciar predio ou gente que o jogador nao ve. */
export function desenhoDaMarcha(
  state: GameState, ids: readonly string[], destino: TileDeGrid, direcao: number, colunas: number | undefined, dados: GameData,
): (TileDeGrid & { readonly id: string })[] {
  const { grupos } = reunir(state, ids, dados);
  const lugares = disposicao(grupos.map((g) => (colunas === undefined ? g : { ...g, colunas: colunasDaFormacao(colunas, g.membros.length, dados) })));
  const [fx, fy] = passoDaDirecao(direcao);
  const [rx, ry] = passoDaDirecao(direcao + 2);
  return grupos.flatMap((g, i) => {
    const { aDireita, atras } = lugares[i] ?? { aDireita: 0, atras: 0 };
    const lugar = { gx: destino.gx + aDireita * rx - atras * fx, gy: destino.gy + aDireita * ry - atras * fy };
    const n = g.membros.length;
    const porFileira = colunasDaFormacao(colunas ?? g.colunas, n, dados);
    return g.membros.map((id, k) => ({ ...lugarNoDesenho(k, n, lugar, direcao, porFileira), id }));
  });
}

/** O bando refaz a fileira no lugar dele: quem esta fora do lugar e a toa, ou ainda andando, vai para ele. Quem luta fica. */
function refazerFileira(state: GameState, g: GrupoMilitar, dados: GameData, tomados?: Set<string>): GameState {
  const lider = state.unidades.porId[g.membros[0] ?? ''];
  if (lider === undefined || guarneceUmPosto(state, g)) return state;
  const lugar = g.lugar ?? tileDeParada(lider);
  const { homens, tiles } = arrumar(state, g, lugar, g.direcao, dados, tomados);
  let atual = state;
  homens.forEach((u, i) => {
    const tile = tiles[i] ?? lugar;
    if (u.fsm === 'ocioso' && mesmoTile(u, tile)) { atual = comUnidade(atual, parado(u, g.direcao)); return; }
    if (u.fsm !== FSM_MARCHANDO && u.fsm !== 'ocioso' && u.fsm !== FSM_INDO_LUTAR) return;
    atual = comUnidade(atual, marchandoPara(semRetomar(u), tile, g.direcao));
  });
  return comGrupo(atual, { ...g, ...aArrumar(dados), lugar, membros: homens.map((u) => u.id) });
}

/** O bando que atira toma posicao contra `alvo`: quem ja alcanca, ou ja esta no lugar, para e vira; os outros marcham para
 *  o lugar deles na formacao. `null`: o lider nao tem por onde chegar. */
function tomarPosicao(state: GameState, g: GrupoMilitar, alvo: Unidade, dados: GameData, tomados?: Set<string>): GameState | null {
  const lider = state.unidades.porId[g.membros[0] ?? ''];
  const lugar = lider === undefined ? null : postoDeTiro(state, lider, alvo, colunasDaFormacao(g.colunas, g.membros.length, dados), dados);
  if (lugar === null) return null;
  const direcao = direcaoAproximada(lugar, alvo) ?? g.direcao;
  const { homens, tiles } = arrumar(state, g, lugar, direcao, dados, tomados);
  let atual = state;
  homens.forEach((u, i) => {
    const aqui = tileDeParada(u);
    const vaga = tiles[i] ?? aqui;
    const fica = mesmoTile(aqui, vaga) || noAlcance(aqui, alvo, dados);
    atual = comUnidade(atual, fica ? virado(u, alvo, dados) : marchandoPara(semRetomar(u), vaga, direcao));
  });
  return comGrupo(atual, { ...g, membros: homens.map((u) => u.id), lugar, direcao });
}

/** A ordem de atirar em `alvo` dada a `ids` (todos atiradores do mesmo lado). Devolve o estado, ou `null` se o lider nao
 *  tem por onde chegar ao alcance. */
export function mandarAtirar(state: GameState, ids: readonly string[], alvo: Unidade, dados: GameData): GameState | null {
  const { state: comAOrdem, grupos } = darOrdem(state, ids, { tipo: 'atacar-unidade', alvo: alvo.id }, dados);
  let atual = comAOrdem;
  let algum = false;
  for (const g of grupos) {
    const posicao = tomarPosicao(atual, g, alvo, dados);
    atual = posicao ?? comGrupo(atual, comOrdem(g, null));
    if (posicao !== null) algum = true;
  }
  return algum ? atual : null;
}

/** O lado humano nao ve `alvo`? So vale para escolher alvo novo: o ja escolhido e seguido mesmo fora da vista, como no KaM
 *  (F-COMBATE-ALVO-NA-VISTA, aceite c; src/units/KM_UnitGroup.pas:1083-1092, no 731a8a4). A vista
 *  e a do comeco do passo: e a que esta pronta, e a que o jogador tinha na tela. */
function foraDaVista(antes: GameState, g: GrupoMilitar, alvo: Unidade, dados: GameData): boolean {
  return antes.unidades.porId[alvo.id] !== undefined
    && ordemDoJogadorSemVista(antes, g.membros, (lado) => unidadeNaVista(antes, alvo.id, dados, lado));
}

/** Um passo do bando que atira com ordem de ataque a `alvo`. */
function acompanharOTiro(state: GameState, g: GrupoMilitar, alvo: Unidade, conferir: boolean, dados: GameData): GameState {
  let atual = state;
  // quem anda para o lugar dele e ja alcanca o alvo para ali (KM_UnitWarrior.pas:698-703); o lider, quando a frente inteira alcanca
  const colunas = colunasDaFormacao(g.colunas, g.membros.length, dados);
  homensDe(state, g).forEach((u, i) => {
    if (u.fsm !== FSM_MARCHANDO || (u.fsmData.progresso ?? 0) > 0) return;
    if (i === 0 ? aFrenteAlcanca(u, alvo, colunas, dados) : noAlcance(u, alvo, dados)) atual = comUnidade(atual, virado(u, alvo, dados));
  });
  const lider = atual.unidades.porId[g.membros[0] ?? ''];
  if (lider === undefined) return atual;
  // o lider que parou antes (o alvo veio ao encontro) e o novo lugar do bando
  let grupo = g;
  if (lider.fsm !== FSM_MARCHANDO && (g.lugar === undefined || !mesmoTile(g.lugar, lider))) {
    grupo = { ...g, lugar: noTile(lider) };
    atual = comGrupo(atual, grupo);
  }
  if (!conferir) return atual;
  if (distanciaEmTiles(grupo.lugar ?? lider, alvo) > dados.combate.aDistancia.alcanceMaximo_tiles) {
    // o alvo recuou: a tropa toma posicao de novo
    return tomarPosicao(atual, grupo, alvo, dados) ?? comGrupo(atual, comOrdem(grupo, null));
  }
  for (const id of grupo.membros) {
    const u = atual.unidades.porId[id];
    if (u !== undefined && u.fsm === 'ocioso') atual = comUnidade(atual, virado(u, alvo, dados));
  }
  return atual;
}

/** A ordem acabou. Quem atira para onde esta; o corpo a corpo refaz a formacao em volta do lider, virado para onde ele lutava. */
function encerrar(state: GameState, g: GrupoMilitar, dados: GameData): GameState {
  const chefe = state.unidades.porId[g.membros[0] ?? ''];
  if (g.classe !== 'distancia' && chefe !== undefined) {
    const livre = comOrdem(g, null, { lugar: tileDeParada(chefe), direcao: direcaoDe(chefe) });
    return refazerFileira(comGrupo(state, livre), livre, dados);
  }
  let atual = state;
  for (const u of homensDe(state, g)) if (u.fsm === FSM_MARCHANDO) atual = comUnidade(atual, parado(u, g.direcao));
  const lider = atual.unidades.porId[g.membros[0] ?? ''];
  return comGrupo(atual, comOrdem(g, null, lider === undefined ? {} : { lugar: tileDeParada(lider) }));
}

/** Quem ficou a toa volta a ir ao alvo, se ha lugar em volta dele. Todos a toa com lugar livre: nao ha caminho, e a ordem acaba. */
function perseguir(state: GameState, g: GrupoMilitar, alvo: Unidade, dados: GameData): GameState {
  const homens = homensDe(state, g);
  const parados = homens.filter((u) => u.fsm === 'ocioso');
  if (parados.length === 0 || !temVaga(state, alvo, dados)) return state;
  if (parados.length === homens.length) return encerrar(state, g, dados);
  let atual = state;
  for (const u of parados) atual = comUnidade(atual, { ...semRetomar(u), fsm: FSM_INDO_LUTAR, fsmData: { alvoUnidade: alvo.id } });
  return atual;
}

/** Caiu o alvo: o bando passa ao homem do mesmo bando inimigo mais perto do lider, entre os que o lado ve (`:1102-1113`). */
function passarAoProximo(state: GameState, g: GrupoMilitar, bando: string | undefined, antes: GameState, dados: GameData): GameState {
  const lider = state.unidades.porId[g.membros[0] ?? ''];
  const inimigos = bando === undefined ? [] : grupoDeId(state, bando)?.membros ?? [];
  const proximo = lider === undefined ? null
    : maisPerto(state, lider, inimigos, (a) => saoInimigos(state, g.lado, a.lado) && !foraDaVista(antes, g, a, dados));
  if (proximo === null) return encerrar(state, g, dados);
  const seguinte: GrupoMilitar = { ...g, ordem: { tipo: 'atacar-unidade', alvo: proximo.id, ...(bando === undefined ? {} : { bando }) } };
  return repetirOrdem(comGrupo(state, seguinte), seguinte, dados);
}

/** Um passo da ordem do bando: cumprida, sai; senao, segue. */
function seguirAOrdem(state: GameState, g: GrupoMilitar, antes: GameState, conferir: boolean, dados: GameData): GameState {
  const { ordem } = g;
  if (ordem === undefined) {
    if (g.arrumando === undefined || !conferir || g.agressores !== undefined) return state;
    return acertarFileira(state, g, dados) ?? comGrupo(state, fileiraFeita(state, g, dados));
  }
  if (ordem.tipo === 'atacar-unidade') {
    const alvo = state.unidades.porId[ordem.alvo];
    const vale = alvo !== undefined && saoInimigos(state, g.lado, alvo.lado);
    if (g.classe === 'distancia') return vale ? acompanharOTiro(state, g, alvo, conferir, dados) : encerrar(state, g, dados);
    if (g.agressores !== undefined) return state; // a briga primeiro
    return vale ? (conferir ? perseguir(state, g, alvo, dados) : state) : passarAoProximo(state, g, ordem.bando, antes, dados);
  }
  // enquanto o bando briga, a ordem espera
  if (!conferir || g.agressores !== undefined) return state;
  const homens = homensDe(state, g);
  // a ordem dura enquanto alguem a cumpre, ou luta no caminho dela
  const cumprindo = homens.some((u) => u.fsm === FSM_LUTANDO || u.retomarMarcha !== undefined
    || (ordem.tipo === 'marchar' && u.fsm === FSM_MARCHANDO)
    || (ordem.tipo === 'investir' && u.fsm === FSM_EM_CARGA)
    || (ordem.tipo === 'atacar-predio' && (u.fsm === FSM_INDO_ATACAR || u.fsm === FSM_ATACANDO || u.fsm === FSM_ATIRANDO)
      && state.predios.porId[ordem.predio] !== undefined));
  if (cumprindo) return state;
  return (ordem.tipo === 'marchar' ? acertarFileira(state, g, dados) : null) ?? comGrupo(state, comOrdem(fileiraFeita(state, g, dados), null));
}

/** Quem briga com quem neste passo: os golpes de perto e os tiros, por quem os recebe, na ordem de `unidades.ordem`. */
interface Brigas {
  readonly golpes: ReadonlyMap<string, readonly string[]>;
  readonly tiros: ReadonlyMap<string, readonly string[]>;
}

function brigasDoPasso(state: GameState): Brigas {
  const porAlvo = (fsm: string): ReadonlyMap<string, readonly string[]> => {
    const mapa = new Map<string, string[]>();
    for (const u of todosNoEstado(state, fsm, () => true)) {
      const alvo = u.fsmData.alvoUnidade;
      if (alvo === undefined) continue;
      const lista = mapa.get(alvo);
      if (lista === undefined) mapa.set(alvo, [u.id]);
      else lista.push(u.id);
    }
    return mapa;
  };
  return { golpes: porAlvo(FSM_LUTANDO), tiros: porAlvo(FSM_ATIRANDO) };
}

/**
 * A memoria do bando (`Member_PickedFight`, `:840-850`): entra quem troca golpe com um homem dele; no bando que atira,
 * tambem em quem ele atira e quem atira nele. Flecha de longe nao entra na memoria do corpo a corpo: puxaria a tropa para
 * fora da formacao. Sai quem morreu ou virou aliado.
 */
function lembrarDosAgressores(state: GameState, g: GrupoMilitar, brigas: Brigas): GrupoMilitar {
  const antes = g.agressores ?? [];
  const vale = (id: string): boolean => {
    const u = state.unidades.porId[id];
    return u !== undefined && saoInimigos(state, g.lado, u.lado) && g.deixados?.includes(id) !== true;
  };
  const agora = new Set(antes.filter(vale));
  for (const id of g.membros) {
    const u = state.unidades.porId[id];
    const luta = u?.fsm === FSM_LUTANDO || (g.classe === 'distancia' && u?.fsm === FSM_ATIRANDO);
    const alvo = luta ? u.fsmData.alvoUnidade : undefined;
    const deLonge = g.classe === 'distancia' ? brigas.tiros.get(id) ?? [] : [];
    for (const outro of [...(alvo === undefined ? [] : [alvo]), ...(brigas.golpes.get(id) ?? []), ...deLonge]) if (vale(outro)) agora.add(outro);
  }
  if (agora.size === antes.length) return g;
  return comAgressores(g, [...agora]);
}

function comAgressores(g: GrupoMilitar, agressores: readonly string[]): GrupoMilitar {
  const { agressores: _a, ...resto } = g;
  void _a;
  return agressores.length === 0 ? resto : { ...resto, agressores };
}

/** O bando de corpo a corpo que luta de perto esquece quem so atira de longe e os bandos com que nao troca golpe
 *  (`OffendersPrune`, `:853-921`): senao a tropa correria atras de um inimigo a cada passo. */
function esquecerOsMenores(state: GameState, g: GrupoMilitar, dados: GameData): GrupoMilitar {
  const antes = g.agressores ?? [];
  const atira = (id: string): boolean => ehADistancia(state.unidades.porId[id]?.tipo ?? '', dados);
  if (g.classe === 'distancia' || antes.every(atira)) return g;
  const naBriga = new Set(homensDe(state, g).filter((u) => u.fsm === FSM_LUTANDO).map((u) => u.fsmData.alvoUnidade as string));
  const bandos = new Set([...naBriga].map((id) => grupoDaUnidade(state, id)?.id));
  const ficam = antes.filter((id) => (atira(id) ? naBriga.has(id) : bandos.has(grupoDaUnidade(state, id)?.id)));
  return ficam.length === antes.length ? g : comAgressores(g, ficam);
}

/** O mais perto de `u` na lista (empate: quem entrou antes) que serve. */
function maisPerto(state: GameState, u: Unidade, ids: readonly string[], serve: (alvo: Unidade) => boolean): Unidade | null {
  let achado: Unidade | null = null;
  let menor = Number.POSITIVE_INFINITY;
  for (const id of ids) {
    const alvo = state.unidades.porId[id];
    if (alvo === undefined) continue;
    const d = (alvo.gx - u.gx) * (alvo.gx - u.gx) + (alvo.gy - u.gy) * (alvo.gy - u.gy);
    if (d < menor && serve(alvo)) { menor = d; achado = alvo; }
  }
  return achado;
}

/** Ha lugar para mais um em volta de `alvo`? Sem isto, quem sobra procuraria caminho a cada conferida, sem achar. */
const temVaga = (state: GameState, alvo: Unidade, dados: GameData): boolean => alvosDeAproximacao(state, alvo, dados)
  .some((t) => encostadas(t, alvo) && primeiroQueOcupa(state, t.gx, t.gy, () => true) === null);

/**
 * K-COMBATE-SOCORRO (`CheckForFight`, `:925-987`): quem nao luta vai ao agressor mais perto. Quem atira so se vira para o
 * que alcanca, e nao sai do lugar; se ninguem alcanca nenhum, esquece todos. Sem RNG: no KaM o agressor e sorteado.
 */
function socorrer(state: GameState, g: GrupoMilitar, dados: GameData): GameState {
  const agressores = g.agressores ?? [];
  let atual = state;
  if (g.classe === 'distancia') {
    let responde = false;
    for (const u of homensDe(state, g)) {
      if (u.fsm === FSM_ATIRANDO || u.fsm === FSM_LUTANDO) { responde = true; continue; }
      if (u.fsm !== 'ocioso') continue;
      const alvo = maisPerto(state, u, agressores, (a) => noAlcance(u, a, dados));
      if (alvo === null) continue;
      responde = true;
      atual = comUnidade(atual, virado(u, alvo, dados));
    }
    // sem ordem, quem apanha de perto e nao tem como atirar fica onde esta: a fileira so se refaz depois dos golpes
    const apanha = (): boolean => homensDe(state, g).some((u) => agressores.some((id) => {
      const a = state.unidades.porId[id];
      return a !== undefined && a.fsm === FSM_LUTANDO && a.fsmData.alvoUnidade === u.id;
    }));
    if (responde || (g.ordem === undefined && apanha())) return atual;
    const esquecido = comAgressores(g, []);
    return repetirOrdem(comGrupo(state, esquecido), esquecido, dados);
  }
  for (const u of homensDe(state, g)) {
    if (u.fsm === FSM_LUTANDO || u.fsm === FSM_EM_CARGA) continue;
    if (u.fsm === FSM_INDO_LUTAR && agressores.includes(u.fsmData.alvoUnidade ?? '')) continue;
    const alvo = maisPerto(state, u, agressores, (a) => temVaga(state, a, dados));
    if (alvo !== null) atual = comUnidade(atual, { ...semRetomar(u), fsm: FSM_INDO_LUTAR, fsmData: { alvoUnidade: alvo.id } });
  }
  return atual;
}

/** Um passo da briga do bando. Esquecido o ultimo agressor, ele retoma a ordem que tinha, ou o lugar dele. */
function cuidarDaBriga(state: GameState, g: GrupoMilitar, brigas: Brigas, acudir: boolean, dados: GameData): GameState {
  if (g.classe === 'apoio') return state;
  const lembrado = lembrarDosAgressores(state, g, brigas);
  const agora = acudir && lembrado.agressores !== undefined ? esquecerOsMenores(state, lembrado, dados) : lembrado;
  if (agora === g && g.agressores === undefined) return state;
  const atual = agora === g ? state : comGrupo(state, agora);
  if (agora.agressores === undefined) return repetirOrdem(atual, agora, dados);
  return acudir ? socorrer(atual, agora, dados) : atual;
}

/**
 * O bando recebe de novo a ordem que ja tem (`OrderRepeat`, `:1610-1623`): entrou gente, saiu gente, ou acabou a briga que o
 * tirou do caminho. Quem luta continua lutando; quem ja cumpre a ordem nao recomeca.
 */
function repetirOrdem(state: GameState, g: GrupoMilitar, dados: GameData, tomados?: Set<string>): GameState {
  const { ordem } = g;
  const alheios = (u: Unidade): boolean => u.fsm === FSM_LUTANDO || emCargaIncontrolavel(u, dados);
  if (ordem === undefined) return refazerFileira(state, g, dados, tomados);
  if (ordem.tipo === 'marchar') {
    const { homens, tiles } = arrumar(state, g, g.lugar as TileDeGrid, g.direcao, dados, tomados);
    let atual = state;
    homens.forEach((u, i) => {
      const tile = tiles[i] ?? tileDeParada(u);
      if (alheios(u)) { if (u.fsm === FSM_LUTANDO) atual = comUnidade(atual, { ...u, retomarMarcha: tile }); return; }
      if (u.fsm === FSM_MARCHANDO && u.fsmData.alvoTile !== undefined && mesmoTile(u.fsmData.alvoTile, tile)) return;
      atual = comUnidade(atual, marchandoPara(semRetomar(u), tile, g.direcao));
    });
    return comGrupo(atual, { ...g, ...aArrumar(dados), membros: homens.map((u) => u.id) });
  }
  if (ordem.tipo === 'atacar-unidade') {
    const alvo = state.unidades.porId[ordem.alvo];
    if (alvo === undefined) return state;
    if (g.classe === 'distancia') return tomarPosicao(state, g, alvo, dados, tomados) ?? state;
    let atual = state;
    for (const u of homensDe(state, g)) {
      if (alheios(u) || u.fsm === FSM_INDO_LUTAR) continue;
      atual = comUnidade(atual, { ...semRetomar(u), fsm: FSM_INDO_LUTAR, fsmData: { alvoUnidade: alvo.id } });
    }
    return atual;
  }
  if (ordem.tipo === 'atacar-predio') {
    if (state.predios.porId[ordem.predio] === undefined) return state;
    let atual = state;
    for (const u of homensDe(state, g)) {
      if (alheios(u) || u.fsm === FSM_INDO_ATACAR || u.fsm === FSM_ATACANDO || u.fsm === FSM_ATIRANDO) continue;
      atual = comUnidade(atual, { ...semRetomar(u), fsm: FSM_INDO_ATACAR, fsmData: { alvo: ordem.predio } });
    }
    return atual;
  }
  return state;
}

export type OrdemDeBando = Extract<Command, { readonly type: 'HaltGroup' | 'SplitGroup' | 'LinkGroups' }>;

/** Parar: marcha, ataque e perseguicao acabam, e a tropa se junta onde o lider esta (`OrderHalt`, `:1466-1483`). */
function parar(state: GameState, g: GrupoMilitar, dados: GameData): GameState {
  const lider = state.unidades.porId[g.membros[0] ?? ''];
  if (lider === undefined) return state;
  const lugar = g.ordem === undefined && g.lugar !== undefined ? g.lugar : tileDeParada(lider);
  const parado = marcharPara(state, g, lugar, g.ordem === undefined || g.ordem.tipo === 'marchar' ? g.direcao : direcaoDe(lider), dados);
  // parar nao e fugir: quem e atacado ali continua sendo acudido
  const { deixados: _d, ...resto } = grupoDeId(parado, g.id) as GrupoMilitar;
  void _d;
  return comGrupo(parado, resto);
}

/** Dividir: o bando misto separa os do primeiro tipo diferente do tipo do lider; o de um tipo so perde a metade de tras
 *  (`OrderSplit`, `:1599-1784`). Os dois repetem a ordem, sem disputar tile. */
function dividir(state: GameState, g: GrupoMilitar, dados: GameData): GameState {
  const tipoDe = (id: string): string | undefined => state.unidades.porId[id]?.tipo;
  const outro = g.membros.map(tipoDe).find((t) => t !== tipoDe(g.membros[0] as string));
  const saem = new Set(outro === undefined ? g.membros.slice(Math.ceil(g.membros.length / 2)) : g.membros.filter((id) => tipoDe(id) === outro));
  const { state: separado, grupos: [novo] } = reunir(state, g.membros.filter((id) => saem.has(id)), dados);
  const fica = grupoDeId(separado, g.id);
  if (novo === undefined || fica === null) return state;
  const fileiras = { colunas: g.colunas, ...(g.colunasFixas === undefined ? {} : { colunasFixas: g.colunasFixas }) };
  // o bando novo fica logo atras do antigo, no lugar das fileiras que saem dele: ninguem disputa tile
  const lider = separado.unidades.porId[fica.membros[0] as string] as Unidade;
  const daFrente = g.lugar ?? tileDeParada(lider);
  const [fx, fy] = passoDaDirecao(g.direcao);
  const atras = Math.ceil(fica.membros.length / colunasDaFormacao(g.colunas, fica.membros.length, dados));
  const lugar = { gx: daFrente.gx - atras * fx, gy: daFrente.gy - atras * fy };
  const { agressores: _a, ...original } = { ...fica, ...fileiras };
  void _a;
  const segundo: GrupoMilitar = { ...novo, ...fileiras, direcao: g.direcao, lugar, ...(g.ordem === undefined ? {} : { ordem: g.ordem }) };
  const tomados = new Set<string>();
  const comOPrimeiro = repetirOrdem(comGrupo(comGrupo(separado, original), segundo), original, dados, tomados);
  return repetirOrdem(comOPrimeiro, segundo, dados, tomados);
}

/** Juntar: os homens de `de` entram no fim de `para`, que repete a ordem com eles (`OrderLinkTo`, `:1486-1529`). */
function juntar(state: GameState, de: GrupoMilitar, para: GrupoMilitar, dados: GameData): GameState {
  const grupos = state.grupos as GruposMilitares;
  const cheio = comMembros(state, para, [...para.membros, ...de.membros], dados);
  const lista = grupos.lista.filter((g) => g.id !== de.id).map((g) => (g.id === para.id ? cheio : g));
  return repetirOrdem({ ...state, grupos: { ...grupos, lista } }, cheio, dados);
}

function motivoDaRecusaDeBando(state: GameState, comando: OrdemDeBando, dados: GameData): MotivoDeRecusaDeBando | null {
  const g = grupoDeId(state, comando.type === 'LinkGroups' ? comando.de : comando.grupo);
  if (g === null) return 'bando-inexistente';
  const investe = (x: GrupoMilitar): boolean => emCargaIncontrolavel(state.unidades.porId[x.membros[0] ?? ''], dados);
  if (comando.type === 'LinkGroups') {
    const para = grupoDeId(state, comando.para);
    if (para === null) return 'bando-inexistente';
    if (para.id === g.id) return 'mesmo-bando';
    if (para.lado !== g.lado) return 'lados-diferentes';
    if (para.classe !== g.classe) return 'classe-diferente';
    if (investe(para)) return 'em-investida';
  }
  if (investe(g)) return 'em-investida';
  return comando.type === 'SplitGroup' && g.membros.length < 2 ? 'um-homem-so' : null;
}

/** K-COMBATE-PARAR-DIVIDIR-JUNTAR — `HaltGroup`, `SplitGroup` e `LinkGroups`. */
export function aplicarOrdemDeBando(state: GameState, comando: OrdemDeBando, dados: GameData): ResultadoDeSistema {
  const s = comGruposFormados(state, dados);
  const grupo = comando.type === 'LinkGroups' ? comando.de : comando.grupo;
  const motivo = motivoDaRecusaDeBando(s, comando, dados);
  if (motivo !== null) return { state, events: [{ type: 'command-rejected', command: comando.type, grupo, motivo }] };
  const g = grupoDeId(s, grupo) as GrupoMilitar;
  if (comando.type === 'HaltGroup') return { state: parar(s, g, dados), events: [] };
  if (comando.type === 'SplitGroup') return { state: dividir(s, g, dados), events: [] };
  return { state: juntar(s, g, grupoDeId(s, comando.para) as GrupoMilitar, dados), events: [] };
}

/** Um passo dos bandos, na ordem da lista. `antes` e o estado com que o passo comecou (a vista pronta). */
export function sistemaDosGrupos(state: GameState, antes: GameState, dados: GameData, tick: number): GameState {
  const casa = organizarGrupos(state, antes, dados);
  let atual = casa.state;
  for (const id of casa.refazer) {
    const g = grupoDeId(atual, id);
    // em luta, ninguem larga o adversario para acertar a fileira: ela se refaz quando a briga acaba
    if (g !== null && g.agressores === undefined) atual = repetirOrdem(atual, g, dados);
  }
  if (atual.grupos === undefined) return atual;
  const conferir = tick % dados.combate.grupo.ticksParaConferirAOrdem === 0;
  const acudir = tick % dados.combate.grupo.ticksParaSocorrer === 0;
  const brigas = brigasDoPasso(atual);
  for (const { id } of atual.grupos.lista) {
    const g = grupoDeId(atual, id);
    if (g === null) continue;
    atual = cuidarDaBriga(atual, g, brigas, acudir, dados);
    atual = seguirAOrdem(atual, grupoDeId(atual, id) ?? g, antes, conferir, dados);
  }
  return atual;
}
