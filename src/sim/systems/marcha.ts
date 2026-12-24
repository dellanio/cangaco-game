import { custoDoPassoDaUnidade } from '../carga';
/**
 * F26a — a ordem de MOVER a tropa (`MoveUnits`). Ordem direta (CLAUDE.md §1): nao
 * passa pelo JobBoard.
 *
 * O grupo nao e formacao (C-COMBATE-01, formação): cada unidade so recebe um tile andavel PROPRIO em volta
 * do destino, para nao parar empilhada. Os tiles saem em aneis de Chebyshev a partir do
 * destino, em varredura de linha (`gy`, depois `gx`), e a i-esima unidade da lista (sem
 * repetidos) fica com o i-esimo. Deterministico e sem RNG.
 */
import type { Command } from '../commands';
import type { GameState, MotivoDeRecusaDeMarcha, Unidade } from '../state';
import type { GameData } from '../data/types';
import type { TileDeGrid } from '../estradas';
import { componenteAPe } from '../alcance';
import { classeDaUnidade } from '../condicao';
import { buscarCaminho, passoAndavel, passoNovoAndavel, tileAndavel } from '../pathfinding';
import { andar, chegou, comUnidade, militarOcupa, militarParadoEm, noTile, ocioso, semContorno, vagaEmparedadaPor } from '../units/movimento';
import { emCargaIncontrolavel } from '../carga';
import { primeiroNoTile } from '../indice-por-tile';
import type { ResultadoDeSistema } from './jobs';
import { viradaPeloPasso } from './combate';
import { mandarMarchar } from './grupos';
import { DIRECAO_PADRAO, direcaoAproximada, direcaoDe, direcaoEntre, passoDaDirecao } from '../combate';

export type MoveUnits = Extract<Command, { readonly type: 'MoveUnits' }>;

export const FSM_MARCHANDO = 'marchando';

export function motivoDaRecusaDeMarcha(
  state: GameState, comando: MoveUnits, dados: GameData,
): { readonly motivo: MotivoDeRecusaDeMarcha; readonly unidade: string | null } | null {
  if (comando.unidades.length === 0) return { motivo: 'sem-unidades', unidade: null };
  let lado: number | null = null;
  for (const id of comando.unidades) {
    const u = state.unidades.porId[id];
    if (u === undefined) return { motivo: 'unidade-inexistente', unidade: id };
    if (classeDaUnidade(u.tipo, dados) !== 'militar') return { motivo: 'unidade-nao-militar', unidade: id };
    if (lado !== null && u.lado !== lado) return { motivo: 'lados-diferentes', unidade: id };
    lado = u.lado;
  }
  if (!tileAndavel(state, comando.destino, 'livre', dados)) return { motivo: 'destino-inandavel', unidade: null };
  const { direcao, colunas } = comando;
  if (direcao !== undefined && !(Number.isInteger(direcao) && direcao >= 0 && direcao < DIRECOES)) {
    return { motivo: 'direcao-invalida', unidade: null };
  }
  if (colunas !== undefined && !Number.isInteger(colunas)) return { motivo: 'colunas-invalidas', unidade: null };
  return null;
}

/** As oito direcoes de `Unidade.direcao`, e o quarto de volta (a direita de quem olha). */
const DIRECOES = 8;
const A_DIREITA = 2;

/** C-COMBATE-01a — `colunas` preso a `[formacao.colunasMin, n]` (`colunasMax` e
 *  `"tamanhoDoGrupo"`). Ausente, a raiz de n para cima: um bloco quase quadrado
 *  (PARA REVISAO: o KaM guarda o valor no grupo, e a sim nao tem grupo). */
export function colunasDaFormacao(colunas: number | undefined, n: number, dados: GameData): number {
  const pedido = colunas ?? Math.ceil(Math.sqrt(n));
  return Math.max(dados.combate.formacao.colunasMin, Math.min(n, pedido));
}

/** As colunas de uma fileira de `w` homens, do meio para fora: 0, +1, -1, +2, -2... O
 *  primeiro da fileira fica no meio (o lider, na da frente); com `w` par, sobra um a direita. */
function colunasDoMeioParaFora(w: number): number[] {
  const direita = Math.ceil((w - 1) / 2);
  const esquerda = Math.floor((w - 1) / 2);
  const colunas = [0];
  for (let d = 1; colunas.length < w; d += 1) {
    if (d <= direita) colunas.push(d);
    if (d <= esquerda) colunas.push(-d);
  }
  return colunas;
}

/** O lugar do homem `i` de `n` no desenho da formacao, sem perguntar ao mapa se cabe. */
export function lugarNoDesenho(i: number, n: number, destino: TileDeGrid, direcao: number, colunas: number): TileDeGrid {
  const [fx, fy] = passoDaDirecao(direcao);
  const [rx, ry] = passoDaDirecao(direcao + A_DIREITA);
  const fileira = Math.floor(i / colunas);
  const naFileira = Math.min(colunas, n - fileira * colunas);
  const coluna = colunasDoMeioParaFora(naFileira)[i % colunas] ?? 0;
  return { gx: destino.gx + coluna * rx - fileira * fx, gy: destino.gy + coluna * ry - fileira * fy };
}

