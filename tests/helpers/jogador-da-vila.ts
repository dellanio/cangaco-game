/**
 * K-ENTREGA-CAMPANHA-PELA-INTERFACE (BUILD_PLAN.md) — o jogador que monta vila: o lado deliberado das fases que pedem economia.
 *
 * Ele le o estado e devolve os mesmos comandos que o mouse da (`PlaceBlueprint`, `PlaceRoad`, `PlowField`, `EnqueueTraining`, `SetProductionQuota`,
 * `TrainSoldier`, `FeedUnits` e as ordens de tropa de `jogador-da-campanha.ts`). Quem joga pela pagina traduz cada comando em cliques
 * (`tools/sertao/campanha.mjs`); a prova sem tela os passa direto ao `step`.
 *
 * Nao ha memoria fora do que se passa em `Lembranca`, e nada aqui e do jogo: os numeros sao do JOGADOR de teste, e nao entram em `data/`.
 */
import type { Command } from '../../src/sim/commands';
import type { GameData } from '../../src/sim/data/types';
import type { GameState, Predio, PredioCompleto, Unidade } from '../../src/sim/state';
import { LADO_DO_JOGADOR } from '../../src/sim/state';
import { classeDaUnidade } from '../../src/sim/condicao';
import { estaDesbloqueado } from '../../src/sim/desbloqueio';
import { canPlace } from '../../src/sim/placement';
import type { TileDeGrid } from '../../src/sim/estradas';
import { canPlaceRoad, chaveDeTile, tilesDaPorta } from '../../src/sim/estradas';
import { canPlowField } from '../../src/sim/campos';
import { colheitaAoAlcanceDaCaixa } from '../../src/sim/recursos';
import { caixaDeTipo, caixaDoPredio } from '../../src/sim/footprint';
import { filaDaEscola } from '../../src/sim/escola';
import { motivoDaRecusaDeSoldado, requisitosDoTipo } from '../../src/sim/quartel';
import { FSM_ATACANDO } from '../../src/sim/systems/cerco';
import { vaiPedirComida } from '../../src/sim/systems/alimentar';
import { buscarCaminho } from '../../src/sim/pathfinding';
import { ehAlvoDeCaptura, faseDaCampanha, tilesParaNascer, trancadoNaFase } from '../../src/sim/fase';
import { direcaoEntre } from '../../src/sim/combate';
import { predioNaVista, unidadeNaVista } from '../../src/sim/nevoa';
import { CADA_TICKS, militares } from './jogador-da-campanha';

export interface PlanoDaVila {
  /** O que levantar, na ordem. O mesmo tipo repetido e outro predio. */
  readonly obras: readonly string[];
  /** Levantado so para abrir o proximo no menu: fica sem gente, e o ouro vai para recruta. */
  readonly semGente?: readonly string[];
  /** Quantos carregadores e obreiros a vila quer. */
  readonly serfs: number;
  readonly laborers: number;
  /** O que formar no quartel, na ordem de preferencia; forma-se o primeiro que tiver arma e recruta. */
  readonly tropas: readonly string[];
  /** A encomenda de cada oficina. */
  readonly encomendas: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Com quantos militares a tropa sai de casa. `null`: nunca sai, a fase e de segurar. */
  readonly atacarCom: number | null;
  /** Nunca antes deste passo: a investida que vem primeiro e recebida em casa. */
  readonly atacarDe?: number;
  /** Por onde a tropa chega ao alvo, quando o caminho mais curto passa pela guarda. */
  readonly rota?: readonly (readonly [number, number])[];
  /** O golpe: chegando a vista do alvo, todos derrubam o predio, e so depois cuidam da guarda. */
  readonly golpe?: boolean;
  /** Quem ja esta no cerco nao o larga: serve contra guarda espalhada, que chega de poucos em poucos. */
  readonly firme?: boolean;
  /** A ordem em que os predios caem, pelo canto de cada um. Sem isto, o mais perto da tropa, perguntado a cada lance. */
  readonly alvos?: readonly (readonly [number, number])[];
  /** De quantos em quantos tiles a tropa anda longe do inimigo, antes de esperar os de tras. Sem isto, doze: com prazo e alvo longe, a espera custa a
   *  fase. Quem anda assim tambem nao se aproxima passo a passo de guarda com menos da metade dos homens dele: entra. */
  readonly passada?: number;
  /** Os que se formam depois da saida viram uma segunda turma, com os alvos dela, quando chegam a tantos homens. */
  readonly segundaTurma?: { readonly com: number; readonly alvos: readonly (readonly [number, number])[] };
  /** So vai quem estava pronto na saida; quem se forma depois fica guardando a vila. */
  readonly soQuemSaiu?: boolean;
  /** Onde a tropa espera. Sem isto, diante do quartel, ou do armazem. */
  readonly casa?: readonly [number, number];
  /** O passo em que sai com o que tiver. */
  readonly atacarAte: number | null;
  /** Quantas obras ficam abertas ao mesmo tempo. Sem isto, duas. */
  readonly obrasDeUmaVez?: number;
  /** Por casa: com quantos tiles ao alcance ela ja vale a obra. Sem isto, tres. */
  readonly veioMinimo?: Readonly<Record<string, number>>;
}

