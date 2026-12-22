/**
 * K-IA-ATAQUE-EM-FORMACAO — o ataque da IA e das ondas da fase: a tropa se junta, avanca em formacao e so entao luta.
 *
 * As ordens sao as do jogador (marchar, atacar unidade, atacar predio), dadas a bandos: corpo a corpo a frente, quem atira
 * atras, cavalaria pelo flanco (`disposicao`, `sim/grupos.ts`). Os numeros sao de `combat.json: ataqueDaIA`.
 *  1. JUNTAR: todos marcham para a primeira parada, a `reuniao_tilesDoAlvo` do alvo no caminho da frente.
 *  2. AVANCAR: parada a parada, a `lance_tiles` uma da outra. A seguinte so sai com todos no lugar, ou `ticksDePrazo` depois
 *     de o lider chegar. A cavalaria anda mais que quem vai a pe: ela so sai para a parada quando a frente chega la, e assim
 *     nao passa a frente dela nem lhe tapa o caminho.
 *  3. SOLTAR: na ultima parada, com tropa inimiga a `ameaca_tiles` da frente (depois de juntos), ou quando alguem luta. Cada
 *     bando vai a tropa que o ameaca, ou ao alvo; a cavalaria espera a frente encostar e vai primeiro a quem atira.
 *
 * No KaM o ataque da IA manda cada bando direto ao alvo (`TKMGeneral.OrderAttack`, src/ai/KM_AIGeneral.pas); juntar antes e
 * decisao de Pianco. Deterministico: sem RNG, na ordem dos ataques e dos bandos.
 */
import { saoInimigos } from '../times';
import type { AtaqueEmFormacao, GameState, GrupoMilitar, Unidade } from '../state';
import type { GameData } from '../data/types';
import type { TileDeGrid } from '../estradas';
import { direcaoAproximada, direcaoDe, distanciaEmTiles, ehADistancia } from '../combate';
import { classeDaUnidade } from '../condicao';
import { ehAlvoDeCaptura } from '../fase';
import { grupoDeId, reunir } from '../grupos';
import { buscarCaminho } from '../pathfinding';
import { maisPertoNoRaio } from '../indice-por-tile';
import { FSM_LUTANDO, mandarLutar } from './combate';
import { FSM_ATACANDO, anelDeAtaque, mandarAtacarPredio } from './cerco';
import { mandarMarchar, tileDeParada } from './grupos';
import { FSM_MARCHANDO } from './marcha';

type Alvo = { readonly predio: string } | { readonly unidade: string };

const ataquesDe = (state: GameState): readonly AtaqueEmFormacao[] => state.grupos?.ataques ?? [];

function comAtaques(state: GameState, ataques: readonly AtaqueEmFormacao[]): GameState {
  if (state.grupos === undefined) return state;
  const { ataques: _a, ...resto } = state.grupos;
  void _a;
  return { ...state, grupos: ataques.length === 0 ? resto : { ...resto, ataques } };
}

const daFrente = (g: GrupoMilitar): boolean => g.classe === 'corpoACorpo' || g.classe === 'antiCavalo';
const aCavalo = (g: GrupoMilitar): boolean => g.classe === 'montado';
const homensDe = (state: GameState, grupos: readonly GrupoMilitar[]): Unidade[] => grupos
  .flatMap((g) => g.membros).map((id) => state.unidades.porId[id]).filter((u): u is Unidade => u !== undefined);

/** Quem ja esta num ataque: nao vai guarnecer, nem entra noutro. */
export function emAtaque(state: GameState): ReadonlySet<string> {
  const bandos = new Set(ataquesDe(state).flatMap((a) => a.bandos));
  if (bandos.size === 0) return bandos;
  return new Set((state.grupos?.lista ?? []).filter((g) => bandos.has(g.id)).flatMap((g) => g.membros));
}

/** De onde se ataca o alvo, do mais perto de `de` ao mais longe. `null`: nao ha mais alvo. */
function lugaresDoAlvo(state: GameState, ataque: AtaqueEmFormacao, de: TileDeGrid, dados: GameData): readonly TileDeGrid[] | null {
  if (ataque.unidade !== undefined) {
    const u = state.unidades.porId[ataque.unidade];
    return u === undefined || !saoInimigos(state, ataque.lado, u.lado) ? null : [{ gx: u.gx, gy: u.gy }];
  }
  const predio = state.predios.porId[ataque.predio ?? ''];
  if (predio === undefined || !saoInimigos(state, ataque.lado, predio.lado)) return null;
  return [...anelDeAtaque(state, predio, dados)].sort((a, b) => distanciaEmTiles(de, a) - distanciaEmTiles(de, b));
}