/**
 * C-COMBATE-01a — o tile de cada homem na formacao: fileiras de `colunas`, de frente para
 * `direcao`, a primeira centrada em `destino` (o lider no meio dela) e as outras atras. O tile do desenho
 * que nao serve (fora do mapa, sem andar, ja tomado) cai no primeiro livre dos aneis em
 * volta dele; so repete quando o mapa acaba. Tile a que nao se chega a pe de `de` tambem nao serve
 * (K-COMBATE-GRUPO-PERMANENTE): uma clareira de um tile no meio da mata prendia o homem para sempre longe dos outros.
 */
export function tilesDaFormacao(
  state: GameState, destino: TileDeGrid, n: number, direcao: number, colunas: number, dados: GameData,
  /** K-COMBATE-GRUPO-PERMANENTE: os tiles que outro bando da mesma ordem ja tomou; os daqui entram nele. */
  tomados: Set<string> = new Set(),
  /** De onde a tropa vem: os lugares ficam no chao que se alcanca dali. */
  de: TileDeGrid = destino,
): TileDeGrid[] {
  const { largura, altura } = dados.terreno.mapaPadrao;
  const maiorAnel = Math.max(largura, altura);
  const chao = componenteAPe(state, de, dados);
  const livre = (t: TileDeGrid): boolean => !tomados.has(`${t.gx},${t.gy}`) && tileAndavel(state, t, 'livre', dados)
    && (chao === -1 || componenteAPe(state, t, dados) === chao);
  const tiles: TileDeGrid[] = [];
  for (let i = 0; i < n; i += 1) {
    const desenho = lugarNoDesenho(i, n, destino, direcao, colunas);
    let achado: TileDeGrid | null = null;
    for (let r = 0; r <= maiorAnel && achado === null; r += 1) {
      for (let gy = desenho.gy - r; gy <= desenho.gy + r && achado === null; gy += 1) {
        for (let gx = desenho.gx - r; gx <= desenho.gx + r && achado === null; gx += 1) {
          const naBorda = Math.max(Math.abs(gx - desenho.gx), Math.abs(gy - desenho.gy)) === r;
          if (naBorda && livre({ gx, gy })) achado = { gx, gy };
        }
      }
    }
    const tile = achado ?? tiles[tiles.length - 1] ?? destino;
    tomados.add(`${tile.gx},${tile.gy}`);
    tiles.push(tile);
  }
  return tiles;
}

/** Os `n` primeiros tiles andaveis em volta de `destino`, anel a anel. O anel para no
 *  lado do mapa: quando nao ha `n`, devolve os que ha, e as ultimas unidades repetem. */
export function tilesDoGrupo(state: GameState, destino: TileDeGrid, n: number, dados: GameData): TileDeGrid[] {
  const { largura, altura } = dados.terreno.mapaPadrao;
  const tiles: TileDeGrid[] = [];
  const maiorAnel = Math.max(largura, altura);
  for (let r = 0; r <= maiorAnel && tiles.length < n; r += 1) {
    for (let gy = destino.gy - r; gy <= destino.gy + r && tiles.length < n; gy += 1) {
      for (let gx = destino.gx - r; gx <= destino.gx + r && tiles.length < n; gx += 1) {
        const naBorda = Math.max(Math.abs(gx - destino.gx), Math.abs(gy - destino.gy)) === r;
        if (naBorda && tileAndavel(state, { gx, gy }, 'livre', dados)) tiles.push({ gx, gy });
      }
    }
  }
  return tiles;
}

/** `u` com a ordem de marchar ate `alvo` e virar para `direcao`. O caminho e planejado no primeiro tick do
 *  sistema, de onde a unidade estiver. C-MOVIMENTO-02: no meio de um passo, ela o termina antes (sem o salto
 *  para tras). */
export function marchandoPara(u: Unidade, alvo: TileDeGrid, direcao: number): Unidade {
  const indo = u.fsmData.caminho?.[0];
  const progresso = u.fsmData.progresso ?? 0;
  return {
    ...u, fsm: FSM_MARCHANDO,
    fsmData: indo !== undefined && progresso > 0
      ? { caminho: [indo], progresso, alvoTile: alvo, direcaoFinal: direcao, replanejar: true }
      : { caminho: [], progresso: 0, alvoTile: alvo, direcaoFinal: direcao },
  };
}