/** O que o jogador lembra entre uma olhada e outra. */
export interface Lembranca { saiu: boolean; comeuEm: number; alvo: string | null; alvoEm: number; semLugarAte: Record<string, number>; naRota: number; quem: readonly string[] | null; segunda: Lembranca | null }
export const lembrancaNova = (): Lembranca => ({ saiu: false, comeuEm: -Infinity, alvo: null, alvoEm: -Infinity, semLugarAte: {}, naRota: 0, quem: null, segunda: null });

/** De quantos em quantos passos ele olha a vila (3 s). */
export const CADA_OLHADA = 30;
const RAIO_DA_VILA = 26;
const OBRAS_AO_MESMO_TEMPO = 2;
const TILES_DE_ROCA = 10;
const PEDRA_DE_SOBRA = 25;

const predios = (s: GameState): Predio[] =>
  s.predios.ordem.map((id) => s.predios.porId[id]).filter((p): p is Predio => p !== undefined && p.lado === LADO_DO_JOGADOR);
const completos = (s: GameState, tipo: string): PredioCompleto[] =>
  predios(s).filter((p): p is PredioCompleto => p.estado === 'completo' && p.tipo === tipo);
const unidades = (s: GameState): Unidade[] =>
  s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u): u is Unidade => u !== undefined && u.lado === LADO_DO_JOGADOR);

/** Os tiles da rede ligada a porta do armazem: rua feita, rua planejada e a propria porta. */
function redeDaVila(s: GameState, dados: GameData): ReadonlySet<string> {
  const armazem = predios(s).find((p) => p.tipo === 'storehouse' && p.estado === 'completo');
  if (armazem === undefined) return new Set();
  const fila = tilesDaPorta(armazem, dados);
  const rede = new Set(fila.map(chaveDeTile));
  for (let i = 0; i < fila.length; i++) {
    const t = fila[i] as TileDeGrid;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      const n = { gx: t.gx + dx, gy: t.gy + dy };
      const k = chaveDeTile(n);
      if (rede.has(k) || (s.estradas[k] === undefined && s.estradasPlanejadas[k] === undefined)) continue;
      rede.add(k);
      fila.push(n);
    }
  }
  return rede;
}

/** O traco mais curto de uma das portas ate a rede, andando so por onde a rua cabe. `null`: nao ha. Os tiles vao da porta a rede. */
export function ruaAte(s: GameState, portas: readonly TileDeGrid[], rede: ReadonlySet<string>, proibidos: ReadonlySet<string>, dados: GameData, teto = 40): TileDeGrid[] | null {
  const cabe = (t: TileDeGrid): boolean => !proibidos.has(chaveDeTile(t)) && canPlaceRoad(s, [t], dados).ok;
  const veioDe = new Map<string, TileDeGrid | null>();
  let borda = portas.filter(cabe);
  for (const p of borda) veioDe.set(chaveDeTile(p), null);
  for (let passo = 0; passo <= teto && borda.length > 0; passo++) {
    const nova: TileDeGrid[] = [];
    for (const t of borda) {
      if (rede.has(chaveDeTile(t))) {
        const rua: TileDeGrid[] = [];
        for (let a: TileDeGrid | null | undefined = t; a !== null && a !== undefined; a = veioDe.get(chaveDeTile(a))) rua.push(a);
        return rua.reverse();
      }
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
        const n = { gx: t.gx + dx, gy: t.gy + dy };
        const k = chaveDeTile(n);
        if (veioDe.has(k) || !(rede.has(k) || cabe(n))) continue;
        veioDe.set(k, t);
        nova.push(n);
      }
    }
    borda = nova;
  }
  return null;
}

