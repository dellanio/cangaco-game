/**
 * C-IA-03a (cenario de escaramuca; plano em docs/planos/2026-09-29-C-IA-03-cenario-de-escaramuca.md).
 *
 * A partida com adversario: a vila do jogador de `createInitialState`, mais a vila da IA de
 * `data/escaramuca.json` no lado `LADO_DA_IA` e o `state.ia` com as posicoes de defesa ja
 * guarnecidas. Decisao do operador (2026-09-29): "comece pelo minimo: a IA com a vila de pe
 * e tropa, sem economia" — armazem com estoque, escola, quartel com armas e recrutas finitos,
 * e a tropa nas posicoes. Sem serf e sem producao (isso e a C-IA-02, economia da IA).
 *
 * `createInitialState` NAO muda: o jogo livre continua sendo o que todos os testes e roteiros
 * usam. Como a tela comeca uma escaramuca e a C-IA-03b.
 *
 * Os ids seguem o contador unico (`p<n>`, `u<n>`, `proximoId`), como tudo que a sim cria.
 * Os predios nascem COMPLETOS por `completarObra` (o mesmo caminho que a obra usa), e nao
 * passam por `registrarTipoConstruido`: o menu Build e do jogador (C-IA-03a, desbloqueio por
 * lado).
 *
 * C-IA-02a (vila da IA com producao; plano em
 * docs/planos/2026-09-29-C-IA-02a-vila-da-ia-com-producao.md): a vila ganha a cadeia do pao
 * (`escaramuca.producao`). O cenario assenta a estrada de cada predio da IA ao armazem dela,
 * ara os campos no alcance do rocado e poe os civis. Nenhuma regra nova: os sistemas do
 * jogador ja rodam por lado (C7).
 */
import type { GameData } from './data/types';
import { gameData } from './data';
import { comDonoDoTile, completarObra, createInitialState, ID_DO_ARMAZEM, ID_DO_QUARTEL, LADO_DA_IA, LADO_DO_JOGADOR } from './state';
import { tilesDoGrupo } from './systems/marcha';
import type { GameState, PosicaoDeDefesa, Predio, PredioCompleto, Unidade } from './state';
import { condicaoCheiaDoTipo } from './condicao';
import { chaveDeTile, tilesDaPorta } from './estradas';
import type { TileDeGrid } from './estradas';
import { buscarCaminho } from './pathfinding';
import { canPlowField } from './campos';
import { caixaDoPredio } from './footprint';
import { receitaDoTipo } from './producao';
import { descobertoInicial } from './nevoa';
import { NIVEL_PADRAO } from './ia';
import { mapaDeSala } from './mapas-de-sala';
import type { MapaDeSala } from './mapas-de-sala';

/**
 * C-IA-02a — a estrada da porta do armazem da IA a porta de cada outro predio dela, pelo A*
 * no modo `livre`. Os niveis de coleta sao por estrada: sem ela o milho para no rocado.
 *
 * Cada trecho gera um objeto NOVO: o cache do A* e por identidade de `state.estradas`, e
 * mutar o objeto que ja foi a uma busca deixa o raster velho no cache (medido: toda busca
 * no modo `estrada` dava `null`).
 */
function estradasDaVila(state: GameState, ladoDaVila: readonly Predio[], dados: GameData): GameState['estradas'] {
  let estradas: GameState['estradas'] = state.estradas;
  const armazem = ladoDaVila.find((p) => p.tipo === ID_DO_ARMAZEM);
  const de = armazem === undefined ? undefined : tilesDaPorta(armazem, dados)[0];
  if (armazem === undefined || de === undefined) return estradas;
  for (const p of ladoDaVila) {
    if (p === armazem) continue;
    const portas = tilesDaPorta(p, dados);
    const caminho = buscarCaminho({ ...state, estradas }, de, portas, 'livre', dados);
    if (caminho === null) throw new Error(`criarEscaramuca: o predio '${p.tipo}' da IA nao alcanca o armazem`);
    const trecho: Record<string, true> = { ...estradas };
    for (const t of [de, ...caminho.tiles]) trecho[chaveDeTile(t)] = true;
    estradas = trecho;
  }
  return estradas;
}

/**
 * C-IA-02a — os campos da IA: os primeiros `quantidade` tiles araveis no alcance da colheita
 * do predio, varridos por linha (gy, depois gx). Aravel e o que o `canPlowField` do jogador
 * aceita; o campo nasce como o `comOTileArado` o grava.
 */