export function aplicarMoveUnits(state: GameState, comando: MoveUnits, dados: GameData): ResultadoDeSistema {
  const recusa = motivoDaRecusaDeMarcha(state, comando, dados);
  if (recusa !== null) {
    return {
      state,
      events: [{ type: 'command-rejected', command: 'MoveUnits', unidade: recusa.unidade, motivo: recusa.motivo }],
    };
  }
  // C-COMBATE-01b: quem esta em carga nao aceita ordem (nem entra na conta das vagas)
  const ids = [...new Set(comando.unidades)].filter((id) => !emCargaIncontrolavel(state.unidades.porId[id], dados));
  const lider = state.unidades.porId[ids[0] ?? ''];
  const direcao = comando.direcao
    ?? (lider === undefined ? DIRECAO_PADRAO : direcaoAproximada(lider, comando.destino) ?? direcaoDe(lider));
  // K-COMBATE-GRUPO-PERMANENTE: a ordem e dos bandos (um por classe), cada um no lugar dele
  return { state: mandarMarchar(state, ids, comando.destino, direcao, comando.colunas, dados), events: [] };
}

/**
 * O tick da marcha, para a troca mutua (BUG-T) dar exatamente +1 de progresso a cada um por tick:
 * - `feitos`: quem a troca ja moveu neste tick, alem de `u`. A `sistemaDaMarcha` nao o processa
 *   de novo;
 * - `processados`: quem ja teve o passo deste tick (o +1 dele ja entrou);
 * - `prontos`: quem, neste tick, completou o passo da troca e ficou segurado em `custo - 1`
 *   esperando o parceiro. So esse pode ser movido pela chegada de quem vem depois na ordem.
 */
interface TickDaMarcha { readonly feitos: Set<string>; readonly processados: Set<string>; readonly prontos: Set<string> }

/** O fim do passo de quem troca de tile junto com outro (a troca mutua) ou com outros (a roda fechada). */
function chegaJunto(x: Unidade): Unidade {
  const destino = x.fsmData.caminho?.[0] as TileDeGrid;
  const { bloqueado: _b, ...semEspera } = x.fsmData;
  void _b;
  const movida = viradaPeloPasso(noTile(x), {
    ...x, gx: destino.gx, gy: destino.gy, fsmData: { ...semEspera, caminho: (x.fsmData.caminho ?? []).slice(1), progresso: 0 },
  });
  // quem vai lutar, atacar ou rezar decide sozinho no proximo tick, do tile novo
  if (!chegou(movida) || movida.fsm !== FSM_MARCHANDO) return movida;
  // C-MOVIMENTO-02 — a ordem que pegou a troca no meio: planeja no proximo tick, como o passo
  // normal da marcha (achado do avaliador, emenda 2)
  if (movida.fsmData.replanejar === true) {
    const { replanejar: _r, ...resto } = movida.fsmData;
    void _r;
    return { ...movida, fsmData: resto };
  }
  const fim = movida.fsmData.direcaoFinal;
  return fim === undefined ? ocioso(movida) : { ...ocioso(movida), direcao: fim };
}

/** O tile em que `u` devia ter entrado neste tick e nao entrou: ele ja estava no fim do passo (`custo - 1`) quando o tick comecou, e segue
 *  la. `null` para quem ainda anda, espera a largada ou nao e militar. */
function seguradoNoFimDoPasso(antes: GameState, state: GameState, u: Unidade, dados: GameData): TileDeGrid | null {
  const proximo = u.fsmData.caminho?.[0];
  const progresso = u.fsmData.progresso ?? 0;
  if (proximo === undefined || progresso === 0) return null;
  const era = antes.unidades.porId[u.id];
  const ia = era?.fsmData.caminho?.[0];
  if (era === undefined || ia === undefined || era.gx !== u.gx || era.gy !== u.gy || ia.gx !== proximo.gx || ia.gy !== proximo.gy) return null;
  if (era.fsmData.progresso !== progresso || classeDaUnidade(u.tipo, dados) !== 'militar') return null;
  return progresso === custoDoPassoDaUnidade(state, u, proximo, dados) - 1 ? proximo : null;
}

/** A roda que comeca e termina em `inicio`: cada um segurado no fim do passo para o tile do seguinte, todos do mesmo lado. Vazia se a cadeia
 *  acaba em tile livre, em quem anda, em quem esta parado ou em inimigo, ou se ela so passa por uma roda de que `inicio` nao faz parte. */
function rodaDe(antes: GameState, state: GameState, inicio: Unidade, dados: GameData): readonly Unidade[] {
  const roda: Unidade[] = [];
  let atual = inicio;
  for (;;) {
    const proximo = seguradoNoFimDoPasso(antes, state, atual, dados);
    if (proximo === null) return [];
    roda.push(atual);
    const quem = atual.id;
    const ocupante = primeiroNoTile(state, proximo.gx, proximo.gy, (o) => o.id !== quem && classeDaUnidade(o.tipo, dados) === 'militar');
    if (ocupante === null || ocupante.lado !== inicio.lado) return [];
    if (ocupante.id === inicio.id) return roda;
    if (roda.some((o) => o.id === ocupante.id)) return [];
    atual = ocupante;
  }
}

