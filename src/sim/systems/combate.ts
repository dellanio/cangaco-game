/**
 * F28a — a luta corpo a corpo entre unidades.
 *
 * - `AttackUnit` e ordem direta (CLAUDE.md §1): a tropa persegue (`indo_lutar`) e golpeia
 *   (`lutando`). Nao passa pelo JobBoard.
 * - CONTATO: o militar corpo a corpo `ocioso` encostado num militar de outro lado luta
 *   sem ordem — o "carregam ao contato" do GDD §6.1. So contra UNIDADE: contra predio a
 *   regra continua sendo so por ordem (F-CERCO-a2).
 * - O golpe sai a cada `ticksCadenciaDeAtaque` e e SORTEADO no RNG semeado do estado
 *   (`state.rng`): acerta com a chance da formula (`sim/combate.ts`) e tira 1 HP. HP zero
 *   tira a unidade do estado (`unit-killed`); o atacante volta a `ocioso`.
 */
import { saoInimigos } from '../times';
import type { Command } from '../commands';
import type { GameEvent, GameState, MotivoDeRecusaDeLuta, Projetil, Unidade } from '../state';
import type { GameData } from '../data/types';
import type { TileDeGrid } from '../estradas';
import { classeDaUnidade } from '../condicao';
import { cadenciaDoTiro, chanceDeAcerto, direcaoEntre, distanciaEmTiles, ehADistancia, encostadas, noAlcance, noArco, projetilDe, naoLuta } from '../combate';
import { hpDaUnidade, hpMaximoDoTipo } from '../vida';
import { nextFloat } from '../rng';
import { comProjetil, vooEmTicks } from '../projeteis';
import { alvosDeAproximacao } from '../aproximacao';
import { multiplicadorDaDefesa } from './padre';
import { buscarCaminho, passoAndavel } from '../pathfinding';
import { andar, comUnidade, militarOcupa, noTile, ocioso } from '../units/movimento';
import { FSM_EM_CARGA, emCargaIncontrolavel } from '../carga';
import type { ResultadoDeSistema } from './jobs';
import { ordemDoJogadorSemVista, unidadeNaVista } from '../nevoa';
import { FSM_MARCHANDO } from './marcha';
import { darOrdem, mandarAtirar } from './grupos';
import { FSM_ATACANDO, FSM_INDO_ATACAR } from './cerco';
import { ehAlvoDeCaptura } from '../fase';
import { maisPertoNoRaio, primeiroEmVolta, primeiroNoTile } from '../indice-por-tile';

export type AttackUnit = Extract<Command, { readonly type: 'AttackUnit' }>;

export const FSM_INDO_LUTAR = 'indo_lutar';
export const FSM_LUTANDO = 'lutando';
/** F28d — o atirador com alvo no arco e no alcance. */
export const FSM_ATIRANDO = 'atirando';

/** Quem luta corpo a corpo: militar do dado que nao atira a distancia. */
function lutaCorpoACorpo(u: Unidade, dados: GameData): boolean {
  // I-UNIDADE-PADRE: quem `naoLuta` (o padre) nao engaja
  return classeDaUnidade(u.tipo, dados) === 'militar' && !ehADistancia(u.tipo, dados) && !naoLuta(u.tipo, dados);
}

/** A unidade virada para onde acabou de andar (ou igual, se nao andou). Exportado: a
 *  marcha e o cerco viram a unidade pelo mesmo criterio. */
export function viradaPeloPasso(antes: TileDeGrid, depois: Unidade): Unidade {
  const direcao = direcaoEntre(antes, depois);
  return direcao === null || direcao === depois.direcao ? depois : { ...depois, direcao };
}