function camposDaVila(state: GameState, predio: Predio, recurso: string, quantidade: number, dados: GameData): GameState['recursos'] {
  const recursos = { ...state.recursos };
  const colheita = receitaDoTipo(predio.tipo, dados)?.colheita ?? null;
  const caixa = caixaDoPredio(predio, dados);
  const def = dados.recursos.tipos[recurso];
  if (colheita === null || caixa === null || def === undefined) throw new Error(`criarEscaramuca: '${predio.tipo}' nao colhe '${recurso}'`);
  let n = 0;
  for (let gy = caixa.y0 - colheita.alcance; gy < caixa.y1 + colheita.alcance && n < quantidade; gy += 1) {
    for (let gx = caixa.x0 - colheita.alcance; gx < caixa.x1 + colheita.alcance && n < quantidade; gx += 1) {
      const tile: TileDeGrid = { gx, gy };
      if (!canPlowField({ ...state, recursos }, recurso, [tile], dados).ok) continue;
      recursos[chaveDeTile(tile)] = { tipo: recurso, quantidade: def.quantidadeInicial ?? def.rendimentoPorTile };
      n += 1;
    }
  }
  if (n < quantidade) throw new Error(`criarEscaramuca: so ${n} de ${quantidade} campos no alcance do '${predio.tipo}'`);
  return recursos;
}

/** E-TELA-CONFIGURAR-PARTIDA — o que o jogador escolhe antes da escaramuca. Ausente, o padrao. */
export interface OpcoesDaEscaramuca {
  /** A duracao da paz, um valor de `peacetime_opcoes_min_base`; ausente, `peacetime_min_base`. */
  readonly pazMinBase?: number;
  /** F-IA-DIFICULDADE — o nivel do adversario, uma chave de `combat.json: ia.niveis`; ausente, o normal. */
  readonly nivel?: string;
}

/** Os ticks da paz escolhida. Valor fora da lista do dado e erro de quem chamou: a tela so
 *  oferece a lista. */
export function ticksDaPaz(dados: GameData, pazMinBase: number | undefined): number {
  if (pazMinBase === undefined) return dados.escaramuca.ticksDePaz;
  const opcao = dados.escaramuca.opcoesDePaz.find((o) => o.minBase === pazMinBase);
  if (opcao === undefined) throw new Error(`criarEscaramuca: paz de ${pazMinBase} min base nao esta em escaramuca.peacetime_opcoes_min_base`);
  return opcao.ticks;
}