/** As paradas no caminho da frente: a da reuniao, os lances e a ultima, de onde se ataca. */
function paradasDaRota(rota: readonly TileDeGrid[], aqui: TileDeGrid, dados: GameData): TileDeGrid[] {
  const { reuniao_tilesDoAlvo, lance_tiles, contato_tilesDoAlvo } = dados.combate.ataqueDaIA;
  const caminho = [aqui, ...rota];
  const ultima = Math.max(0, caminho.length - 1 - contato_tilesDoAlvo);
  const lista: TileDeGrid[] = [];
  for (let i = Math.max(0, caminho.length - 1 - reuniao_tilesDoAlvo); i < ultima; i += lance_tiles) lista.push(caminho[i] as TileDeGrid);
  lista.push(caminho[ultima] as TileDeGrid);
  return lista;
}

/** A ordem direta ao alvo, a de sempre: quando a tropa se solta, ou quando nao ha caminho para medir. */
function irAoAlvo(state: GameState, ids: readonly string[], ataque: AtaqueEmFormacao, dados: GameData): GameState {
  return ataque.unidade === undefined ? mandarAtacarPredio(state, ids, ataque.predio ?? '', dados) : mandarLutar(state, ids, ataque.unidade, dados) ?? state;
}

function marcharAteAParada(
  state: GameState, ataque: AtaqueEmFormacao, homens: readonly Unidade[], dados: GameData, parte?: (g: GrupoMilitar) => boolean,
): GameState {
  const lugar = ataque.paradas[ataque.parada] as TileDeGrid;
  const adiante = ataque.paradas[ataque.parada + 1] ?? lugaresDoAlvo(state, ataque, lugar, dados)?.[0] ?? lugar;
  const direcao = direcaoAproximada(lugar, adiante) ?? direcaoDe(homens[0] as Unidade);
  return mandarMarchar(state, homens.map((u) => u.id), lugar, direcao, undefined, dados, parte);
}

/** `ids` (todos do mesmo lado) partem juntos contra o alvo. */
export function partirParaOAtaque(state: GameState, ids: readonly string[], alvo: Alvo, dados: GameData): GameState {
  const { state: formados, grupos } = reunir(state, ids, dados);
  const homens = homensDe(formados, grupos);
  const [lider] = homens;
  if (lider === undefined) return state;
  const aqui = tileDeParada(lider);
  const base: AtaqueEmFormacao = { lado: lider.lado, ...alvo, bandos: grupos.map((g) => g.id), paradas: [aqui], parada: 0 };
  const lugares = lugaresDoAlvo(formados, base, aqui, dados) ?? [];
  const rota = lugares.length === 0 ? null : buscarCaminho(formados, aqui, lugares, 'livre', dados);
  if (rota === null) return irAoAlvo(formados, ids, base, dados);
  const ataque: AtaqueEmFormacao = { ...base, paradas: paradasDaRota(rota.tiles, aqui, dados) };
  return marcharAteAParada(comAtaques(formados, [...ataquesDe(formados), ataque]), ataque, homens, dados);
}

/** A tropa inimiga mais perto de `u`, a ate `raio`. */
function tropaPerto(state: GameState, u: Unidade, raio: number, serve: (outro: Unidade) => boolean, dados: GameData): Unidade | null {
  return maisPertoNoRaio(state, u.gx, u.gy, raio, (outro) => {
    if (!saoInimigos(state, u.lado, outro.lado) || classeDaUnidade(outro.tipo, dados) !== 'militar' || ehAlvoDeCaptura(state, outro, dados)) return null;
    const d = distanciaEmTiles(u, outro);
    return d <= raio && serve(outro) ? d : null;
  });
}

