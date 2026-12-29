// O que o bando na mao precisa saber da luta: quem o ameaca, quem ele mira, quem dele atira, quem esta sendo convertido e
// quanto de vida falta. Puro: tudo sai do estado, e nada do que o lado local nao ve.
import { gameData } from '../../../sim/data';
import type { Command } from '../../../sim/commands';
import { FSM_EM_CARGA } from '../../../sim/carga';
import { defDaTropa, ehADistancia, naoLuta, noAlcance, noArco } from '../../../sim/combate';
import { grupoDaUnidade } from '../../../sim/grupos';
import { predioNoTile } from '../../../sim/selectors';
import type { GameState, GrupoMilitar, Unidade } from '../../../sim/state';
import { aplicarMoveUnits } from '../../../sim/systems/marcha';
import { saoInimigos } from '../../../sim/times';
import { FSM_CONVERTENDO, FSM_INDO_CONVERTER } from '../../../sim/systems/padre';
import { hpMaximoDoTipo } from '../../../sim/vida';
import type { VisaoLocal } from '../ponte/visao-local';

type Olho = Pick<VisaoLocal, 'unidade' | 'predio'>;

interface Tile { readonly gx: number; readonly gy: number }
interface DestinoDoBando extends Tile { readonly direcao: number }

/** Um inimigo que ameaca a tropa na mao, e por qual arma: cada classe tem uma forma no chao. */
export interface Ameaca { readonly id: string; readonly classe: 'mao' | 'tiro' | 'cavalo' }

export interface LutaDoBando {
  /** Os inimigos que lutam com o bando, pela memoria dele. */
  readonly ameacas: readonly string[];
  /** Quem ameaca o bando agora, tambem antes do primeiro golpe. */
  readonly sinais: readonly Ameaca[];
  /** Unidades e predios que a ordem do bando manda atacar ou converter. */
  readonly alvos: readonly string[];
  readonly atiradores: readonly Unidade[];
  /** Para onde os bandos marcham: o lugar do lider e a frente (0..7), enquanto a ordem dura. */
  readonly destinos: readonly DestinoDoBando[];
}
export const SEM_LUTA: LutaDoBando = { ameacas: [], sinais: [], alvos: [], atiradores: [], destinos: [] };

/** Quanto a regra tirou a marcha do lugar pedido por causa de uma casa que o lado nao ve. `de`: o lugar que a regra deu. */
interface DesvioDaMarcha { readonly casa: string | null; readonly de: Tile; readonly dx: number; readonly dy: number; readonly giro: number }
/** Por homem, as ultimas ordens dele: a mais nova no fim. */
export type DesviosDaMarcha = ReadonlyMap<string, readonly DesvioDaMarcha[]>;
export const SEM_DESVIO: DesviosDaMarcha = new Map();
/** Quantas ordens de um homem podem estar entre o clique e a regra: em rede, a ordem leva alguns passos para valer. */
const ORDENS_GUARDADAS = 4;

/** A ordem de marcha sobre uma casa escondida vai para a porta dela, e isso e da regra. A marca no chao mostra o lugar que a
 *  mesma ordem teria no estado como o lado o conhece. A diferenca fica guardada, com o lugar da regra a que ela pertence: entre o clique
 *  da ordem seguinte e o passo em que ela vale, a marca ainda e a da ordem velha. */