export function criarEscaramuca(seed: number, dados: GameData = gameData, opcoes: OpcoesDaEscaramuca = {}): GameState {
  const ticksDePaz = ticksDaPaz(dados, opcoes.pazMinBase);
  // F-IA-DIFICULDADE: o nivel so e guardado quando nao e o normal (o normal e a escaramuca de hoje, byte a byte)
  const nivel = opcoes.nivel ?? NIVEL_PADRAO;
  const numeros = dados.combate.niveisDaIA[nivel];
  if (numeros === undefined) throw new Error(`criarEscaramuca: o nivel '${nivel}' nao esta em combat.json ia.niveis`);
  const base = createInitialState(seed, dados);
  const cenario = dados.escaramuca;
  let contador = base.proximoId;

  const predios: Record<string, Predio> = { ...base.predios.porId };
  const ordemDosPredios = [...base.predios.ordem];
  for (const p of cenario.predios) {
    const def = dados.predios.find((d) => d.id === p.id);
    if (def === undefined) throw new Error(`criarEscaramuca: predio '${p.id}' nao existe em data/buildings.json`);
    const id = `p${contador}`;
    contador += 1;
    let predio: PredioCompleto = completarObra(
      { id, lado: LADO_DA_IA, tipo: p.id, gx: p.gx, gy: p.gy, estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } },
      dados,
    );
    if (p.id === ID_DO_ARMAZEM) predio = { ...predio, estoque: { ...predio.estoque, saida: { ...cenario.estoqueDoArmazem } } };
    if (p.id === ID_DO_QUARTEL) {
      predio = { ...predio, estoque: { ...predio.estoque, entrada: { ...cenario.quartel.entrada } }, recrutas: cenario.quartel.recrutas };
    }
    predios[id] = predio;
    ordemDosPredios.push(id);
  }

  const unidades: Record<string, Unidade> = { ...base.unidades.porId };
  const ordemDasUnidades = [...base.unidades.ordem];
  const nascer = (lado: number, tipo: string, gx: number, gy: number): string => {
    const id = `u${contador}`;
    contador += 1;
    unidades[id] = { id, lado, tipo, gx, gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, dados) };
    ordemDasUnidades.push(id);
    return id;
  };

  // C-IA-03b — a tropa do jogador, em fileiras ao sul da vila dele
  const tj = cenario.tropaDoJogador;
  for (let i = 0; i < tj.quantidade; i++) {
    nascer(LADO_DO_JOGADOR, tj.tipo, tj.spawn.gx + (i % tj.porFileira), tj.spawn.gy + Math.floor(i / tj.porFileira));
  }

  // C-IA-02a — a estrada e os campos da IA, antes de qualquer unidade nascer
  const soPredios: GameState = { ...base, predios: { porId: predios, ordem: ordemDosPredios } };
  const daIa = ordemDosPredios.map((id) => predios[id] as Predio).filter((p) => p.lado === LADO_DA_IA);
  const comEstrada: GameState = { ...soPredios, estradas: estradasDaVila(soPredios, daIa, dados) };
  const pr = cenario.producao;
  const doCampo = daIa.find((p) => p.tipo === pr.campos.predio);
  if (doCampo === undefined) throw new Error(`criarEscaramuca: o predio dos campos '${pr.campos.predio}' nao esta na vila da IA`);
  const comVila: GameState = { ...comEstrada, recursos: camposDaVila(comEstrada, doCampo, pr.campos.recurso, pr.campos.quantidade, dados) };

  // A tropa da IA nasce JA nos tiles da posicao (`tilesDoGrupo`, os mesmos que o passo de
  // voltar ao ponto usaria): em peacetime a IA nao se reposiciona (sim/paz.ts).
  const posicoes: PosicaoDeDefesa[] = [];
  for (const pos of cenario.posicoes) {
    const tiles = tilesDoGrupo(comVila, pos.ponto, numeros.tamanhoDoGrupo, dados);
    const membros: string[] = [];
    for (let i = 0; i < pos.tropa.quantidade; i++) {
      const tile = tiles[i];
      if (tile === undefined) throw new Error(`criarEscaramuca: a posicao '${pos.id}' nao tem ${pos.tropa.quantidade} tiles andaveis`);
      membros.push(nascer(LADO_DA_IA, pos.tropa.tipo, tile.gx, tile.gy));
    }
    posicoes.push({
      id: pos.id, ponto: { gx: pos.ponto.gx, gy: pos.ponto.gy },
      tipoDeGrupo: pos.tipoDeGrupo as PosicaoDeDefesa['tipoDeGrupo'], raio: pos.raio,
      linha: pos.linha as PosicaoDeDefesa['linha'], membros,
    });
  }

  // C-IA-04 — ANDAIME: o grupo fora das posicoes, a sobra que o `atacarComASobra` manda ao
  // ataque quando a paz acaba. Sai com a C-IA-02 (economia da IA): ver o `_doc` do dado.
  // F-IA-DIFICULDADE: quantos, pelo nivel (no normal, `atacantes.quantidade`)
  const at = cenario.atacantes;
  const quantosAtacantes = numeros.atacantes;
  const tilesDosAtacantes = tilesDoGrupo(comVila, at.ponto, quantosAtacantes, dados);
  for (let i = 0; i < quantosAtacantes; i++) {
    const tile = tilesDosAtacantes[i];
    if (tile === undefined) throw new Error(`criarEscaramuca: os atacantes nao tem ${quantosAtacantes} tiles andaveis`);
    nascer(LADO_DA_IA, at.tipo, tile.gx, tile.gy);
  }

  // C-IA-02a — os civis da IA, na ordem dos tipos do dado
  const civis = Object.entries(pr.civis.tipos).flatMap(([tipo, n]) => Array.from({ length: n }, () => tipo));
  const tilesDosCivis = tilesDoGrupo(comVila, pr.civis.ponto, civis.length, dados);
  civis.forEach((tipo, i) => {
    const tile = tilesDosCivis[i];
    if (tile === undefined) throw new Error(`criarEscaramuca: os civis da IA nao tem ${civis.length} tiles andaveis`);
    nascer(LADO_DA_IA, tipo, tile.gx, tile.gy);
  });

  const escaramuca: GameState = {
    ...comVila,
    unidades: { porId: unidades, ordem: ordemDasUnidades },
    proximoId: contador,
    ia: { [String(LADO_DA_IA)]: { posicoes, ...(nivel === NIVEL_PADRAO ? {} : { nivel }) } },
    // C-IA-03b — o peacetime (sim/paz.ts); E-TELA-CONFIGURAR-PARTIDA: o jogador escolhe a duracao
    pazAteTick: base.tick + ticksDePaz,
  };
  // F-TERRENO-NEVOA-DESCOBERTO: refeito com a tropa do jogador, que nasceu aqui
  return { ...escaramuca, descoberto: descobertoInicial(escaramuca, dados) };
}