export function motivoDaRecusaDeLuta(
  state: GameState, comando: AttackUnit, dados: GameData,
): { readonly motivo: MotivoDeRecusaDeLuta; readonly unidade: string | null } | null {
  if (comando.unidades.length === 0) return { motivo: 'sem-unidades', unidade: null };
  const alvo = state.unidades.porId[comando.alvo];
  if (alvo === undefined) return { motivo: 'alvo-inexistente', unidade: null };
  if (hpMaximoDoTipo(alvo.tipo, dados) === null) return { motivo: 'alvo-sem-hp', unidade: null };
  for (const id of comando.unidades) {
    const u = state.unidades.porId[id];
    if (u === undefined) return { motivo: 'unidade-inexistente', unidade: id };
    if (classeDaUnidade(u.tipo, dados) !== 'militar') return { motivo: 'unidade-nao-militar', unidade: id };
    if (naoLuta(u.tipo, dados)) return { motivo: 'unidade-nao-luta', unidade: id };
    if (!saoInimigos(state, u.lado, alvo.lado)) return { motivo: 'alvo-do-proprio-lado', unidade: id };
  }
  // BUG-CAPTURADO-MORRE-NA-LUTA-AUTOMATICA: quem a fase manda capturar nao se ataca
  if (ehAlvoDeCaptura(state, alvo, dados)) return { motivo: 'alvo-de-captura', unidade: null };
  // F-COMBATE-ALVO-NA-VISTA: por ultimo, para as recusas de antes continuarem com o motivo delas
  if (ordemDoJogadorSemVista(state, comando.unidades, (lado) => unidadeNaVista(state, comando.alvo, dados, lado))) {
    return { motivo: 'alvo-fora-da-vista', unidade: null };
  }
  return null;
}

export function aplicarAttackUnit(state: GameState, comando: AttackUnit, dados: GameData): ResultadoDeSistema {
  const recusa = motivoDaRecusaDeLuta(state, comando, dados);
  if (recusa !== null) {
    return {
      state,
      events: [{ type: 'command-rejected', command: 'AttackUnit', alvo: comando.alvo, unidade: recusa.unidade, motivo: recusa.motivo }],
    };
  }
  const atual = mandarLutar(state, comando.unidades, comando.alvo, dados);
  if (atual === null) return { state, events: [{ type: 'command-rejected', command: 'AttackUnit', alvo: comando.alvo, unidade: null, motivo: 'sem-caminho' }] };
  return { state: atual, events: [] };
}

/** A ordem de atacar a unidade `idDoAlvo` dada a `todos`, do jogador ou da IA. `null`: so ha atiradores, e eles nao tem por onde chegar. */
export function mandarLutar(state: GameState, todos: readonly string[], idDoAlvo: string, dados: GameData): GameState | null {
  // C-COMBATE-01b: quem esta em carga nao aceita ordem
  const ids = [...new Set(todos)].filter((id) => !emCargaIncontrolavel(state.unidades.porId[id], dados));
  const alvo = state.unidades.porId[idDoAlvo];
  if (alvo === undefined) return state;
  // K-COMBATE-ATIRAR-POR-ORDEM: os que atiram tomam posicao; os de corpo a corpo vao ao alvo
  const atiradores = ids.filter((id) => ehADistancia(state.unidades.porId[id]?.tipo ?? '', dados));
  const posicionados = atiradores.length === 0 ? state : mandarAtirar(state, atiradores, alvo, dados);
  if (posicionados === null && atiradores.length === ids.length) return null;
  const deFrente = ids.filter((id) => !atiradores.includes(id));
  let atual = darOrdem(posicionados ?? state, deFrente, { tipo: 'atacar-unidade', alvo: idDoAlvo }, dados).state;
  for (const id of deFrente) {
    const u = atual.unidades.porId[id];
    if (u !== undefined) atual = comUnidade(atual, { ...semRetomar(u), fsm: FSM_INDO_LUTAR, fsmData: { alvoUnidade: idDoAlvo } });
  }
  return atual;
}

/** C6 — volta a marchar para o destino guardado; o campo some. */
function retomar(u: Unidade): Unidade {
  const { retomarMarcha, ...resto } = u;
  return { ...resto, fsm: FSM_MARCHANDO, fsmData: { caminho: [], progresso: 0, ...(retomarMarcha === undefined ? {} : { alvoTile: retomarMarcha }) } };
}