export function guardarDesvio(
  atuais: DesviosDaMarcha, estado: GameState, visao: Pick<VisaoLocal, 'predio' | 'conhecido'>,
  comando: Extract<Command, { type: 'MoveUnits' }>, clicado: Tile | null,
): DesviosDaMarcha {
  const sob = clicado === null ? null : predioNoTile(estado, clicado.gx, clicado.gy);
  const casa = sob === null || visao.predio(sob) ? null : sob;
  if (casa === null && !comando.unidades.some((id) => atuais.has(id))) return atuais;
  const naRegra = aplicarMoveUnits(estado, comando, gameData).state;
  const noConhecido = casa === null || clicado === null ? naRegra
    : aplicarMoveUnits(visao.conhecido.ler(estado), { ...comando, destino: { gx: clicado.gx, gy: clicado.gy } }, gameData).state;
  const novos = new Map(atuais);
  for (const id of comando.unidades) {
    const [vai, iria] = [grupoDaUnidade(naRegra, id), grupoDaUnidade(noConhecido, id)];
    if (vai?.lugar === undefined || iria?.lugar === undefined) continue;
    const d: DesvioDaMarcha = { casa, de: vai.lugar, dx: iria.lugar.gx - vai.lugar.gx, dy: iria.lugar.gy - vai.lugar.gy, giro: (iria.direcao - vai.direcao + 8) % 8 };
    novos.set(id, [...(atuais.get(id) ?? []), d].slice(-ORDENS_GUARDADAS));
  }
  return novos;
}

/** Onde a marca do bando aparece: o lugar da regra, descontada a casa que ninguem viu. */
function lugarDaMarca(g: GrupoMilitar, lugar: Tile, olho: Olho, desvios: DesviosDaMarcha): DestinoDoBando {
  const guardados = desvios.size === 0 ? undefined : g.membros.map((id) => desvios.get(id)).find((d) => d !== undefined);
  const d = guardados?.filter((k) => k.de.gx === lugar.gx && k.de.gy === lugar.gy).at(-1) ?? guardados?.at(-1);
  if (d === undefined || d.casa === null || olho.predio(d.casa)) return { gx: lugar.gx, gy: lugar.gy, direcao: g.direcao };
  return { gx: lugar.gx + d.dx, gy: lugar.gy + d.dy, direcao: (g.direcao + d.giro) % 8 };
}

/** A distancia, em celulas, em que o cavaleiro e quem corre em carga ja contam como ameaca. */
const CHEGANDO = 6;
/** Quem pode ferir a tropa agora: quem esta encostado nela, o atirador que acerta alguem dela sem se virar (ou que ja atirou e ainda
 *  alcanca), e o cavaleiro ou a carga chegando. Quem brigou e ficou para tras nao leva marca. */
export function ameacasDaTropa(estado: GameState, tropa: readonly string[], olho: Pick<Olho, 'unidade'>, agressores: ReadonlySet<string>): Ameaca[] {
  const meus = tropa.flatMap((id) => estado.unidades.porId[id] ?? []);
  if (meus.length === 0) return [];
  const longe = Math.max(CHEGANDO, gameData.combate.aDistancia.alcanceMaximo_tiles);
  const [x0, x1, y0, y1] = [Math.min(...meus.map((u) => u.gx)) - longe, Math.max(...meus.map((u) => u.gx)) + longe, Math.min(...meus.map((u) => u.gy)) - longe, Math.max(...meus.map((u) => u.gy)) + longe];
  const lista: Ameaca[] = [];
  for (const id of estado.unidades.ordem) {
    const u = estado.unidades.porId[id];
    if (u === undefined || !saoInimigos(estado, u.lado, meus[0]!.lado)) continue;
    const briga = agressores.has(id);
    if (u.gx < x0 || u.gx > x1 || u.gy < y0 || u.gy > y1) continue;
    const def = defDaTropa(u.tipo, gameData);
    if (def === null || !olho.unidade(id)) continue;
    const classe = ehADistancia(u.tipo, gameData) ? 'tiro' : def.montado === true ? 'cavalo' : 'mao';
    const vem = classe === 'cavalo' || u.fsm === FSM_EM_CARGA;
    const fere = (m: Unidade): boolean => (classe === 'tiro' ? noAlcance(u, m, gameData) && (briga || noArco(u, m, gameData)) : Math.max(Math.abs(m.gx - u.gx), Math.abs(m.gy - u.gy)) <= (vem ? CHEGANDO : 1));
    if (!naoLuta(u.tipo, gameData) && meus.some(fere)) lista.push({ id, classe });
  }
  return lista;
}

/** Numa fileira que luta, uma marca por homem vira um muro que tapa a fileira de tras. Da mesma classe, uma vale por quem esta a menos disto
 *  dela, em celulas. */