/** J-ENTREGA-SERVIDOR-DE-SALA — o unico mapa de escaramuca de hoje (`data/maps/sertao-128.json`) e os dois lados dele. */
export const ID_DO_MAPA_EM_REDE = 'sertao-128';

/** Uma vaga que virou lado da partida. `dificuldade` e uma chave de `combat.json: ia.niveis` e so vale para `ia`. */
export interface LadoDaPartidaEmRede {
  readonly lado: number;
  /** J-COMBATE-TIMES-E-QUATRO-LADOS (R1/R5): o time do lado (0 = A, 1 = B); ausente = cada um por si. */
  readonly time?: number;
  readonly tipo: 'humano' | 'ia';
  readonly dificuldade?: string;
  readonly nome: string;
  readonly faccao: string;
}

/**
 * J-ENTREGA-SERVIDOR-DE-SALA — o estado inicial de uma partida de sala. Pura: todo cliente chama com a mesma
 * `semente` e os mesmos `lados` (os que o servidor mandou no `inicio`) e chega ao mesmo estado. Reaproveita a
 * escaramuca: o lado 0 e a vila do jogador, o lado 1 (`LADO_DA_IA`) e a outra vila. O lado que for humano entra em
 * `ladosHumanos`; o que for IA fica em `state.ia` com a dificuldade. `nome` e `faccao` sao so da tela (a sim nao os le).
 */
/** Opcoes da sala que a sim precisa conhecer. */
export interface OpcoesDaPartidaEmRede {
  /** R3: a nevoa do time e dividida (o padrao, `true`); `false` = cada lado ve so o que e dele. */
  readonly nevoaCompartilhada?: boolean;
}

export function criarPartidaEmRede(
  mapaId: string, semente: number, lados: readonly LadoDaPartidaEmRede[], dados: GameData = gameData, opcoes: OpcoesDaPartidaEmRede = {},
): GameState {
  const sala = mapaDeSala(mapaId);
  if (sala !== undefined) return criarPartidaDeSala(sala, semente, lados, dados, opcoes);
  if (mapaId !== ID_DO_MAPA_EM_REDE) throw new Error(`criarPartidaEmRede: o mapa '${mapaId}' nao e de escaramuca`);
  const ordenados = [...lados].sort((a, b) => a.lado - b.lado);
  if (ordenados.length !== 2 || ordenados[0]!.lado !== LADO_DO_JOGADOR || ordenados[1]!.lado !== LADO_DA_IA) {
    throw new Error(`criarPartidaEmRede: o mapa '${mapaId}' tem os lados ${LADO_DO_JOGADOR} e ${LADO_DA_IA}`);
  }
  if (ordenados[0]!.tipo === 'ia') throw new Error(`criarPartidaEmRede: a IA fica no lado ${LADO_DA_IA}, o ${LADO_DO_JOGADOR} e sempre humano`);
  const daIa = ordenados[1]!;
  const base = criarEscaramuca(semente, dados, daIa.tipo === 'ia' && daIa.dificuldade !== undefined ? { nivel: daIa.dificuldade } : {});
  if (daIa.tipo === 'ia') return base;
  // os dois lados humanos: a escaramuca sem o cerebro da IA, com a nevoa de cada um
  const { ia: _ia, ...resto } = base;
  const humanos: GameState = { ...resto, ladosHumanos: ordenados.map((l) => l.lado) };
  return { ...humanos, descoberto: descobertoInicial(humanos, dados) };
}

/**
 * J-TERRENO-MAPAS-PARA-QUATRO — a partida de um mapa de sala (3 ou 4 vilas). Todo lado, humano ou IA, recebe o MESMO molde: a
 * vila de `data/escaramuca.json` (os 7 predios, a estrada, os campos, os civis, a defesa e os atacantes) deslocada do armazem
 * do molde para a ancora do lado (`sala.inicios`). Nao ha vila "do jogador" diferente da da IA: o que da equilibrio ao mapa
 * e o molde igual. O lado humano nao tem `state.ia`; o lado de IA tem as posicoes de defesa e a dificuldade. A estrada
 * assentada no comeco de um lado que nao e o `LADO_DO_JOGADOR` ja nasce com o dono (`donoDoTile`).
 * `dados` e o da sala (`dadosDaSala(id)`).
 */