/**
 * K-MOVIMENTO-RODA-FECHADA — tres ou mais militares, cada um no fim do passo para o tile do outro, entram juntos. A `andar` segura quem chega a
 * um tile ocupado e, se o ocupante esta saindo, espera sem contar: numa roda todos estao saindo, e a espera nunca acabava. A roda se forma
 * quando alguem larga o passo no meio (o alvo morreu) e volta ao tile que outro ja vinha ocupar. Roda depois de todos os que movem militar, com
 * `antes` = o estado do comeco do tick: so gira quem devia ter entrado neste tick, entao ninguem ganha tempo. E a generalizacao da troca mutua
 * (BUG-T) e o par militar da largada em ciclo dos civis (`sistemaDaLargadaEmCiclo`).
 */
export function sistemaDaRodaFechada(antes: GameState, state: GameState, dados: GameData): GameState {
  let atual = state;
  for (const id of state.unidades.ordem) {
    const u = atual.unidades.porId[id];
    if (u === undefined || (u.fsmData.progresso ?? 0) === 0) continue;
    for (const v of rodaDe(antes, atual, u, dados)) atual = comUnidade(atual, chegaJunto(v));
  }
  return atual;
}

function passoMarchando(state: GameState, u: Unidade, dados: GameData, tick: TickDaMarcha): ResultadoDeSistema {
  tick.processados.add(u.id);
  const { feitos } = tick;
  const alvo = u.fsmData.alvoTile;
  const final = u.fsmData.direcaoFinal;
  // C-COMBATE-01a — quem chega vira para a frente da formacao
  const parar = (v: Unidade): Unidade => (final === undefined ? ocioso(v) : { ...ocioso(v), direcao: final });
  if (alvo === undefined || (u.gx === alvo.gx && u.gy === alvo.gy)) {
    return { state: comUnidade(state, parar(u)), events: [] };
  }
  let atual = u;
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  if (proximo === undefined || !passoAndavel(state, noTile(u), proximo, 'livre', dados)) {
    const rota = buscarCaminho(state, noTile(u), [alvo], 'livre', dados);
    if (rota === null || rota.tiles.length === 0) return { state: comUnidade(state, ocioso(u)), events: [] };
    atual = { ...u, fsmData: { alvoTile: alvo, caminho: rota.tiles, progresso: 0, ...(final === undefined ? {} : { direcaoFinal: final }) } };
  }
  // C-MOVIMENTO-02 — a vaga emparedada: troca de vaga com o parado do tile seguinte. Ele vai
  // para a vaga de `u` (vizinha dele) e `u` fica com a dele; o conjunto de vagas nao muda.
  const parado = atual.fsm === FSM_MARCHANDO ? vagaEmparedadaPor(state, atual, dados) : null;
  if (parado !== null) {
    const { bloqueado: _b, ...semEspera } = atual.fsmData;
    void _b;
    const vai: Unidade = {
      ...parado, fsm: FSM_MARCHANDO,
      fsmData: { caminho: [], progresso: 0, alvoTile: alvo, ...(final === undefined ? {} : { direcaoFinal: final }) },
    };
    const fica: Unidade = {
      ...atual,
      fsmData: { ...semEspera, caminho: [], progresso: 0, alvoTile: noTile(parado), direcaoFinal: parado.direcao ?? final ?? DIRECAO_PADRAO },
    };
    return { state: comUnidade(comUnidade(state, vai), fica), events: [] };
  }
  // BUG-T, caso 3 — a extensao da vaga emparedada: o destino esta OCUPADO por quem quer a vaga
  // de `u`, e o parado do meio fecha o caminho dos dois. Eles trocam de VAGA: cada um ja esta na
  // do outro e para. O conjunto de vagas nao muda, como na 02 e na 02b
  const cruzado = atual.fsm === FSM_MARCHANDO ? vagaCruzadaCom(state, atual, dados) : null;
  if (cruzado !== null && cruzado.fsmData.alvoTile !== undefined) {
    const { bloqueado: _b, ...semEspera } = atual.fsmData;
    void _b;
    const { bloqueado: _o, ...outroSemEspera } = cruzado.fsmData;
    void _o;
    const dele = cruzado.fsmData.alvoTile;
    const direcaoDele = cruzado.fsmData.direcaoFinal;
    const eu: Unidade = {
      ...atual,
      fsmData: { ...semEspera, caminho: [], progresso: 0, alvoTile: dele, ...(direcaoDele === undefined ? {} : { direcaoFinal: direcaoDele }) },
    };
    const ele: Unidade = {
      ...cruzado,
      fsmData: { ...outroSemEspera, caminho: [], progresso: 0, alvoTile: alvo, ...(final === undefined ? {} : { direcaoFinal: final }) },
    };
    return { state: comUnidade(comUnidade(state, eu), ele), events: [] };
  }
  // C-MOVIMENTO-02b — a vaga tomada por quem marcha e esta preso: ele fica nela, e `u` herda
  // a dele. O conjunto de vagas nao muda
  const preso = atual.fsm === FSM_MARCHANDO ? vagaTomadaPor(state, atual, dados) : null;
  if (preso !== null && preso.fsmData.alvoTile !== undefined) {
    const { bloqueado: _b, ...semEspera } = atual.fsmData;
    void _b;
    const { bloqueado: _p, ...presoSemEspera } = preso.fsmData;
    void _p;
    const fica: Unidade = {
      ...preso,
      fsmData: { ...presoSemEspera, caminho: [], progresso: 0, alvoTile: alvo, ...(final === undefined ? {} : { direcaoFinal: final }) },
    };
    const vai: Unidade = {
      ...atual,
      fsmData: { ...semEspera, caminho: [], progresso: 0, alvoTile: preso.fsmData.alvoTile, direcaoFinal: preso.fsmData.direcaoFinal ?? final ?? DIRECAO_PADRAO },
    };
    return { state: comUnidade(comUnidade(state, fica), vai), events: [] };
  }
  // BUG-TROPA-PRESA-NA-VARREDURA, emenda 14e — o ultimo recurso: `u` e o parado do tile seguinte trocam
  // de VAGA (o parado sai marchando para o destino de `u`, e `u` fica com a vaga dele)
  if (atual.fsm === FSM_MARCHANDO && desisteDoDestino(state, atual, dados)) {
    return { state: comUnidade(state, parar(noComecoDoPasso(atual))), events: [] };
  }
  const empurrado = atual.fsm === FSM_MARCHANDO ? paradoParaTrocar(state, atual, dados) : null;
  if (empurrado !== null) {
    const vai: Unidade = {
      ...empurrado, fsm: FSM_MARCHANDO,
      fsmData: { caminho: [], progresso: 0, alvoTile: alvo, ...(final === undefined ? {} : { direcaoFinal: final }) },
    };
    const fica: Unidade = {
      ...noComecoDoPasso(atual),
      fsmData: { ...noComecoDoPasso(atual).fsmData, caminho: [], alvoTile: noTile(empurrado), direcaoFinal: empurrado.direcao ?? final ?? DIRECAO_PADRAO },
    };
    return { state: comUnidade(comUnidade(state, vai), fica), events: [] };
  }
  // BUG-TROPA-PRESA-NA-VARREDURA — o DODGE do KaM: o vizinho ao lado do alvo quer o tile de `u`. O
  // caminho de `u` passa a comecar pelo tile dele, e a troca mutua logo abaixo troca os dois
  if (atual.fsm === FSM_MARCHANDO && trocaMutuaCom(state, atual, dados) === null) {
    const desviado = dodgeDe(state, atual, dados);
    if (desviado !== null) atual = desviado;
  }
  // BUG-T — a troca mutua, na hora (decisao do operador). Atomica nas duas pontas: os dois
  // LARGAM juntos (os dois tiles ficam tomados para terceiros desde o primeiro tick, porque quem
  // anda ocupa o tile para onde vai) e, quando os DOIS terminam o passo, trocam de tile juntos
  // (ninguem entra no tile que um deixou antes de o outro chegar). A ordem da lista nao importa
  const parceiro = atual.fsm === FSM_MARCHANDO ? trocaMutuaCom(state, atual, dados) : null;
  if (parceiro !== null && !tick.processados.has(parceiro.id)
    && (atual.fsmData.progresso ?? 0) === 0 && (parceiro.fsmData.progresso ?? 0) === 0
    && !terminaOPasso(state, atual, dados)) {
    const larga = (x: Unidade): Unidade => {
      const { bloqueado: _b, ...semEspera } = x.fsmData;
      void _b;
      return viradaPeloPasso(noTile(x), { ...x, fsmData: { ...semEspera, progresso: 1 } });
    };
    feitos.add(parceiro.id);
    return { state: comUnidade(comUnidade(state, larga(atual)), larga(parceiro)), events: [] };
  }
  // o parceiro ja processado neste tick so conta como pronto se completou o passo NESTE tick
  // (`prontos`); o nao processado ainda vai receber o +1 dele, e `terminaOPasso` o inclui. Sem
  // isto, o parceiro que andou +1 antes era movido de novo, e o passo fechava um tick mais cedo
  const parceiroPronto = parceiro !== null && (tick.processados.has(parceiro.id)
    ? tick.prontos.has(parceiro.id)
    : terminaOPasso(state, parceiro, dados));
  if (parceiro !== null && terminaOPasso(state, atual, dados) && parceiroPronto) {
    feitos.add(parceiro.id);
    return { state: comUnidade(comUnidade(state, chegaJunto(atual)), chegaJunto(parceiro)), events: [] };
  }
  // F28a: a unidade vira para onde anda (frente/flanco/costas e o arco do arqueiro)
  const andou = viradaPeloPasso(noTile(atual), andar(state, atual, dados, parceiro?.id ?? null));
  if (parceiro !== null && terminaOPasso(state, atual, dados) && andou.gx === atual.gx && andou.gy === atual.gy) {
    tick.prontos.add(atual.id);
  }
  if (chegou(andou) && andou.fsmData.replanejar === true) {
    // C-MOVIMENTO-02 — terminou o passo que a ordem pegou no meio: planeja no proximo tick
    const { replanejar: _r, ...resto } = andou.fsmData;
    void _r;
    return { state: comUnidade(state, { ...andou, fsmData: resto }), events: [] };
  }
  return { state: comUnidade(state, chegou(andou) ? parar(andou) : andou), events: [] };
}