/** Solta a tropa: cada bando sem briga nem ordem de ataque vai a tropa que o ameaca, ou ao alvo. */
function lutar(state: GameState, ataque: AtaqueEmFormacao, grupos: readonly GrupoMilitar[], dados: GameData, tick: number): GameState {
  const raio = dados.combate.ataqueDaIA.ameaca_tiles;
  const solto = ataque.solto ?? tick;
  const frente = homensDe(state, grupos.filter(daFrente));
  const encostou = frente.length === 0 || tick - solto >= dados.combate.ataqueDaIA.ticksDePrazo
    || frente.some((u) => u.fsm === FSM_LUTANDO || u.fsm === FSM_ATACANDO);
  let atual = ataque.solto === undefined ? trocar(state, ataque, { ...ataque, solto }) : state;
  for (const g of grupos) {
    if (g.classe === 'apoio' || g.agressores !== undefined || (g.ordem !== undefined && g.ordem.tipo !== 'marchar')) continue;
    if (g.classe === 'montado' && !encostou) continue;
    const lider = atual.unidades.porId[g.membros[0] ?? ''];
    if (lider === undefined) continue;
    const queAtira = g.classe === 'montado' ? tropaPerto(atual, lider, raio * 2, (o) => ehADistancia(o.tipo, dados), dados) : null;
    const inimigo = queAtira ?? tropaPerto(atual, lider, raio, () => true, dados);
    const contraATropa = inimigo === null ? null : mandarLutar(atual, g.membros, inimigo.id, dados);
    atual = contraATropa ?? irAoAlvo(atual, g.membros, ataque, dados);
  }
  return atual;
}

const trocar = (state: GameState, antigo: AtaqueEmFormacao, novo: AtaqueEmFormacao | null): GameState =>
  comAtaques(state, ataquesDe(state).flatMap((a) => (a !== antigo ? [a] : novo === null ? [] : [novo])));

function passoDoAtaque(state: GameState, ataque: AtaqueEmFormacao, dados: GameData, tick: number): GameState {
  const { ameaca_tiles, ticksDePrazo } = dados.combate.ataqueDaIA;
  const grupos = ataque.bandos.map((id) => grupoDeId(state, id)).filter((g): g is GrupoMilitar => g !== null);
  const lider = state.unidades.porId[(grupos.find(daFrente) ?? grupos.find((g) => g.classe !== 'apoio'))?.membros[0] ?? ''];
  // sem quem lute, o ataque acabou
  if (lider === undefined) return trocar(state, ataque, null);
  if (lugaresDoAlvo(state, ataque, lider, dados) === null) {
    // caiu o alvo: contra tropa, segue contra a que estiver perto; predio, a IA escolhe o proximo
    const outra = ataque.unidade === undefined ? null : tropaPerto(state, lider, ameaca_tiles * 2, () => true, dados);
    return trocar(state, ataque, outra === null ? null : { ...ataque, unidade: outra.id });
  }
  if (ataque.solto !== undefined) return lutar(state, ataque, grupos, dados, tick);
  const homens = homensDe(state, grupos);
  const contato = grupos.some((g) => g.agressores !== undefined) || homens.some((u) => u.fsm === FSM_LUTANDO)
    || (ataque.parada > 0 && tropaPerto(state, lider, ameaca_tiles, () => true, dados) !== null);
  if (contato) return lutar(state, ataque, grupos, dados, tick);
  const misto = grupos.some(daFrente) && grupos.some(aCavalo);
  if (misto && ataque.parada > 0 && ataque.chegou === undefined && lider.fsm !== FSM_MARCHANDO) {
    return marcharAteAParada(trocar(state, ataque, { ...ataque, chegou: tick }), ataque, homens, dados, aCavalo);
  }
  if (homens.some((u) => u.fsm === FSM_MARCHANDO)) {
    if (lider.fsm === FSM_MARCHANDO) return state;
    if (ataque.chegou === undefined) return trocar(state, ataque, { ...ataque, chegou: tick });
    if (tick - ataque.chegou < ticksDePrazo) return state;
  }
  if (ataque.parada + 1 >= ataque.paradas.length) return lutar(state, ataque, grupos, dados, tick);
  const { chegou: _c, ...resto } = ataque;
  void _c;
  const seguinte: AtaqueEmFormacao = { ...resto, parada: ataque.parada + 1 };
  return marcharAteAParada(trocar(state, ataque, seguinte), seguinte, homens, dados, misto ? (g) => !aCavalo(g) : undefined);
}

/** Um passo dos ataques, na ordem em que partiram e no compasso em que os bandos conferem a ordem. */
export function sistemaDosAtaques(state: GameState, dados: GameData, tick: number): GameState {
  if (tick % dados.combate.grupo.ticksParaConferirAOrdem !== 0) return state;
  return ataquesDe(state).reduce((atual, ataque) => passoDoAtaque(atual, ataque, dados, tick), state);
}