/** C6 — ordem nova do jogador: a marcha interrompida nao volta mais. */
export function semRetomar(u: Unidade): Unidade {
  const { retomarMarcha: _r, ...resto } = u;
  void _r;
  return resto;
}

function lutarCom(u: Unidade, alvo: Unidade, dados: GameData): Unidade {
  return {
    ...u, fsm: FSM_LUTANDO, direcao: direcaoEntre(u, alvo) ?? u.direcao,
    fsmData: { alvoUnidade: alvo.id, recarga: dados.combate.ticksCadenciaDeAtaque },
  } as Unidade;
}

/** O primeiro militar de OUTRO lado encostado, em `unidades.ordem`. */
function inimigoEncostado(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  // BUG-CAPTURADO-MORRE-NA-LUTA-AUTOMATICA: o capturado nao engaja, e ninguem engaja nele
  if (ehAlvoDeCaptura(state, u, dados)) return null;
  // encostado e estar num dos 8 tiles em volta (`encostadas`): so eles sao olhados
  return primeiroEmVolta(state, u.gx, u.gy, (outro) => saoInimigos(state, u.lado, outro.lado)
    && !ehAlvoDeCaptura(state, outro, dados) && hpMaximoDoTipo(outro.tipo, dados) !== null);
}

function passoIndoLutar(state: GameState, u: Unidade, alvo: Unidade, dados: GameData): GameState {
  if (encostadas(u, alvo)) return comUnidade(state, lutarCom(u, alvo, dados));
  // BUG-P: a caminho do alvo, o inimigo ENCOSTADO e revidado, como na marcha (C6; KaM
  // `CheckForEnemy`, KM_UnitWarrior.pas:664-702). Sem isto, um alvo cercado pelos colegas
  // (nenhum tile livre encostado nele) prendia o atacante em `indo_lutar` para sempre, com
  // o inimigo do lado.
  const encostado = inimigoEncostado(state, u, dados);
  if (encostado !== null) return comUnidade(state, lutarCom(u, encostado, dados));
  let atual = u;
  const caminho = u.fsmData.caminho ?? [];
  const proximo = caminho[0];
  // K-COMBATE-PERSEGUICAO: atras de quem anda, a rota nova espera a conferida da ordem, e mais ainda se ele esta longe
  const { ticksParaConferirAOrdem, perseguicao_tilesPorEspera } = dados.combate.grupo;
  const espera = ticksParaConferirAOrdem * Math.max(1, Math.floor(distanciaEmTiles(u, alvo) / perseguicao_tilesPorEspera));
  const alvoAndou = u.fsmData.alvoTile === undefined || u.fsmData.alvoTile.gx !== alvo.gx || u.fsmData.alvoTile.gy !== alvo.gy;
  // K-COMBATE-SOCORRO: preso atras de alguem, com o lugar para onde ia ja tomado: procura outro
  const lugar = caminho[caminho.length - 1];
  const perdeuOLugar = (u.fsmData.bloqueado ?? 0) > 0 && lugar !== undefined && militarOcupa(state, lugar, u.id, dados);
  if (proximo === undefined || perdeuOLugar || (alvoAndou && state.tick % espera === 0) || !passoAndavel(state, noTile(u), proximo, 'livre', dados)) {
    // o lugar em volta do alvo que ninguem tomou; todos tomados, vai para perto e espera vagar
    const vizinhos = alvosDeAproximacao(state, alvo, dados).filter((t) => encostadas(t, alvo));
    const livres = vizinhos.filter((t) => !militarOcupa(state, t, u.id, dados));
    // no meio de um passo, ele o termina, e a rota nova sai de la: refazer do zero a cada conferida o deixaria para tras
    const passo = proximo !== undefined && (u.fsmData.progresso ?? 0) > 0 && u.fsmData.bloqueado === undefined
      && passoAndavel(state, noTile(u), proximo, 'livre', dados) ? proximo : null;
    const rota = buscarCaminho(state, passo ?? noTile(u), livres.length > 0 ? livres : vizinhos, 'livre', dados);
    if (rota === null) return comUnidade(state, ocioso(u));
    atual = {
      ...u,
      fsmData: {
        alvoUnidade: alvo.id, alvoTile: { gx: alvo.gx, gy: alvo.gy }, caminho: passo === null ? rota.tiles : [passo, ...rota.tiles],
        progresso: passo === null ? 0 : u.fsmData.progresso ?? 0,
      },
    };
    if (passo === null && rota.tiles.length === 0) return comUnidade(state, lutarCom(atual, alvo, dados));
  }
  const andou = viradaPeloPasso(noTile(atual), andar(state, atual, dados));
  return comUnidade(state, encostadas(andou, alvo) ? lutarCom(andou, alvo, dados) : andou);
}