/**
 * C-MOVIMENTO-02b — o militar que MARCHA e esta preso na vaga de `u`, ou null. Vale quando `u`
 * chegou ao fim da espera (`ticksDesvioMilitar`) com a propria vaga como tile seguinte, e ali
 * esta outro do mesmo lado, marchando para OUTRA vaga, sem ter saido (`progresso` 0), com um
 * PARADO no tile seguinte dele, ou no fim de uma cadeia de aliados bloqueados. Ele espera a tropa que ja chegou, e o contorno passa por `u`:
 * a espera nao resolve, e `vagaEmparedadaPor` so troca com quem esta parado. Quem ocupa so de
 * passagem (a cadeia dele nao termina em parado) sai sozinho, e a troca tiraria o lider da
 * vaga do meio.
 */
export function vagaTomadaPor(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  const proximo = u.fsmData.caminho?.[0];
  const alvo = u.fsmData.alvoTile;
  if (proximo === undefined || alvo === undefined || proximo.gx !== alvo.gx || proximo.gy !== alvo.gy) return null;
  if ((u.fsmData.progresso ?? 0) !== 0 || (u.fsmData.bloqueado ?? 0) + 1 < dados.movimento.ticksDesvioMilitar) return null;
  return primeiroNoTile(state, alvo.gx, alvo.gy, (o) => {
    if (o.id === u.id || o.fsm !== FSM_MARCHANDO || o.lado !== u.lado || (o.fsmData.progresso ?? 0) !== 0) return false;
    const dele = o.fsmData.alvoTile;
    const seguinte = o.fsmData.caminho?.[0];
    if (dele === undefined || (dele.gx === alvo.gx && dele.gy === alvo.gy) || seguinte === undefined) return false;
    return paradoDaTrocaForcada(state, o, dados) === null && cadeiaTerminaEmParado(state, o, dados);
  });
}

