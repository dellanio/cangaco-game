/**
 * K-COMBATE-GRUPO-PERMANENTE — os bandos militares: quem esta com quem, quem lidera, em quantas colunas.
 *
 * Todo militar ou contratado vivo esta em exatamente um bando, e todo membro existe. Aqui so se cuida de QUEM esta em
 * cada bando; o que o bando faz com a ordem e de `systems/grupos.ts`. Referencia: `TKMUnitGroup` do KaM
 * (`src/units/KM_UnitGroup.pas`, no `731a8a4`).
 *
 * `state.grupos` ausente: ninguem formou bando ainda (partida sem tropa, save antigo, estado montado a mao). O primeiro
 * passo com tropa forma os bandos por classe e proximidade, sempre do mesmo jeito.
 */
import { classeDaUnidade } from './condicao';
import { direcaoDe, naoLuta } from './combate';
import { tipoDeGrupo } from './ia';
import type { GameData } from './data/types';
import type { ClasseDeTropa, GameState, GrupoMilitar, GruposMilitares, Unidade } from './state';
import { colunasDaFormacao } from './systems/marcha';

/** A ordem das classes na batalha, da frente para tras (a cavalaria vai pelo flanco: `disposicao`). */
const DA_FRENTE_PARA_TRAS: readonly ClasseDeTropa[] = ['corpoACorpo', 'antiCavalo', 'montado', 'distancia', 'apoio'];

/** A classe de bando do tipo: a mesma da IA (`tipoDeGrupo`), e quem nao luta (o padre) no apoio. */
export function classeDeTropa(tipo: string, dados: GameData): ClasseDeTropa {
  return naoLuta(tipo, dados) ? 'apoio' : tipoDeGrupo(tipo, dados) ?? 'apoio';
}

type Ponto = { readonly gx: number; readonly gy: number };
/** O quadrado da distancia: basta para comparar, e e inteiro. */
const longe = (a: Ponto, b: Ponto): number => (a.gx - b.gx) * (a.gx - b.gx) + (a.gy - b.gy) * (a.gy - b.gy);
const noQuadrado = (a: Ponto, b: Ponto, raio: number): boolean => Math.abs(a.gx - b.gx) <= raio && Math.abs(a.gy - b.gy) <= raio;

const VAZIO: GruposMilitares = { lista: [], proximo: 1 };

/** O bando da unidade, ou `null`. */
export function grupoDaUnidade(state: GameState, id: string): GrupoMilitar | null {
  return state.grupos?.lista.find((g) => g.membros.includes(id)) ?? null;
}

export function grupoDeId(state: GameState, id: string): GrupoMilitar | null {
  return state.grupos?.lista.find((g) => g.id === id) ?? null;
}

/** Troca o bando de mesmo id. */
export function comGrupo(state: GameState, grupo: GrupoMilitar): GameState {
  const grupos = state.grupos ?? VAZIO;
  return { ...state, grupos: { ...grupos, lista: grupos.lista.map((g) => (g.id === grupo.id ? grupo : g)) } };
}

/** `g` com `membros`. Sem o lider, assume o mais perto de onde ele estava (KM_UnitGroup.pas:791-826; empate, o primeiro da
 *  lista). As colunas acompanham o tamanho, salvo as que alguem escolheu. */
export function comMembros(state: GameState, g: GrupoMilitar, membros: readonly string[], dados: GameData, lider?: Unidade): GrupoMilitar {
  let lista = membros;
  const antigo = g.membros[0];
  if (antigo !== undefined && lista[0] !== antigo) {
    const onde = lider ?? state.unidades.porId[antigo] ?? g.lugar;
    if (onde !== undefined) {
      let novo = 0;
      let menor = Number.POSITIVE_INFINITY;
      lista.forEach((id, i) => {
        const u = state.unidades.porId[id];
        const d = u === undefined ? Number.POSITIVE_INFINITY : longe(u, onde);
        if (d < menor) { menor = d; novo = i; }
      });
      if (novo > 0) lista = [lista[novo] as string, ...lista.filter((_, i) => i !== novo)];
    }
  }
  return { ...g, membros: lista, colunas: colunasDaFormacao(g.colunasFixas === true ? g.colunas : undefined, lista.length, dados) };
}