function passoLutando(
  state: GameState, u: Unidade, alvo: Unidade, dados: GameData,
): { readonly state: GameState; readonly events: readonly GameEvent[] } {
  if (!encostadas(u, alvo)) {
    return { state: comUnidade(state, { ...u, fsm: FSM_INDO_LUTAR, fsmData: { alvoUnidade: alvo.id } }), events: [] };
  }
  const virado = { ...u, direcao: direcaoEntre(u, alvo) ?? u.direcao } as Unidade;
  const recarga = (u.fsmData.recarga ?? dados.combate.ticksCadenciaDeAtaque) - 1;
  if (recarga > 0) {
    return { state: comUnidade(state, { ...virado, fsmData: { alvoUnidade: alvo.id, recarga } }), events: [] };
  }
  const sorteio = nextFloat(state.rng);
  const acertou = sorteio.value < chanceDeAcerto(virado, alvo, dados, multiplicadorDaDefesa(state, alvo, dados));
  const hpAntes = hpDaUnidade(alvo, dados) ?? 0;
  const hp = acertou ? hpAntes - 1 : hpAntes;
  const golpe: GameEvent = { type: 'unit-struck', atacante: u.id, alvo: alvo.id, acertou, hp };
  const comSorteio: GameState = { ...state, rng: sorteio.rng };
  const atacante = { ...virado, fsmData: { alvoUnidade: alvo.id, recarga: dados.combate.ticksCadenciaDeAtaque } };
  if (hp > 0) {
    const s = acertou ? comUnidade(comSorteio, { ...alvo, hp }) : comSorteio;
    return { state: comUnidade(s, atacante), events: [golpe] };
  }
  const porId = { ...comSorteio.unidades.porId };
  delete porId[alvo.id];
  const semOAlvo: GameState = { ...comSorteio, unidades: { porId, ordem: comSorteio.unidades.ordem.filter((i) => i !== alvo.id) } };
  return {
    state: comUnidade(semOAlvo, ocioso(virado)),
    events: [golpe, { type: 'unit-killed', unidade: alvo.id, tipo: alvo.tipo, lado: alvo.lado, por: u.id }],
  };
}

/** F28d — quem atira: militar ou mercenario do dado com `aDistancia`. */
function atira(u: Unidade, dados: GameData): boolean {
  return hpMaximoDoTipo(u.tipo, dados) !== null && ehADistancia(u.tipo, dados);
}

/**
 * F28d — o alvo do atirador: a unidade de OUTRO lado com HP, no alcance (4 a 11) e no
 * arco (90 graus em volta de para onde ele olha), a mais perto; no empate, a primeira em
 * `unidades.ordem`. O atirador NAO se vira sozinho: "posicionar e virar, nao mandar
 * atacar" (combat.json) — quem o vira e o passo da marcha.
 */
function alvoDoAtirador(state: GameState, u: Unidade, dados: GameData): Unidade | null {
  return maisPertoNoRaio(state, u.gx, u.gy, dados.combate.aDistancia.alcanceMaximo_tiles, (outro) => {
    if (!saoInimigos(state, u.lado, outro.lado) || !noAlcance(u, outro, dados) || !noArco(u, outro, dados)) return null;
    if (hpMaximoDoTipo(outro.tipo, dados) === null || ehAlvoDeCaptura(state, outro, dados)) return null;
    return distanciaEmTiles(u, outro);
  });
}