/** BUG-TROPA-DE-24-PRESA: seguir ocupacao fisica, sem passo em curso nem ciclo.
 * Nao confundir uma coluna andando com uma cadeia bloqueada pela formacao ja parada. */
function cadeiaTerminaEmParado(state: GameState, inicio: Unidade, dados: GameData): boolean {
  const vistos = new Set<string>();
  let atual = inicio;
  while (!vistos.has(atual.id)) {
    vistos.add(atual.id);
    if ((atual.fsmData.progresso ?? 0) !== 0) return false;
    const seguinte = atual.fsmData.caminho?.[0];
    if (seguinte === undefined) return false;
    const parado = militarParadoEm(state, seguinte, atual.id, dados);
    if (parado !== null) return parado.lado === inicio.lado;
    const quem = atual.id;
    const ocupante = primeiroNoTile(state, seguinte.gx, seguinte.gy, (o) => o.id !== quem && classeDaUnidade(o.tipo, dados) === 'militar');
    if (ocupante === null || ocupante.lado !== inicio.lado || ocupante.fsm !== FSM_MARCHANDO
      || (ocupante.fsmData.progresso ?? 0) !== 0 || (ocupante.fsmData.bloqueado ?? 0) === 0) return false;
    atual = ocupante;
  }
  return false;
}

/**
 * BUG-T (tropa travada) — o parceiro da TROCA MUTUA de `u`, ou null: outro militar do mesmo
 * lado, marchando, no tile seguinte de `u`, cujo tile seguinte e o de `u`. Os dois querem o
 * tile do outro e nenhuma espera resolve: a `vagaTomadaPor` (C-MOVIMENTO-02b) exige um parado a
 * frente dele, e a `vagaEmparedadaPor` (C-MOVIMENTO-02) um parado no proximo tile. Como no KaM,
 * os dois passam um pelo outro, na hora (decisao do operador, 2026-09-30;
 * `src/units/actions/KM_UnitActionWalkTo.pas:125` e `:787`). Inimigo nunca troca.
 */
export function trocaMutuaCom(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  const proximo = u.fsmData.caminho?.[0];
  if (proximo === undefined || u.fsm !== FSM_MARCHANDO || classeDaUnidade(u.tipo, dados) !== 'militar') return null;
  return primeiroNoTile(state, proximo.gx, proximo.gy, (o) => {
    if (o.id === u.id || o.fsm !== FSM_MARCHANDO || o.lado !== u.lado || classeDaUnidade(o.tipo, dados) !== 'militar') return false;
    const dele = o.fsmData.caminho?.[0];
    return dele !== undefined && dele.gx === u.gx && dele.gy === u.gy;
  });
}

/**
 * BUG-TROPA-PRESA-NA-VARREDURA (ordem 335 com 24) — `u` esta parado no proprio tile esperando o passo:
 * na largada (`progresso` 0) ou segurado no fim do passo (`custo - 1`, a chegada com o tile tomado, que
 * conta `bloqueado`). Nos dois casos ele ainda esta no tile dele, e as trocas valem.
 */