function tilesDaCaixa(c: { x0: number; y0: number; x1: number; y1: number }, folga = 0): TileDeGrid[] {
  const out: TileDeGrid[] = [];
  for (let gy = c.y0 - folga; gy < c.y1 + folga; gy++) for (let gx = c.x0 - folga; gx < c.x1 + folga; gx++) out.push({ gx, gy });
  return out;
}

/** Os tiles de roca de uma fazenda: ao alcance dela, fora da porta e da rua, os que a regra aceita. */
export function rocaDe(s: GameState, tipo: string, gx: number, gy: number, fora: ReadonlySet<string>, dados: GameData): TileDeGrid[] {
  const colheita = dados.producao.receitas[tipo]?.colheita;
  const caixa = caixaDeTipo(tipo, gx, gy, dados);
  if (colheita === undefined || colheita === null || caixa === null || (dados.recursos.tipos[colheita.recurso]?.aradura ?? null) === null) return [];
  const dentro = new Set(tilesDaCaixa(caixa).map(chaveDeTile));
  return tilesDaCaixa(caixa, colheita.alcance)
    .filter((t) => !dentro.has(chaveDeTile(t)) && t.gy !== caixa.y1 && !fora.has(chaveDeTile(t)) && canPlowField(s, colheita.recurso, [t], dados).ok);
}

/** O lugar de uma obra nova: cabe, tem rua ate a rede, tem o que colher, e e o mais perto da vila. */
export function lugarPara(s: GameState, tipo: string, dados: GameData, semGente = false, veioMinimo = 3): { readonly gx: number; readonly gy: number; readonly rua: TileDeGrid[] } | null {
  const armazem = predios(s).find((p) => p.tipo === 'storehouse' && p.estado === 'completo');
  if (armazem === undefined) return null;
  if (trancadoNaFase(s, tipo, 'predios', dados) || !estaDesbloqueado(s, tipo, dados)) return null;
  const rede = redeDaVila(s, dados);
  // quem so abre o proximo do menu nao precisa ter o que colher
  const colheita = semGente ? null : dados.producao.receitas[tipo]?.colheita ?? null;
  const aravel = colheita !== null && (dados.recursos.tipos[colheita.recurso]?.aradura ?? null) !== null;
  const raio = colheita !== null && !aravel ? RAIO_DA_VILA * 2 : RAIO_DA_VILA;
  // do mais perto para o mais longe, e para quando ja tem com que escolher
  const volta: { gx: number; gy: number; nota: number }[] = [];
  for (let gy = armazem.gy - raio; gy <= armazem.gy + raio; gy++) {
    for (let gx = armazem.gx - raio; gx <= armazem.gx + raio; gx++) volta.push({ gx, gy, nota: Math.abs(gx - armazem.gx) + Math.abs(gy - armazem.gy) });
  }
  volta.sort((a, b) => a.nota - b.nota || a.gy - b.gy || a.gx - b.gx);
  const candidatos: { gx: number; gy: number; nota: number }[] = [];
  for (const { gx, gy, nota } of volta) {
    if (candidatos.length >= 16) break;
    if (!canPlace(s, tipo, gx, gy, dados).ok) continue;
    const caixa = caixaDeTipo(tipo, gx, gy, dados);
    if (caixa === null) continue;
    if (aravel && rocaDe(s, tipo, gx, gy, rede, dados).length < TILES_DE_ROCA + 2) continue;
    // poucos tiles que ja dao trabalho bastam: o lenhador planta o resto
    if (colheita !== null && !aravel && colheitaAoAlcanceDaCaixa(s, caixa, colheita, dados).tiles < veioMinimo) continue;
    candidatos.push({ gx, gy, nota });
  }
  let melhor: { gx: number; gy: number; rua: TileDeGrid[]; custo: number } | null = null;
  for (const c of candidatos) {
    const caixa = caixaDeTipo(tipo, c.gx, c.gy, dados);
    if (caixa === null) continue;
    const portas = Array.from({ length: caixa.x1 - caixa.x0 }, (_, i) => ({ gx: caixa.x0 + i, gy: caixa.y1 }));
    const rua = ruaAte(s, portas, rede, new Set(tilesDaCaixa(caixa).map(chaveDeTile)), dados);
    if (rua === null) continue;
    const custo = rua.filter((t) => s.estradas[chaveDeTile(t)] === undefined).length;
    if (melhor === null || custo + c.nota * 0.25 < melhor.custo) melhor = { gx: c.gx, gy: c.gy, rua, custo: custo + c.nota * 0.25 };
  }
  return melhor;
}