/**
 * F28d — onde o projetil cai: no tile em que o alvo esta AGORA, e acerta a primeira
 * unidade com HP daquele tile em `unidades.ordem` — do proprio lado inclusive (fogo
 * amigo, decisao do operador; KM_Defaults.pas:397, KM_Projectiles.pas:320). Sem voo: o
 * projetil cai no tick do disparo (PARA REVISAO).
 */
export function quemEstaNoPonto(state: GameState, tile: TileDeGrid, dados: GameData): Unidade | null {
  return primeiroNoTile(state, tile.gx, tile.gy, (u) => hpMaximoDoTipo(u.tipo, dados) !== null);
}

/** Tira `vitima` do estado (HP zero) ou grava o HP novo. */
export function comHp(state: GameState, vitima: Unidade, hp: number): GameState {
  if (hp > 0) return comUnidade(state, { ...vitima, hp });
  const porId = { ...state.unidades.porId };
  delete porId[vitima.id];
  return { ...state, unidades: { porId, ordem: state.unidades.ordem.filter((i) => i !== vitima.id) } };
}

function passoAtirando(
  state: GameState, u: Unidade, dados: GameData,
): { readonly state: GameState; readonly events: readonly GameEvent[] } {
  const marcado = u.fsmData.alvoUnidade === undefined ? undefined : state.unidades.porId[u.fsmData.alvoUnidade];
  const valeOMarcado = marcado !== undefined && saoInimigos(state, u.lado, marcado.lado) && noAlcance(u, marcado, dados) && noArco(u, marcado, dados);
  const alvo = valeOMarcado ? marcado : alvoDoAtirador(state, u, dados);
  if (alvo === null || alvo === undefined) return { state: comUnidade(state, ocioso(u)), events: [] };
  const recarga = (u.fsmData.recarga ?? dados.combate.ticksCadenciaDeAtaque) - 1;
  if (recarga > 0) {
    return { state: comUnidade(state, { ...u, fsmData: { alvoUnidade: alvo.id, recarga } }), events: [] };
  }
  // C2: o tiro LANCA um projetil no tile do alvo; o acerto (quem estiver la, e o sorteio)
  // e da chegada (`systems/projeteis.ts`). Aqui so a proxima recarga (C1) sai do RNG.
  const cadencia = cadenciaDoTiro(u.tipo, state.rng, dados);
  const recarregado = { ...u, fsmData: { alvoUnidade: alvo.id, recarga: cadencia.ticks } };
  const projetil = projetilDe(u.tipo, dados) ?? 'flecha';
  const alvoTile = { gx: alvo.gx, gy: alvo.gy };
  const voo = vooEmTicks(projetil, u, alvoTile, dados);
  const noAr: Projetil = {
    projetil,
    de: { id: u.id, tipo: u.tipo, lado: u.lado, gx: u.gx, gy: u.gy, ...(u.direcao === undefined ? {} : { direcao: u.direcao }) },
    origem: { gx: u.gx, gy: u.gy }, alvoTile, voo, restantes: voo,
  };
  const depois = comProjetil(comUnidade({ ...state, rng: cadencia.rng }, recarregado), noAr);
  return { state: depois, events: [{ type: 'projectile-fired', projetil, de: u.id, alvo: alvoTile, voo }] };
}

/** Um tick da luta, em `unidades.ordem`: primeiro o contato (quem esta `ocioso` e
 *  encostado em inimigo passa a lutar), depois cada unidade em luta anda ou golpeia. */
