/**
 * I-IA-CAMPANHA — o roteiro da IA de um lado numa fase da campanha (`LadoDaFaseData.ia`), o equivalente
 * do SET_AI_* / ADD_AI_ATTACK que a missao do KaM da a cada IA. Roda dentro de `sistemaDaIA`, depois de
 * guarnecer, defender e repor, e so fora da paz. Tres partes, cada uma opcional no dado:
 *
 *  1. REFORCO — o `EquipRate` + `MaxSoldiers` do KaM (KM_AISetup.pas:26-27, 73-75): cada quartel completo
 *     do lado equipa um soldado na porta a cada `reforco.ticks`. O soldado nasce ocioso: o `guarnecer`
 *     do tick seguinte o poe numa posicao com vaga, e o resto vira a SOBRA, que e a forca de ataque. O teto
 *     `maximoDaSobra` conta so a sobra: a guarnicao sempre se completa. O tipo roda pela lista `tipos`.
 *     Derrubar o quartel corta o reforco: e o alvo que a fase oferece ao jogador.
 *  2. OBRAS — a expansao. A partir do tick de cada obra, a IA poe a planta (`aplicarPlaceBlueprint`, o mesmo
 *     comando do jogador) e os trabalhadores DELA constroem, com o material do armazem dela. Lugar recusado:
 *     tenta de novo no proximo tick de revisao do prefeito.
 *  3. ATAQUES — o ADD_AI_ATTACK (KM_AIAttacks.pas:74-75): sai quando a fase passou de `aPartirDoTick` e a
 *     sobra ociosa tem pelo menos `homens`; vai a sobra inteira, contra o mesmo alvo prioritario da IA
 *     (`alvoDoAtaque`). `repetir` volta depois de `intervaloTicks`; o de uma vez, nunca mais.
 *
 *  4. INVESTIDA FINAL — `investida-final.ts`: a vila sem tropa e sem ouro e atacada por todos.
 *
 * Tudo deterministico: tempo em ticks desde o comeco da fase (`state.fase.inicio`), ordem de `predios.ordem`
 * e `unidades.ordem`, nenhum aleatorio.
 */
import type { AndamentoDaIADaFase, GameEvent, GameState, IADoLado, PredioCompleto, Unidade } from '../state';
import type { GameData, IADaFaseData } from '../data/types';
import type { ResultadoDeSistema } from './jobs';
import { ehQuartelCompleto } from '../quartel';
import { classeDaUnidade, condicaoCheiaDoTipo } from '../condicao';
import { posicaoDoMembro } from '../ia';
import { emAtaque, partirParaOAtaque } from './ataque';
import { saoInimigos } from '../times';
import { tileDeSaida } from './escolas';
import { aplicarPlaceBlueprint } from './build';
import { ehTickDaRevisao } from '../prefeito';
import { numerosDaIA } from '../ia';
import { ehAlvoDeCaptura } from '../fase';
import { andarAInvestida } from './investida-final';

/** O roteiro do `lado` na fase em curso, ou null (fora da campanha, ou lado sem `ia`). */
export function roteiroDaIA(state: GameState, lado: number, dados: GameData): IADaFaseData | null {
  if (state.fase === undefined) return null;
  const fase = dados.campanha.fases.find((f) => f.id === state.fase?.id);
  return fase?.lados.find((l) => l.lado === lado)?.ia ?? null;
}

function andamentoInicial(roteiro: IADaFaseData): AndamentoDaIADaFase {
  return { proximoReforco: {}, equipados: 0, ultimoAtaque: roteiro.ataques.map(() => -1), obrasPostas: roteiro.obras.map(() => false) };
}

const militaresDoLado = (state: GameState, lado: number, dados: GameData): Unidade[] => state.unidades.ordem
  .map((id) => state.unidades.porId[id])
  .filter((u): u is Unidade => u !== undefined && u.lado === lado && classeDaUnidade(u.tipo, dados) === 'militar');