/**
 * Rua para o predio que ainda nao tem a porta na rede. A pedra e pouca no comeco: primeiro a escola e as obras do plano; o quartel quando ha oficina
 * de arma pronta; o resto (a bodega, a cocheira) so com pedra sobrando.
 */
function ruasQueFaltam(s: GameState, plano: PlanoDaVila, dados: GameData): Command[] {
  const rede = redeDaVila(s, dados);
  const pedra = guardadas(s, 'stone');
  const urgente = (tipo: string): boolean => tipo === 'schoolhouse' || plano.obras.includes(tipo) || (tipo === 'barracks' && Object.keys(plano.encomendas).some((o) => completos(s, o).length > 0));
  const fila = [...predios(s)].sort((a, b) => Number(urgente(b.tipo)) - Number(urgente(a.tipo)));
  for (const p of fila) {
    if (!urgente(p.tipo) && pedra < PEDRA_DE_SOBRA) return [];
    const portas = tilesDaPorta(p, dados);
    if (portas.some((t) => rede.has(chaveDeTile(t)) && (s.estradas[chaveDeTile(t)] !== undefined || s.estradasPlanejadas[chaveDeTile(t)] !== undefined))) continue;
    const caixa = caixaDoPredio(p, dados);
    const rua = ruaAte(s, portas, rede, new Set(caixa === null ? [] : tilesDaCaixa(caixa).map(chaveDeTile)), dados, 80);
    if (rua !== null && rua.length > 0 && canPlaceRoad(s, rua, dados).ok) return [{ type: 'PlaceRoad', tiles: rua }];
  }
  return [];
}

function proximaObra(s: GameState, plano: PlanoDaVila, dados: GameData, lembra: Lembranca): Command[] {
  const meus = predios(s);
  if (meus.filter((p) => p.estado !== 'completo').length >= (plano.obrasDeUmaVez ?? OBRAS_AO_MESMO_TEMPO)) return [];
  const tem = new Map<string, number>();
  for (const p of meus) tem.set(p.tipo, (tem.get(p.tipo) ?? 0) + 1);
  for (const tipo of plano.obras) {
    const n = tem.get(tipo) ?? 0;
    if (n > 0) { tem.set(tipo, n - 1); continue; }
    // sem chao para ela, ou ainda fora do menu: pergunta de novo daqui a pouco
    if (s.tick < (lembra.semLugarAte[tipo] ?? 0)) continue;
    const lugar = lugarPara(s, tipo, dados, plano.semGente?.includes(tipo) === true, plano.veioMinimo?.[tipo]);
    if (lugar === null) { lembra.semLugarAte[tipo] = s.tick + 300; continue; }
    return [{ type: 'PlaceBlueprint', buildingId: tipo, gx: lugar.gx, gy: lugar.gy }, { type: 'PlaceRoad', tiles: lugar.rua }];
  }
  return [];
}

function rocasQueFaltam(s: GameState, dados: GameData): Command[] {
  const rede = redeDaVila(s, dados);
  for (const p of predios(s)) {
    const colheita = dados.producao.receitas[p.tipo]?.colheita;
    const caixa = caixaDoPredio(p, dados);
    if (colheita === undefined || colheita === null || caixa === null || (dados.recursos.tipos[colheita.recurso]?.aradura ?? null) === null) continue;
    const arados = tilesDaCaixa(caixa, colheita.alcance).filter((t) => s.recursos[chaveDeTile(t)]?.tipo === colheita.recurso || s.camposPlanejados[chaveDeTile(t)] !== undefined).length;
    if (arados >= TILES_DE_ROCA) continue;
    const tiles = rocaDe(s, p.tipo, p.gx, p.gy, rede, dados).slice(0, TILES_DE_ROCA - arados);
    if (tiles.length > 0 && canPlowField(s, colheita.recurso, tiles, dados).ok) return [{ type: 'PlowField', recurso: colheita.recurso, tiles }];
  }
  return [];
}