function criarPartidaDeSala(sala: MapaDeSala, semente: number, lados: readonly LadoDaPartidaEmRede[], dados: GameData, opcoes: OpcoesDaPartidaEmRede): GameState {
  if (dados.mapa.id !== sala.id) throw new Error(`criarPartidaEmRede: os dados sao do mapa '${dados.mapa.id}', nao do '${sala.id}'`);
  const ordenados = [...lados].sort((a, b) => a.lado - b.lado);
  if (ordenados.length < 2 || ordenados.length > sala.maxJogadores) {
    throw new Error(`criarPartidaEmRede: o mapa '${sala.id}' leva de 2 a ${sala.maxJogadores} lados, vieram ${ordenados.length}`);
  }
  for (const l of ordenados) {
    if (!sala.inicios.some((i) => i.lado === l.lado)) throw new Error(`criarPartidaEmRede: o mapa '${sala.id}' nao tem a vila do lado ${l.lado}`);
  }
  // sem nenhum humano (todas as vilas de IA) e valido para a MEDIDA de tick (M6, tarefa 1): `ladosHumanos` fica vazio e a partida nao acaba
  const molde = dados.escaramuca;
  const armazemDoMolde = molde.predios.find((p) => p.id === ID_DO_ARMAZEM);
  if (armazemDoMolde === undefined) throw new Error('criarPartidaEmRede: o molde da escaramuca nao tem armazem');
  const base = createInitialState(semente, dados);
  const ticksDePaz = ticksDaPaz(dados, undefined);
  let contador = base.proximoId;
  let estado: GameState = base;
  const predios: Record<string, Predio> = { ...base.predios.porId };
  const ordemDosPredios = [...base.predios.ordem];
  const unidades: Record<string, Unidade> = { ...base.unidades.porId };
  const ordemDasUnidades = [...base.unidades.ordem];
  const ia: Record<string, { posicoes: PosicaoDeDefesa[]; nivel?: string }> = {};
  const nascer = (lado: number, tipo: string, gx: number, gy: number): string => {
    const id = `u${contador}`;
    contador += 1;
    unidades[id] = { id, lado, tipo, gx, gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, dados) };
    ordemDasUnidades.push(id);
    return id;
  };

  for (const l of ordenados) {
    const inicio = sala.inicios.find((i) => i.lado === l.lado) as MapaDeSala['inicios'][number];
    const dx = inicio.gx - armazemDoMolde.gx;
    const dy = inicio.gy - armazemDoMolde.gy;
    const nivel = l.tipo === 'ia' && l.dificuldade !== undefined ? l.dificuldade : NIVEL_PADRAO;
    const numeros = dados.combate.niveisDaIA[nivel];
    if (numeros === undefined) throw new Error(`criarPartidaEmRede: o nivel '${nivel}' nao esta em combat.json ia.niveis`);

    // os predios do molde, completos, no lugar deslocado
    const daVila: Predio[] = [];
    for (const p of molde.predios) {
      const def = dados.predios.find((d) => d.id === p.id);
      if (def === undefined) throw new Error(`criarPartidaEmRede: predio '${p.id}' nao existe em data/buildings.json`);
      const id = `p${contador}`;
      contador += 1;
      let predio: PredioCompleto = completarObra(
        { id, lado: l.lado, tipo: p.id, gx: p.gx + dx, gy: p.gy + dy, estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } },
        dados,
      );
      if (p.id === ID_DO_ARMAZEM) predio = { ...predio, estoque: { ...predio.estoque, saida: { ...molde.estoqueDoArmazem } } };
      if (p.id === ID_DO_QUARTEL) predio = { ...predio, estoque: { ...predio.estoque, entrada: { ...molde.quartel.entrada } }, recrutas: molde.quartel.recrutas };
      predios[id] = predio;
      ordemDosPredios.push(id);
      daVila.push(predio);
    }
    estado = { ...estado, predios: { porId: predios, ordem: ordemDosPredios } };
    // a estrada de cada predio ao armazem e os campos no alcance do rocado
    const antes = estado.estradas;
    estado = { ...estado, estradas: estradasDaVila(estado, daVila, dados) };
    if (l.lado !== LADO_DO_JOGADOR) estado = comDonoDoTile(estado, Object.keys(estado.estradas).filter((k) => antes[k] !== true), l.lado);
    const pr = molde.producao;
    const doCampo = daVila.find((p) => p.tipo === pr.campos.predio);
    if (doCampo === undefined) throw new Error(`criarPartidaEmRede: o predio dos campos '${pr.campos.predio}' nao esta na vila do lado ${l.lado}`);
    estado = { ...estado, recursos: camposDaVila(estado, doCampo, pr.campos.recurso, pr.campos.quantidade, dados) };

    // a tropa de defesa (so a IA a poe em posicao), os atacantes e os civis, no lugar deslocado
    const posicoes: PosicaoDeDefesa[] = [];
    for (const pos of molde.posicoes) {
      const ponto = { gx: pos.ponto.gx + dx, gy: pos.ponto.gy + dy };
      const tiles = tilesDoGrupo(estado, ponto, numeros.tamanhoDoGrupo, dados);
      const membros: string[] = [];
      for (let i = 0; i < pos.tropa.quantidade; i++) {
        const tile = tiles[i];
        if (tile === undefined) throw new Error(`criarPartidaEmRede: a posicao '${pos.id}' do lado ${l.lado} nao tem ${pos.tropa.quantidade} tiles andaveis`);
        membros.push(nascer(l.lado, pos.tropa.tipo, tile.gx, tile.gy));
      }
      posicoes.push({
        id: pos.id, ponto, tipoDeGrupo: pos.tipoDeGrupo as PosicaoDeDefesa['tipoDeGrupo'], raio: pos.raio,
        linha: pos.linha as PosicaoDeDefesa['linha'], membros,
      });
    }
    const at = molde.atacantes;
    const pontoDosAtacantes = { gx: at.ponto.gx + dx, gy: at.ponto.gy + dy };
    const tilesDosAtacantes = tilesDoGrupo(estado, pontoDosAtacantes, numeros.atacantes, dados);
    for (let i = 0; i < numeros.atacantes; i++) {
      const tile = tilesDosAtacantes[i];
      if (tile === undefined) throw new Error(`criarPartidaEmRede: os atacantes do lado ${l.lado} nao tem ${numeros.atacantes} tiles andaveis`);
      nascer(l.lado, at.tipo, tile.gx, tile.gy);
    }
    const civis = Object.entries(pr.civis.tipos).flatMap(([tipo, n]) => Array.from({ length: n }, () => tipo));
    const tilesDosCivis = tilesDoGrupo(estado, { gx: pr.civis.ponto.gx + dx, gy: pr.civis.ponto.gy + dy }, civis.length, dados);
    civis.forEach((tipo, i) => {
      const tile = tilesDosCivis[i];
      if (tile === undefined) throw new Error(`criarPartidaEmRede: os civis do lado ${l.lado} nao tem ${civis.length} tiles andaveis`);
      nascer(l.lado, tipo, tile.gx, tile.gy);
    });
    if (l.tipo === 'ia') ia[String(l.lado)] = { posicoes, ...(nivel === NIVEL_PADRAO ? {} : { nivel }) };
    // os tiles de quem ja nasceu entram no estado para o proximo lado nao os disputar
    estado = { ...estado, unidades: { porId: unidades, ordem: ordemDasUnidades } };
  }

  const completo: GameState = {
    ...estado,
    unidades: { porId: unidades, ordem: ordemDasUnidades },
    proximoId: contador,
    ladosHumanos: ordenados.filter((l) => l.tipo === 'humano').map((l) => l.lado),
    ...(Object.keys(ia).length === 0 ? {} : { ia }),
    // J-COMBATE-TIMES-E-QUATRO-LADOS: so os lados que tem time entram em `state.times`; os outros seguem cada um por si
    ...timesDaPartida(ordenados),
    // R3: so entra no estado quando a nevoa dividida foi DESLIGADA (o padrao nao deixa rastro)
    ...(opcoes.nevoaCompartilhada === false ? { nevoaSeparada: true } : {}),
    pazAteTick: base.tick + ticksDePaz,
  };
  return { ...completo, descoberto: descobertoInicial(completo, dados) };
}

function timesDaPartida(lados: readonly LadoDaPartidaEmRede[]): { times?: Record<string, number> } {
  const times: Record<string, number> = {};
  for (const l of lados) if (l.time !== undefined) times[String(l.lado)] = l.time;
  return Object.keys(times).length === 0 ? {} : { times };
}