function esperandoOPasso(state: GameState, u: Unidade, dados: GameData): boolean {
  const progresso = u.fsmData.progresso ?? 0;
  if (progresso === 0) return true;
  const proximo = u.fsmData.caminho?.[0];
  return proximo !== undefined && u.fsmData.bloqueado !== undefined
    && progresso === custoDoPassoDaUnidade(state, u, proximo, dados) - 1;
}

/** `u` de volta ao comeco do passo (o `progresso` 0 da troca mutua), sem a espera contada. */
function noComecoDoPasso(u: Unidade): Unidade {
  const { bloqueado: _b, ...semEspera } = u.fsmData;
  void _b;
  return { ...u, fsmData: { ...semEspera, progresso: 0 } };
}

/** Emenda 14e — o WAITING_TIMEOUT do KaM, em tentativas de desvio que falharam no mesmo tile. */
function esperouATrocaForcada(u: Unidade, dados: GameData): boolean {
  return (u.fsmData.tentativasDeDesvio ?? 0) * dados.movimento.ticksDesvioMilitar >= dados.movimento.ticksTrocaForcadaMilitar;
}

/**
 * BUG-TROPA-PRESA-NA-VARREDURA, emenda 14f — `u` desiste do destino e para onde esta: parado no tile
 * (`esperandoOPasso`) pelo tempo da troca forcada, com o DESTINO tomado por um militar parado e sem
 * contorno contando todos os militares. E o "para ali perto" de `esperarOuDesviar`, que la vale so no
 * ultimo passo.
 */
export function desisteDoDestino(state: GameState, u: Unidade, dados: GameData): boolean {
  const caminho = u.fsmData.caminho ?? [];
  const destino = caminho[caminho.length - 1];
  if (destino === undefined || caminho.length === 1 || classeDaUnidade(u.tipo, dados) !== 'militar') return false;
  if (!esperandoOPasso(state, u, dados) || !esperouATrocaForcada(u, dados)) return false;
  return militarParadoEm(state, destino, u.id, dados) !== null && semContorno(state, u, destino, dados);
}

/**
 * BUG-TROPA-PRESA-NA-VARREDURA, emenda 14a — o PUSH seguido da troca forcada do kam_remake
 * (`src/units/actions/KM_UnitActionWalkTo.pas:713-752` e `:754-830`), como ULTIMO recurso: `u` marcha
 * parado no tile (`esperandoOPasso`) ha `ticksDesvioMilitar`, o tile seguinte tem um militar PARADO do
 * mesmo lado, o proximo passo nao e o destino, e nao ha contorno contando TODOS os militares (a
 * `vagaEmparedadaPor` conta so os parados, e o contorno dela pode passar por quem tambem esta preso).
 * Devolve esse parado: os dois trocam de VAGA (emenda 14e), como na C-MOVIMENTO-02. Senao, null.
 */
export function paradoParaTrocar(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  if (!esperandoOPasso(state, u, dados) || (u.fsmData.bloqueado ?? 0) + 1 < dados.movimento.ticksDesvioMilitar) return null;
  if (!esperouATrocaForcada(u, dados)) return null;
  return paradoDaTrocaForcada(state, u, dados);
}

/**
 * BUG-TROPA-PRESA-NA-VARREDURA (ordem 385 com 24) — as condicoes da troca forcada que nao dependem da
 * espera: o parado do mesmo lado no tile seguinte, o destino livre e mais de um passo, sem contorno.
 * Devolve o parado, ou null. Quem as tem sai sozinho quando a espera vence (`paradoParaTrocar`); a
 * `vagaTomadaPor` nao lhe tira a vaga antes disso, senao a C-MOVIMENTO-02 a devolve e o par troca de
 * vaga para sempre, sem que a espera de nenhum dos dois chegue ao fim.
 */
export function paradoDaTrocaForcada(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  const destino = caminho[caminho.length - 1];
  if (proximo === undefined || destino === undefined || classeDaUnidade(u.tipo, dados) !== 'militar') return null;
  const parado = militarParadoEm(state, proximo, u.id, dados);
  if (parado === null || parado.lado !== u.lado || !passoAndavel(state, proximo, noTile(u), 'livre', dados)) return null;
  // o proximo passo e o destino: vale o "para ali perto" do `esperarOuDesviar`
  if (caminho.length === 1) return null;
  // quem so esta de passagem pelo destino sai sozinho (e o desvio sempre falha com o destino tomado); com o
  // destino tomado por um parado vale a `desisteDoDestino` (emenda 14f)
  if (militarOcupa(state, destino, u.id, dados)) return null;
  if (!semContorno(state, u, destino, dados)) return null;
  return parado;
}