const guardadas = (s: GameState, mercadoria: string): number => predios(s).reduce((a, p) =>
  a + (p.estado === 'completo' ? (p.estoque.entrada[mercadoria] ?? 0) + (p.estoque.saida[mercadoria] ?? 0) : 0), 0);

function treinos(s: GameState, plano: PlanoDaVila, dados: GameData): Command[] {
  const escola = completos(s, 'schoolhouse')[0];
  if (escola === undefined) return [];
  const fila = filaDaEscola(s, escola.id);
  if (fila.length >= 2) return [];
  const conta = new Map<string, number>();
  for (const u of unidades(s)) conta.set(u.tipo, (conta.get(u.tipo) ?? 0) + 1);
  for (const i of fila) conta.set(i.unidade, (conta.get(i.unidade) ?? 0) + 1);
  const quer = new Map<string, number>([['laborer', plano.laborers]]);
  for (const p of predios(s)) {
    const oficio = dados.predios.find((d) => d.id === p.tipo)?.trabalhador;
    if (oficio !== null && oficio !== undefined && oficio !== 'recruit' && plano.obras.includes(p.tipo) && !(plano.semGente ?? []).includes(p.tipo)) quer.set(oficio, (quer.get(oficio) ?? 0) + 1);
  }
  const pede = (unidade: string): Command[] => [{ type: 'EnqueueTraining', predio: escola.id, unidade }];
  for (const [oficio, n] of quer) if ((conta.get(oficio) ?? 0) < n) return pede(oficio);
  if ((conta.get('serf') ?? 0) < plano.serfs) return pede('serf');
  // recruta so quando ha arma para ele: o ouro e pouco, e recruta parado nao luta
  if (completos(s, 'barracks').length === 0) return [];
  const armas = Math.max(0, ...plano.tropas.map((t) => Math.min(...(requisitosDoTipo(t, dados) ?? ['?']).map((m) => guardadas(s, m)))));
  const recrutas = (conta.get('recruit') ?? 0) + completos(s, 'barracks').reduce((a, p) => a + (p.recrutas ?? 0), 0);
  return recrutas < armas ? pede('recruit') : [];
}

function oficinas(s: GameState, plano: PlanoDaVila, dados: GameData): Command[] {
  const cmds: Command[] = [];
  for (const [tipo, cota] of Object.entries(plano.encomendas)) {
    for (const p of completos(s, tipo)) {
      const agora = p.producao?.escolha?.cota ?? {};
      if (Object.keys(cota).some((m) => (agora[m] ?? 0) < 2 && (cota[m] ?? 0) > 0)) cmds.push({ type: 'SetProductionQuota', predio: p.id, cota: { ...dadosDaReceita(tipo, dados), ...cota } });
    }
  }
  for (const quartel of completos(s, 'barracks')) {
    const tipo = plano.tropas.find((t) => motivoDaRecusaDeSoldado(s, quartel.id, t, dados) === null);
    if (tipo !== undefined) cmds.push({ type: 'TrainSoldier', predio: quartel.id, tipo });
  }
  return cmds;
}

const dadosDaReceita = (tipo: string, dados: GameData): Record<string, number> =>
  Object.fromEntries(Object.keys(dados.producao.receitas[tipo]?.sai ?? {}).map((m) => [m, 0]));

function comida(s: GameState, dados: GameData, lembra: Lembranca): Command[] {
  if (s.tick - lembra.comeuEm < 600) return [];
  const com = unidades(s).filter((u) => classeDaUnidade(u.tipo, dados) === 'militar' && vaiPedirComida(u, dados) && u.fsm === 'ocioso');
  if (com.length === 0 || !dados.economia.grupos.comida.some((m) => guardadas(s, m) > 0)) return [];
  lembra.comeuEm = s.tick;
  return [{ type: 'FeedUnits', unidades: com.map((u) => u.id) }];
}

function casaDaTropa(s: GameState, plano: PlanoDaVila, dados: GameData): TileDeGrid | null {
  if (plano.casa !== undefined) return { gx: plano.casa[0], gy: plano.casa[1] };
  const p = completos(s, 'barracks')[0] ?? completos(s, 'storehouse')[0];
  const porta = p === undefined ? undefined : tilesDaPorta(p, dados)[1];
  return porta === undefined ? null : { gx: porta.gx, gy: porta.gy + 4 };
}