function novoGrupo(state: GameState, numero: number, membros: readonly string[], dados: GameData): GrupoMilitar {
  const lider = state.unidades.porId[membros[0] ?? ''] as Unidade;
  return {
    id: `g${numero}`, lado: lider.lado, classe: classeDeTropa(lider.tipo, dados), membros,
    colunas: colunasDaFormacao(undefined, membros.length, dados), direcao: direcaoDe(lider),
  };
}

/** O bando da mesma classe e lado do homem mais perto de `u`, no quadrado de `raioParaJuntar_tiles`; `null` se nenhum
 *  (`FindLinkUnit`, src/units/KM_UnitWarrior.pas:510-542). */
function bandoPerto(state: GameState, lista: readonly GrupoMilitar[], u: Unidade, dados: GameData): number | null {
  const classe = classeDeTropa(u.tipo, dados);
  const raio = dados.combate.grupo.raioParaJuntar_tiles;
  let menor = Number.POSITIVE_INFINITY;
  let achado: number | null = null;
  lista.forEach((g, i) => {
    if (g.lado !== u.lado || g.classe !== classe) return;
    for (const id of g.membros) {
      const o = state.unidades.porId[id];
      if (o === undefined || !noQuadrado(o, u, raio)) continue;
      const d = longe(o, u);
      if (d < menor) { menor = d; achado = i; }
    }
  });
  return achado;
}

export interface Organizacao {
  readonly state: GameState;
  /** Os bandos que ganharam ou perderam gente e devem refazer a fileira. */
  readonly refazer: readonly string[];
}

/**
 * Poe a casa em ordem: tira dos bandos quem morreu ou trocou de lado, elege lider, e da bando a quem nao tem.
 *
 * O soldado novo de um lado HUMANO entra no bando mais perto da classe dele, e o bando refaz a fileira
 * (`WarriorTrained`, KM_UnitGroup.pas:2455-2487). No KaM o soldado novo da IA abre um bando dele, e ela o distribui.
 * Quem fica sem bando no primeiro passo (save antigo) ou nasce junto (uma onda da fase) forma bando sem sair do lugar.
 */
export function organizarGrupos(state: GameState, antes: GameState, dados: GameData): Organizacao {
  const grupos = state.grupos ?? VAZIO;
  const comBando = new Set<string>();
  const lista: GrupoMilitar[] = [];
  const refazer = new Set<string>();
  let mudou = false;
  for (const g of grupos.lista) {
    const vivos = g.membros.filter((id) => state.unidades.porId[id]?.lado === g.lado);
    for (const id of vivos) comBando.add(id);
    if (vivos.length === g.membros.length) { lista.push(g); continue; }
    mudou = true;
    if (vivos.length === 0) continue;
    lista.push(comMembros(state, g, vivos, dados, antes.unidades.porId[g.membros[0] ?? '']));
    // K-COMBATE-RECOMPOSICAO: a baixa fecha o buraco. Quem nunca foi posto em formacao continua espalhado.
    if (g.lugar !== undefined || g.ordem !== undefined) refazer.add(g.id);
  }
  const jaExistiam = state.grupos === undefined ? 0 : lista.length;
  let { proximo } = grupos;
  for (const id of state.unidades.ordem) {
    if (comBando.has(id)) continue;
    const u = state.unidades.porId[id];
    if (u === undefined || classeDaUnidade(u.tipo, dados) !== 'militar') continue;
    mudou = true;
    // os da vez se juntam entre si; ao bando que ja existia, so o soldado de lado humano
    const humano = state.ladosHumanos.includes(u.lado);
    const candidatos = humano ? lista : lista.slice(jaExistiam);
    const perto = bandoPerto(state, candidatos, u, dados);
    if (perto === null) {
      lista.push(novoGrupo(state, proximo, [id], dados));
      proximo += 1;
      continue;
    }
    const i = humano ? perto : perto + jaExistiam;
    const g = lista[i] as GrupoMilitar;
    lista[i] = comMembros(state, g, [...g.membros, id], dados);
    if (i < jaExistiam) refazer.add(g.id);
  }
  if (!mudou) return { state, refazer: [] };
  return { state: { ...state, grupos: { ...grupos, lista, proximo } }, refazer: [...refazer] };
}