function reforcar(state: GameState, lado: number, ia: IADoLado, r: NonNullable<IADaFaseData['reforco']>, and: AndamentoDaIADaFase, tick: number, dados: GameData):
  { state: GameState; and: AndamentoDaIADaFase } {
  let atual = state;
  let equipados = and.equipados;
  const proximo: Record<string, number> = {};
  // a sobra (fora das posicoes) mais as vagas que a guarnicao ainda tem: a vaga e preenchida antes do teto
  const vagas = ia.posicoes.reduce((s, p) => s + Math.max(0, (p.tamanho ?? numerosDaIA(state, lado, dados).tamanhoDoGrupo) - p.membros.length), 0);
  let sobra = militaresDoLado(state, lado, dados).filter((u) => posicaoDoMembro(ia.posicoes, u.id) === null).length - vagas;
  for (const id of state.predios.ordem) {
    const q = state.predios.porId[id];
    if (!ehQuartelCompleto(q) || q.lado !== lado) continue;
    const vez = and.proximoReforco[id] ?? tick + r.ticks;
    if (tick < vez || sobra >= r.maximoDaSobra || r.tipos.length === 0) { proximo[id] = vez; continue; }
    const porta = tileDeSaida(atual, q as PredioCompleto, dados);
    if (porta === null) { proximo[id] = vez; continue; }
    const tipo = r.tipos[equipados % r.tipos.length] as string;
    const uid = `u${atual.proximoId}`;
    const soldado: Unidade = { id: uid, lado, tipo, gx: porta.gx, gy: porta.gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, dados) };
    atual = { ...atual, proximoId: atual.proximoId + 1, unidades: { porId: { ...atual.unidades.porId, [uid]: soldado }, ordem: [...atual.unidades.ordem, uid] } };
    equipados += 1;
    sobra += 1;
    proximo[id] = tick + r.ticks;
  }
  return { state: atual, and: { ...and, proximoReforco: proximo, equipados } };
}

function porObras(state: GameState, lado: number, roteiro: IADaFaseData, and: AndamentoDaIADaFase, desde: number, tick: number, dados: GameData):
  { state: GameState; and: AndamentoDaIADaFase; events: GameEvent[] } {
  if (!roteiro.obras.some((o, i) => !and.obrasPostas[i] && desde >= o.tick)) return { state, and, events: [] };
  if (!ehTickDaRevisao(tick, numerosDaIA(state, lado, dados).ticksDaRevisao)) return { state, and, events: [] };
  let atual = state;
  const postas = [...and.obrasPostas];
  const events: GameEvent[] = [];
  roteiro.obras.forEach((o, i) => {
    if (postas[i] || desde < o.tick) return;
    const antes = atual.predios.ordem.length;
    const r = aplicarPlaceBlueprint(atual, { type: 'PlaceBlueprint', buildingId: o.id, gx: o.gx, gy: o.gy }, lado, dados);
    if (r.state.predios.ordem.length > antes) { atual = r.state; postas[i] = true; events.push(...r.events); }
  });
  return { state: atual, and: { ...and, obrasPostas: postas }, events };
}

/** A tropa de outro lado (inimigo, militar) mais perto do centro do grupo; no empate, a ordem de `unidades.ordem`. */
function tropaMaisPerto(state: GameState, grupo: readonly Unidade[], lado: number, dados: GameData): string | null {
  const cx = grupo.reduce((t, u) => t + u.gx, 0) / grupo.length, cy = grupo.reduce((t, u) => t + u.gy, 0) / grupo.length;
  let melhor: { id: string; d: number } | null = null;
  for (const id of state.unidades.ordem) {
    const u = state.unidades.porId[id];
    if (u === undefined || !saoInimigos(state, lado, u.lado) || classeDaUnidade(u.tipo, dados) !== 'militar') continue;
    const d = (u.gx - cx) * (u.gx - cx) + (u.gy - cy) * (u.gy - cy); // o quadrado basta para comparar
    if (melhor === null || d < melhor.d) melhor = { id, d };
  }
  return melhor?.id ?? null;
}