/**
 * BUG-TROPA-PRESA-NA-VARREDURA — o DODGE do kam_remake (`src/units/actions/KM_UnitActionWalkTo.pas:846-902`,
 * `DODGE_TIMEOUT` em `:128`). `u` marcha parado na largada (`progresso` 0) com o tile seguinte tomado ha
 * `ticksDodgeMilitar`. Os dois tiles ao lado do alvo sao a direcao do passo girada 45 graus para cada
 * lado, a partir de `u` (o da esquerda primeiro, como o `KMPrevDirection` do KaM). Se num deles ha um
 * militar do mesmo lado, marchando, parado na largada, cujo tile seguinte e o de `u`, e os passos ate
 * la e de la ao alvo sao andaveis, devolve `u` com o caminho comecando por esse tile: a troca mutua
 * (`trocaMutuaCom`) troca os dois. E o ciclo de tres (ou mais) que o par nao pega. Senao, null.
 */
export function dodgeDe(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  if (proximo === undefined || classeDaUnidade(u.tipo, dados) !== 'militar') return null;
  if (!esperandoOPasso(state, u, dados) || (u.fsmData.bloqueado ?? 0) + 1 < dados.movimento.ticksDodgeMilitar) return null;
  if (!militarOcupa(state, proximo, u.id, dados)) return null;
  const direcao = direcaoEntre(u, proximo);
  if (direcao === null) return null;
  for (const giro of [-1, 1]) {
    const [dx, dy] = passoDaDirecao(direcao + giro);
    const lado = { gx: u.gx + dx, gy: u.gy + dy };
    if (!passoNovoAndavel(state, noTile(u), lado, 'livre', dados) || !passoNovoAndavel(state, lado, proximo, 'livre', dados)) continue;
    const troca = primeiroNoTile(state, lado.gx, lado.gy, (o) => {
      if (o.id === u.id || o.fsm !== FSM_MARCHANDO || o.lado !== u.lado || classeDaUnidade(o.tipo, dados) !== 'militar') return false;
      const dele = o.fsmData.caminho?.[0];
      return (o.fsmData.progresso ?? 0) === 0 && dele !== undefined && dele.gx === u.gx && dele.gy === u.gy;
    });
    if (troca === null) continue;
    const { bloqueado: _b, ...semEspera } = u.fsmData;
    void _b;
    // o tile do lado ja e o segundo passo: so pula o primeiro
    const segundo = caminho[1];
    const novo = segundo !== undefined && segundo.gx === lado.gx && segundo.gy === lado.gy ? caminho.slice(1) : [lado, ...caminho];
    return { ...u, fsmData: { ...semEspera, caminho: novo, progresso: 0 } };
  }
  return null;
}

/**
 * BUG-T, caso 3 — a extensao da vaga emparedada (C-MOVIMENTO-02, `vagaEmparedadaPor`): nas mesmas
 * condicoes dela (espera cumprida, `progresso` 0, caminho de mais de um passo, um militar PARADO
 * do mesmo lado no proximo tile), mas com o destino OCUPADO por outro do mesmo lado, marchando,
 * parado no tile (`progresso` 0), cujo alvo e o tile de `u`. A `vagaEmparedadaPor` recusa esse
 * caso (exige o destino livre), e a troca mutua nao se aplica (o proximo tile e do parado).
 * Devolve esse outro, ou null.
 */
export function vagaCruzadaCom(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  const destino = caminho[caminho.length - 1];
  if (proximo === undefined || destino === undefined || caminho.length === 1) return null;
  if ((u.fsmData.progresso ?? 0) !== 0 || (u.fsmData.bloqueado ?? 0) + 1 < dados.movimento.ticksDesvioMilitar) return null;
  const parado = militarParadoEm(state, proximo, u.id, dados);
  if (parado === null || parado.lado !== u.lado) return null;
  return primeiroNoTile(state, destino.gx, destino.gy, (o) => {
    if (o.id === u.id || o.fsm !== FSM_MARCHANDO || o.lado !== u.lado || (o.fsmData.progresso ?? 0) !== 0) return false;
    const dele = o.fsmData.alvoTile;
    return dele !== undefined && dele.gx === u.gx && dele.gy === u.gy;
  });
}

/** O passo de `u` termina neste tick (`progresso + 1` alcanca o custo do passo). */
function terminaOPasso(state: GameState, u: Unidade, dados: GameData): boolean {
  const proximo = u.fsmData.caminho?.[0];
  if (proximo === undefined) return false;
  return (u.fsmData.progresso ?? 0) + 1 >= custoDoPassoDaUnidade(state, u, proximo, dados);
}

/** Um tick de cada unidade marchando, em `unidades.ordem`. */
export function sistemaDaMarcha(state: GameState, dados: GameData): ResultadoDeSistema {
  let atual = state;
  const tick: TickDaMarcha = { feitos: new Set<string>(), processados: new Set<string>(), prontos: new Set<string>() };
  for (const id of state.unidades.ordem) {
    const u = atual.unidades.porId[id];
    if (u === undefined || u.fsm !== FSM_MARCHANDO || tick.feitos.has(id)) continue;
    atual = passoMarchando(atual, u, dados, tick).state;
  }
  return { state: atual, events: [] };
}