/** Quantos tiles a tropa anda de cada vez antes de esperar os de tras. */
const LANCE = 12;
/** Tropa junta: ninguem mais longe que isto do meio. A fileira de 50 homens ocupa mais chao: com a folga da pequena ela se juntava e avancava sem fim, no mesmo lugar. */
const JUNTOS = 6;
const juntos = (homens: number): number => Math.max(JUNTOS, Math.ceil(homens / 5));
/** Daqui para dentro os lances encurtam: o alvo tem guarda, e a guarda pode estar na nevoa. */
const PERTO_DO_ALVO = 30;
const RAIO_DO_PERIGO = 13;
/** O passo curto da fileira diante do inimigo, e a distancia em que ele ja encostou. */
const AVANCO = 3;
const CONTATO = 4;
const VISTA = 9;
const longe = (a: TileDeGrid, b: TileDeGrid): number => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy));

/** O alvo da saida: o primeiro objetivo de derrubar que falta, na ordem do plano; sem predio, a tropa. */
function alvoDaSaida(s: GameState, dados: GameData, de: TileDeGrid, ordem: PlanoDaVila['alvos'] = []): TileDeGrid | null {
  if (s.fase === undefined) return null;
  const perto = <T extends TileDeGrid>(l: readonly T[]): T | null => l.reduce<T | null>((m, x) => (m === null || longe(x, de) < longe(m, de) ? x : m), null);
  for (const o of faseDaCampanha(s.fase.id, dados).objetivos.vitoria) {
    if (o.tipo !== 'destruir') continue;
    const deles = s.predios.ordem.map((id) => s.predios.porId[id]).filter((p): p is Predio => p !== undefined && p.lado === o.lado && (o.predios === undefined || o.predios.includes(p.tipo)));
    const daOrdem = ordem.map(([gx, gy]) => deles.find((p) => p.gx === gx && p.gy === gy)).find((p) => p !== undefined);
    const alvo = o.alvo === 'tropas' ? perto(militares(s, dados)) : daOrdem ?? perto(deles);
    if (alvo !== null) return alvo;
  }
  return null;
}

/**
 * A saida da tropa em lances: anda junta, espera os de tras, e perto do inimigo avanca em fileira, a passos curtos, para receber quem vier ja formada.
 * So com o inimigo encostando e que manda atacar. Sem inimigo por perto, o proximo lance ou o predio.
 */