function atacar(state: GameState, lado: number, ia: IADoLado, roteiro: IADaFaseData, and: AndamentoDaIADaFase, desde: number, tick: number, dados: GameData,
  alvoDoAtaque: (s: GameState, grupo: readonly Unidade[], lado: number, d: GameData) => string | null):
  { state: GameState; and: AndamentoDaIADaFase } {
  // quem a fase manda capturar nunca vai ao ataque: ele iria se entregar (BUG-CAPTURADO-MORRE-NA-LUTA-AUTOMATICA)
  const noAtaque = emAtaque(state);
  const livres = militaresDoLado(state, lado, dados).filter((u) => u.fsm === 'ocioso' && !noAtaque.has(u.id) && posicaoDoMembro(ia.posicoes, u.id) === null && !ehAlvoDeCaptura(state, u, dados));
  const i = roteiro.ataques.findIndex((a, k) => {
    const ultimo = and.ultimoAtaque[k] ?? -1;
    const pode = a.repetir ? ultimo < 0 || tick - ultimo >= a.intervaloTicks : ultimo < 0;
    return pode && desde >= a.aPartirDoTick && livres.length >= a.homens;
  });
  if (i < 0) return { state, and };
  const alvo = alvoDoAtaque(state, livres, lado, dados);
  // sem predio inimigo (fase de luta: o jogador so tem tropa), o alvo e a tropa inimiga mais perto do grupo,
  // o attClosestUnit do KaM (KM_AIAttacks.pas, TKMAIAttackTarget)
  const tropa = alvo === null ? tropaMaisPerto(state, livres, lado, dados) : null;
  if (alvo === null && tropa === null) return { state, and };
  // K-IA-ATAQUE-EM-FORMACAO: juntam-se, avancam em formacao e so entao atacam
  const atual = partirParaOAtaque(state, livres.map((u) => u.id), alvo !== null ? { predio: alvo } : { unidade: tropa as string }, dados);
  const ultimoAtaque = [...and.ultimoAtaque];
  ultimoAtaque[i] = tick;
  return { state: atual, and: { ...and, ultimoAtaque } };
}

/**
 * Roda o roteiro do `lado`. Devolve `null` se o lado nao tem roteiro (a IA de sempre continua com o ataque
 * guloso); senao o estado novo, com o andamento gravado em `state.ia[lado].campanha`.
 */
export function rodarRoteiroDaIA(
  state: GameState, lado: number, ia: IADoLado, tick: number, dados: GameData,
  alvoDoAtaque: (s: GameState, grupo: readonly Unidade[], lado: number, d: GameData) => string | null,
): ResultadoDeSistema | null {
  const roteiro = roteiroDaIA(state, lado, dados);
  if (roteiro === null || state.fase === undefined) return null;
  const desde = tick - state.fase.inicio;
  let and = ia.campanha ?? andamentoInicial(roteiro);
  let atual = state;
  const events: GameEvent[] = [];
  const investida = andarAInvestida(atual, lado, roteiro, and, tick, dados, alvoDoAtaque);
  atual = investida.state; and = investida.and; events.push(...investida.events);
  const reforco = roteiro.reforco === undefined || and.investidaFinal === undefined ? roteiro.reforco : { ...roteiro.reforco, ...roteiro.investidaFinal };
  if (reforco !== undefined) ({ state: atual, and } = reforcar(atual, lado, atual.ia?.[String(lado)] ?? ia, reforco, and, tick, dados));
  const obras = porObras(atual, lado, roteiro, and, desde, tick, dados);
  atual = obras.state; and = obras.and; events.push(...obras.events);
  if (roteiro.ataques.length > 0) ({ state: atual, and } = atacar(atual, lado, ia, roteiro, and, desde, tick, dados, alvoDoAtaque));
  const iaAtual = atual.ia?.[String(lado)] ?? ia;
  return { state: { ...atual, ia: { ...atual.ia, [String(lado)]: { ...iaAtual, campanha: and } } }, events };
}