export function sistemaDoCombate(state: GameState, dados: GameData): ResultadoDeSistema {
  let atual = state;
  const events: GameEvent[] = [];
  for (const id of state.unidades.ordem) {
    const u = atual.unidades.porId[id];
    if (u === undefined) continue;
    // C6: o corpo a corpo em MARCHA tambem revida o inimigo encostado (KaM: CheckForEnemy
    // anda junto do WalkTo, KM_UnitWarrior.pas:664-702), e guarda o destino para retomar
    // C-COMBATE-01b: na carga tambem, no centro do tile (sem o salto para tras); a carga acaba
    if (u.fsm === FSM_EM_CARGA) {
      const inimigo = (u.fsmData.progresso ?? 0) === 0 ? inimigoEncostado(atual, u, dados) : null;
      if (inimigo !== null) atual = comUnidade(atual, lutarCom(u, inimigo, dados));
      continue;
    }
    if (u.fsm === FSM_MARCHANDO && lutaCorpoACorpo(u, dados)) {
      const inimigo = inimigoEncostado(atual, u, dados);
      const destino = u.fsmData.alvoTile;
      if (inimigo !== null) atual = comUnidade(atual, { ...lutarCom(u, inimigo, dados), ...(destino === undefined ? {} : { retomarMarcha: destino }) });
      continue;
    }
    // BUG-P: quem ataca PREDIO tambem larga o predio pelo guerreiro encostado, e nao volta a
    // ele (KaM: `FindEnemy` so interrompe o ataque a casa por GUERREIRO, e `FightEnemy` libera
    // a tarefa, KM_UnitWarrior.pas:716-717 e 740-748). Sem isto, a tropa que cerca a vila
    // morria de pe diante do predio, sem revidar.
    if ((u.fsm === FSM_INDO_ATACAR || u.fsm === FSM_ATACANDO) && lutaCorpoACorpo(u, dados)) {
      const inimigo = inimigoEncostado(atual, u, dados);
      if (inimigo !== null) atual = comUnidade(atual, lutarCom(semRetomar(u), inimigo, dados));
      continue;
    }
    if (u.fsm !== 'ocioso') continue;
    if (lutaCorpoACorpo(u, dados)) {
      const inimigo = inimigoEncostado(atual, u, dados);
      if (inimigo !== null) atual = comUnidade(atual, lutarCom(u, inimigo, dados));
      // C6: sem ninguem encostado, quem teve a marcha interrompida volta a ela
      else if (u.retomarMarcha !== undefined) atual = comUnidade(atual, retomar(u));
    } else if (atira(u, dados)) {
      // F28d: o atirador ocioso com alguem no arco e no alcance comeca a recarregar
      const alvo = alvoDoAtirador(atual, u, dados);
      if (alvo !== null) {
        // C1: a primeira mira ja e a do projetil (recarga + mira + sorteio)
        const cadencia = cadenciaDoTiro(u.tipo, atual.rng, dados);
        atual = comUnidade({ ...atual, rng: cadencia.rng }, {
          ...u, fsm: FSM_ATIRANDO, fsmData: { alvoUnidade: alvo.id, recarga: cadencia.ticks },
        });
      }
    }
  }
  for (const id of state.unidades.ordem) {
    const u = atual.unidades.porId[id];
    if (u !== undefined && u.fsm === FSM_ATIRANDO) {
      const r = passoAtirando(atual, u, dados);
      atual = r.state;
      events.push(...r.events);
      continue;
    }
    if (u === undefined || (u.fsm !== FSM_INDO_LUTAR && u.fsm !== FSM_LUTANDO)) continue;
    const alvoId = u.fsmData.alvoUnidade;
    const alvo = alvoId === undefined ? undefined : atual.unidades.porId[alvoId];
    if (alvo === undefined || !saoInimigos(atual, u.lado, alvo.lado)) {
      atual = comUnidade(atual, ocioso(u));
      continue;
    }
    if (u.fsm === FSM_INDO_LUTAR) {
      atual = passoIndoLutar(atual, u, alvo, dados);
      continue;
    }
    const r = passoLutando(atual, u, alvo, dados);
    atual = r.state;
    events.push(...r.events);
  }
  return { state: atual, events };
}