export function ordensDaSaida(s: GameState, dados: GameData, lembra: Lembranca, plano: Pick<PlanoDaVila, 'rota' | 'golpe' | 'firme' | 'alvos' | 'passada'> = {}): Command[] {
  if (s.tick % CADA_TICKS !== 0) return [];
  const todos = militares(s, dados, LADO_DO_JOGADOR);
  const levados = todos.filter((u) => lembra.quem?.includes(u.id) !== false);
  const tropa = levados.length > 0 ? levados : todos; // caiu a primeira leva: vai quem houver
  if (tropa.length === 0) return [];
  const meio = { gx: Math.round(tropa.reduce((a, u) => a + u.gx, 0) / tropa.length), gy: Math.round(tropa.reduce((a, u) => a + u.gy, 0) / tropa.length) };
  const ociosos = tropa.filter((u) => u.fsm === 'ocioso');
  const ids = tropa.map((u) => u.id);
  const inimigos = militares(s, dados).filter((e) => unidadeNaVista(s, e.id, dados) && !ehAlvoDeCaptura(s, e, dados));
  const maisPerto = <T extends TileDeGrid>(l: readonly T[], de: TileDeGrid): T | null => l.reduce<T | null>((m, x) => (m === null || longe(x, de) < longe(m, de) ? x : m), null);
  const novo = (chave: string, cmds: Command[]): Command[] => { lembra.alvo = chave; lembra.alvoEm = s.tick; return cmds; };
  const piso = (t: TileDeGrid): TileDeGrid | undefined => tilesParaNascer(s, t.gx, t.gy, 1, new Set(), dados)[0];
  const colunas = Math.max(3, Math.ceil(Math.sqrt(tropa.length) * 1.8));

  // a rota: ponto a ponto, juntando em cada um
  const ponto = plano.rota?.[lembra.naRota];
  if (ponto !== undefined) {
    const destino = { gx: ponto[0], gy: ponto[1] };
    if (longe(meio, destino) <= 4 && ociosos.length >= tropa.length * 0.85) { lembra.naRota += 1; return ordensDaSaida(s, dados, lembra, plano); }
    if (ociosos.length < tropa.length * 0.85 && lembra.alvo === `rota${lembra.naRota}`) return [];
    const t = piso(destino);
    return t === undefined ? [] : novo(`rota${lembra.naRota}`, [{ type: 'MoveUnits', unidades: ids, destino: t, direcao: direcaoEntre(meio, destino) ?? 0, colunas }]);
  }
  if (plano.golpe === true) {
    const o = alvoDaSaida(s, dados, meio, plano.alvos);
    const p = o === null ? undefined : s.predios.ordem.map((id) => s.predios.porId[id]).find((x) => x !== undefined && x.gx === o.gx && x.gy === o.gy);
    const livres = tropa.filter((u) => u.fsm !== FSM_ATACANDO && u.fsm !== 'indo_atacar').map((u) => u.id);
    if (p !== undefined && predioNaVista(s, p.id, dados)) return livres.length === 0 ? [] : novo(p.id, [{ type: 'AttackBuilding', unidades: livres, predio: p.id }]);
  }

  // quem cerca um predio nao se defende sozinho: basta o inimigo aparecer na vista para largar o cerco
  const cercando = tropa.filter((u) => u.fsm === FSM_ATACANDO);
  const encostando = inimigos.filter((e) => tropa.some((u) => longe(u, e) <= CONTATO) || (plano.firme !== true && cercando.some((u) => longe(u, e) <= VISTA)));
  if (encostando.length > 0) {
    // quem esta parado ou no cerco entra no inimigo mais perto dele; os que ja lutam ficam onde estao
    const cmds = new Map<string, string[]>();
    for (const u of plano.firme === true ? ociosos : [...ociosos, ...cercando]) {
      const e = maisPerto(encostando, u);
      if (e !== null) cmds.set(e.id, [...(cmds.get(e.id) ?? []), u.id]);
    }
    return cmds.size === 0 ? [] : novo('contato', [...cmds].map(([alvo, unidades]) => ({ type: 'AttackUnit' as const, unidades, alvo })));
  }
  if (ociosos.length < tropa.length * 0.85 && s.tick - lembra.alvoEm < 600) return [];
  const naFrente = maisPerto(inimigos.filter((e) => tropa.some((u) => longe(u, e) <= RAIO_DO_PERIGO + 3)), meio);
  if (naFrente !== null && plano.passada !== undefined && inimigos.filter((e) => longe(e, naFrente) <= VISTA).length * 2 < tropa.length) {
    return novo('entrar', [{ type: 'AttackUnit', unidades: ids, alvo: naFrente.id }]);
  }
  const objetivo = alvoDaSaida(s, dados, meio, plano.alvos);
  const alvo = naFrente ?? objetivo;
  if (alvo === null) return [];
  const espalhada = tropa.filter((u) => longe(u, meio) > juntos(tropa.length)).length > tropa.length * 0.1;
  const direcao = direcaoEntre(meio, alvo) ?? 0;
  if (espalhada && lembra.alvo !== 'juntar') {
    const t = piso(meio);
    return t === undefined ? [] : novo('juntar', [{ type: 'MoveUnits', unidades: ids, destino: t, direcao, colunas }]);
  }
  const predio = naFrente !== null ? undefined : s.predios.ordem.map((id) => s.predios.porId[id]).find((p) => p !== undefined && p.gx === alvo.gx && p.gy === alvo.gy);
  if (predio !== undefined && predioNaVista(s, predio.id, dados)) return novo(predio.id, [{ type: 'AttackBuilding', unidades: ids, predio: predio.id }]);
  const de = piso(meio);
  const portas = predio === undefined ? [{ gx: alvo.gx, gy: alvo.gy }] : tilesDaPorta(predio, dados);
  const caminho = de === undefined ? null : buscarCaminho(s, de, portas, 'livre', dados);
  if (caminho === null) return [];
  const passo = caminho.tiles[Math.min(naFrente !== null ? AVANCO : longe(meio, alvo) > PERTO_DO_ALVO ? Math.min(plano.passada ?? LANCE, Math.max(LANCE, caminho.tiles.length - PERTO_DO_ALVO)) : LANCE / 3, caminho.tiles.length) - 1];
  return passo === undefined ? [] : novo('lance', [{ type: 'MoveUnits', unidades: ids, destino: { gx: passo.gx, gy: passo.gy }, direcao, colunas }]);
}