export const TRECHO_DA_AMEACA = 3;
/** Quais ameacas levam marca na tela. A lista de quem ameaca nao muda: isto e so o desenho. */
export function marcasDaAmeaca(estado: GameState, sinais: readonly Ameaca[]): readonly Ameaca[] {
  const postas: { readonly s: Ameaca; readonly gx: number; readonly gy: number }[] = [];
  for (const s of sinais) {
    const u = estado.unidades.porId[s.id];
    if (u === undefined || postas.some((p) => p.s.classe === s.classe && Math.hypot(p.gx - u.gx, p.gy - u.gy) < TRECHO_DA_AMEACA)) continue;
    postas.push({ s, gx: u.gx, gy: u.gy });
  }
  return postas.map((p) => p.s);
}

export function lutaDoBando(estado: GameState, tropa: readonly string[], olho: Olho, desvios: DesviosDaMarcha = SEM_DESVIO): LutaDoBando {
  if (tropa.length === 0) return SEM_LUTA;
  const mao = new Set(tropa);
  const ameacas = new Set<string>();
  const alvos = new Set<string>();
  const destinos: DestinoDoBando[] = [];
  const mirar = (id: string): void => { if ((estado.unidades.porId[id] !== undefined && olho.unidade(id)) || (estado.predios.porId[id] !== undefined && olho.predio(id))) alvos.add(id); };
  for (const g of estado.grupos?.lista ?? []) {
    if (!g.membros.some((id) => mao.has(id))) continue;
    for (const id of g.agressores ?? []) if (estado.unidades.porId[id] !== undefined && olho.unidade(id)) ameacas.add(id);
    if (g.ordem?.tipo === 'atacar-unidade') mirar(g.ordem.alvo);
    else if (g.ordem?.tipo === 'atacar-predio') mirar(g.ordem.predio);
    else if (g.ordem?.tipo === 'marchar' && g.lugar !== undefined) destinos.push(lugarDaMarca(g, g.lugar, olho, desvios));
  }
  const atiradores: Unidade[] = [];
  for (const id of tropa) {
    const u = estado.unidades.porId[id];
    if (u === undefined) continue;
    if (ehADistancia(u.tipo, gameData)) atiradores.push(u);
    if ((u.fsm === FSM_CONVERTENDO || u.fsm === FSM_INDO_CONVERTER) && u.fsmData.alvoUnidade !== undefined) mirar(u.fsmData.alvoUnidade);
  }
  return { ameacas: [...ameacas], sinais: ameacasDaTropa(estado, tropa, olho, ameacas), alvos: [...alvos], atiradores, destinos };
}

/** 0 = inteiro, 1 = morto; `null` para quem nao tem vida de combate. */
export function vidaPerdida(u: Unidade): number | null {
  const cheia = hpMaximoDoTipo(u.tipo, gameData);
  if (cheia === null || cheia <= 0) return null;
  return Math.min(1, Math.max(0, 1 - (u.hp ?? cheia) / cheia));
}

/** As rezas em curso: quem esta para mudar de lado, e quanto da volta ja fechou. So com o padre a vista: senao o anel o denunciaria. */
export function rezas(estado: GameState, olho: Olho): { readonly alvo: string; readonly fracao: number }[] {
  const c = gameData.combate.padre;
  const lista: { alvo: string; fracao: number }[] = [];
  for (const id of estado.unidades.ordem) {
    const u = estado.unidades.porId[id];
    if (u === undefined || u.fsm !== FSM_CONVERTENDO || u.fsmData.alvoUnidade === undefined) continue;
    if (!olho.unidade(id) || !olho.unidade(u.fsmData.alvoUnidade)) continue;
    const passos = (u.fsmData.intervaloDaOracao ?? 0) * c.ticksDoIntervalo + (u.fsmData.oracao ?? 0);
    lista.push({ alvo: u.fsmData.alvoUnidade, fracao: Math.min(1, passos / Math.max(1, c.intervaloGarantido * c.ticksDoIntervalo)) });
  }
  return lista;
}