/** Os bandos de quem ja esta em campo, antes da primeira ordem (e na migracao de um save antigo). */
export function comGruposFormados(state: GameState, dados: GameData): GameState {
  return state.grupos === undefined ? organizarGrupos(state, state, dados).state : state;
}

/**
 * Os bandos que recebem a ordem dada a `ids`: um por classe, da frente para tras. Escolhidos que ja sao um bando inteiro o
 * conservam, com o lider e as fileiras; os outros formam bando novo, na ordem da lista, e quem sobra fica no antigo.
 */
export function reunir(state: GameState, ids: readonly string[], dados: GameData): { readonly state: GameState; readonly grupos: readonly GrupoMilitar[] } {
  const base = comGruposFormados(state, dados);
  const porClasse = new Map<ClasseDeTropa, string[]>();
  for (const id of new Set(ids)) {
    const u = base.unidades.porId[id];
    if (u === undefined) continue;
    const classe = classeDeTropa(u.tipo, dados);
    const lista = porClasse.get(classe);
    if (lista === undefined) porClasse.set(classe, [id]);
    else lista.push(id);
  }
  let { lista, proximo } = base.grupos ?? VAZIO;
  const escolhidos: GrupoMilitar[] = [];
  for (const classe of DA_FRENTE_PARA_TRAS) {
    const homens = porClasse.get(classe);
    if (homens === undefined) continue;
    const quem = new Set(homens);
    const inteiro = lista.find((g) => g.membros.length === quem.size && g.membros.every((id) => quem.has(id)));
    if (inteiro !== undefined) { escolhidos.push(inteiro); continue; }
    const grupo = novoGrupo(base, proximo, homens, dados);
    proximo += 1;
    lista = [...lista.flatMap((g) => {
      const ficam = g.membros.filter((id) => !quem.has(id));
      if (ficam.length === g.membros.length) return [g];
      return ficam.length === 0 ? [] : [comMembros(base, g, ficam, dados)];
    }), grupo];
    escolhidos.push(grupo);
  }
  if (escolhidos.length === 0) return { state: base, grupos: [] };
  return { state: { ...base, grupos: { ...base.grupos, lista, proximo } }, grupos: escolhidos };
}

/** O deslocamento do lider de cada bando na formacao conjunta: colunas para a direita e fileiras para tras. Os de frente
 *  em cima, um atras do outro, atiradores e apoio depois, e a cavalaria no flanco direito, na linha da frente. */
export function disposicao(grupos: readonly GrupoMilitar[]): { readonly aDireita: number; readonly atras: number }[] {
  const aPe = grupos.filter((g) => g.classe !== 'montado');
  const largura = Math.max(0, ...aPe.map((g) => Math.min(g.colunas, g.membros.length)));
  let atras = 0;
  let aDireita = Math.ceil((largura - 1) / 2) + 2;
  return grupos.map((g) => {
    const colunas = Math.min(g.colunas, g.membros.length);
    if (g.classe === 'montado' && aPe.length > 0) {
      const lider = aDireita + Math.floor((colunas - 1) / 2);
      aDireita = lider + Math.ceil((colunas - 1) / 2) + 2;
      return { aDireita: lider, atras: 0 };
    }
    const aqui = atras;
    atras += Math.ceil(g.membros.length / g.colunas);
    return { aDireita: 0, atras: aqui };
  });
}