/**
 * Segurar a vila sem sair atras de ninguem: a tropa fica em fileira diante da casa, entra em quem chega perto de um predio nosso, e volta. Quem
 * persegue ate o posto do inimigo perde a tropa la.
 */
export function ordensDaGuarda(s: GameState, dados: GameData, casa: TileDeGrid | null, lembra: Lembranca): Command[] {
  if (s.tick % CADA_TICKS !== 0) return [];
  const tropa = militares(s, dados, LADO_DO_JOGADOR);
  const ociosos = tropa.filter((u) => u.fsm === 'ocioso');
  if (ociosos.length === 0 || casa === null) return [];
  const meus = predios(s);
  const perto = militares(s, dados).filter((e) => unidadeNaVista(s, e.id, dados)
    && (meus.some((p) => longe(p, e) <= RAIO_DO_PERIGO) || tropa.some((u) => longe(u, e) <= CONTATO)));
  if (perto.length > 0) {
    const cmds = new Map<string, string[]>();
    for (const u of ociosos) {
      const e = perto.reduce((m, x) => (longe(x, u) < longe(m, u) ? x : m));
      cmds.set(e.id, [...(cmds.get(e.id) ?? []), u.id]);
    }
    return [...cmds].map(([alvo, unidades]) => ({ type: 'AttackUnit' as const, unidades, alvo }));
  }
  const fora = ociosos.filter((u) => longe(u, casa) > JUNTOS + 2);
  if (fora.length === 0 || s.tick - lembra.alvoEm < 100) return [];
  lembra.alvoEm = s.tick;
  const t = tilesParaNascer(s, casa.gx, casa.gy, 1, new Set(), dados)[0];
  return t === undefined ? [] : [{ type: 'MoveUnits', unidades: tropa.filter((u) => u.fsm === 'ocioso').map((u) => u.id), destino: t }];
}

/** As ordens deste passo. Muda so a `Lembranca` que recebe. */
export function ordensDaVila(s: GameState, dados: GameData, plano: PlanoDaVila, lembra: Lembranca): Command[] {
  const cmds: Command[] = [];
  if (s.tick % CADA_OLHADA === 0) {
    const rua = ruasQueFaltam(s, plano, dados);
    cmds.push(...(rua.length > 0 ? rua : proximaObra(s, plano, dados, lembra)));
    if (cmds.length === 0) cmds.push(...rocasQueFaltam(s, dados));
    cmds.push(...treinos(s, plano, dados), ...oficinas(s, plano, dados), ...comida(s, dados, lembra));
  }
  const tropa = militares(s, dados, LADO_DO_JOGADOR);
  const emLuta = militares(s, dados).some((e) => tropa.some((u) => longe(u, e) <= RAIO_DO_PERIGO));
  if (!lembra.saiu && ((plano.atacarCom !== null && tropa.length >= plano.atacarCom && s.tick >= (plano.atacarDe ?? 0) && !emLuta) || (plano.atacarAte !== null && s.tick >= plano.atacarAte))) {
    lembra.saiu = true;
    lembra.quem = plano.soQuemSaiu === true ? tropa.map((u) => u.id) : null;
  }
  const turma = plano.segundaTurma;
  if (turma !== undefined && lembra.quem !== null && lembra.segunda === null) {
    const emCasa = tropa.filter((u) => lembra.quem?.includes(u.id) === false).map((u) => u.id);
    if (emCasa.length >= turma.com) lembra.segunda = { ...lembrancaNova(), saiu: true, quem: emCasa };
  }
  if (turma !== undefined && lembra.segunda !== null) cmds.push(...ordensDaSaida(s, dados, lembra.segunda, { ...plano, alvos: turma.alvos }));
  cmds.push(...(lembra.saiu ? ordensDaSaida(s, dados, lembra, plano) : ordensDaGuarda(s, dados, casaDaTropa(s, plano, dados), lembra)));
  return cmds;
}
