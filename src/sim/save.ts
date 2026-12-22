import type { Colecao, GameState } from './state';
import { LADO_DO_JOGADOR } from './state';
import type { GameData } from './data/types';
import { gameData } from './data';
import { comGruposFormados } from './grupos';

/**
 * F23 — save e load.
 *
 * O save e TEXTO, e nao objeto: e assim que ele vai para o disco, para o
 * `localStorage` ou para um anexo de relato de bug, e e a viagem pelo texto que
 * o aceite precisa provar. Quem chama recebe uma string e devolve uma string.
 *
 * O que ele guarda alem do estado, e por que:
 *
 * - `versao`: formato do envelope. Um save de formato antigo tem de ser recusado
 *   com nome, nao lido pela metade.
 * - `mapa` e `hashDoMapa`: o terreno NAO esta no `GameState` (contrato da F-T1) —
 *   ele vive em `GameData`, vindo de `data/maps/<id>.json`. Carregar um save
 *   sobre outro mapa, ou sobre o mesmo mapa com o arquivo editado, tem de falhar
 *   AQUI. O modo de falha caro e o outro: a partida abre, parece certa, e
 *   diverge 300 ticks depois quando um serf pisa no tile que mudou.
 *
 * O que ele NAO guarda: nada de `data/`. Custo, receita e duracao sao do dado
 * publicado, e um save que os congelasse viraria um segundo lugar onde os
 * numeros moram — exatamente o que a invariante 3 proibe.
 */
/**
 * Historico da versao:
 *  - 1: F23. O `GameState` da epoca.
 *  - 2: F18g. `GameState.pedraNoCanteiro` nasceu, `TarefaAssentarEstrada` perdeu
 *    `mercadoria`/`origem` e nasceu `TarefaPedraParaCanteiro`. Um save da versao
 *    1 carregado aqui teria `pedraNoCanteiro === undefined` (e tarefas de assentar
 *    com campos que ninguem le mais); `carregar` nao confere a forma do estado,
 *    entao a versao e o unico portao. Base instalada na epoca: zero (a F23b, que
 *    grava save em disco, ainda nao existia), por isso subir o numero bastou e
 *    nao houve ramo de migracao.
 * - 3: F-CERCO-a1. `Predio.lado` e `Unidade.lado` nasceram, obrigatorios. Um save
 *    da versao 2 teria `lado === undefined` em tudo, e a F-CERCO-a2 leria "sem
 *    dono" como "inimigo de ninguem". A base instalada ja existe (F23b salva pela
 *    tela), entao a versao 2 NAO e recusada: `migrarDaVersao2` poe o lado do
 *    jogador em todo predio e toda unidade (decisao do operador, 2026-09-28 — recusa
 *    com mensagem e para dado corrompido, nao para versao anterior do proprio jogo).
 *    A versao 1 continua recusada: e anterior a F23b, nao ha save dela em disco.
 * - 4: F-CERCO-b. `PredioCompleto.reparo` nasceu, obrigatorio e desligado. A versao 3
 *    e migrada (`migrarDaVersao3`: `reparo: false` em todo completo), e a 2 passa
 *    pela 3 antes — cada migracao conhece so a versao seguinte.
 * - 5: J-SAVE-LADO-DO-COMANDO. `GameState.ladosHumanos` nasceu, obrigatorio (os lados que um humano controla;
 *    a nevoa calcula visao por lado), e `donoDoTile` (opcional: ausente = do jogador). A versao 4 e migrada
 *    (`migrarDaVersao4`: `ladosHumanos: [LADO_DO_JOGADOR]`; rua e rocado ficam sem dono = do jogador), e a 3 e a 2
 *    passam pela 4 antes.
 * - 6: K-COMBATE-GRUPO-PERMANENTE. `GameState.grupos` nasceu (os bandos militares). Um save da versao 5 e migrado: os
 *    bandos nascem da tropa que ele tem, por classe e proximidade (`comGruposFormados`), sempre do mesmo jeito.
 */
export const VERSAO_DO_SAVE = 6;

export interface Save {
  readonly versao: number;
  /** id do mapa da partida (`GameData.mapa.id`). */
  readonly mapa: string;
  /** `GameData.mapa.hash`, calculado no carregamento do dado. */
  readonly hashDoMapa: string;
  readonly estado: GameState;
}

/** Monta o envelope e serializa. O estado ja e serializavel por invariante. */
export function salvar(estado: GameState, dados: GameData = gameData): string {
  const save: Save = {
    versao: VERSAO_DO_SAVE,
    mapa: dados.mapa.id,
    hashDoMapa: dados.mapa.hash,
    estado,
  };
  return JSON.stringify(save);
}

function recusar(motivo: string): never {
  throw new Error(`carregar: ${motivo}`);
}

/**
 * Le o texto e devolve o estado, ou joga. Toda recusa acontece antes de o estado
 * sair daqui: quem chamou ou tem uma partida valida, ou tem um erro com o motivo
 * escrito — nunca um estado meio carregado.
 */
export function carregar(texto: string, dados: GameData = gameData): GameState {
  let cru: unknown;
  try {
    cru = JSON.parse(texto);
  } catch {
    return recusar('o save nao e JSON valido');
  }
  if (typeof cru !== 'object' || cru === null || Array.isArray(cru)) {
    return recusar('o save nao e um objeto');
  }
  const save = cru as Partial<Record<keyof Save, unknown>>;

  const migrar = MIGRACOES[String(save.versao)];
  if (save.versao !== VERSAO_DO_SAVE && migrar === undefined) {
    return recusar(`o save e da versao ${String(save.versao)}, e esta build le a versao ${VERSAO_DO_SAVE}`);
  }
  if (save.mapa !== dados.mapa.id) {
    return recusar(`o save e do mapa '${String(save.mapa)}' e a partida usa '${dados.mapa.id}'`);
  }
  if (save.hashDoMapa !== dados.mapa.hash) {
    return recusar(
      `o mapa '${dados.mapa.id}' mudou desde o save (hash ${String(save.hashDoMapa)}, agora ${dados.mapa.hash})`,
    );
  }
  const estado = save.estado;
  if (typeof estado !== 'object' || estado === null || Array.isArray(estado)) {
    return recusar('o save nao tem estado');
  }
  if (typeof (estado as { tick?: unknown }).tick !== 'number') {
    return recusar('o estado do save nao tem tick');
  }
  return migrar === undefined ? (estado as GameState) : comGruposFormados(migrar(estado as GameState), dados);
}

/** Versao 2 -> 3: todo predio e toda unidade de uma partida anterior ao `lado` eram
 *  do jogador — nao existia outro lado. So preenche quem nao tem o campo. */
function migrarDaVersao2(estado: GameState): GameState {
  const comLado = <T extends { readonly lado: number }>(c: Colecao<T>): Colecao<T> => ({
    ...c,
    // copia chave a chave, na ordem em que o save gravou: nada entra nem sai
    porId: Object.fromEntries(Object.entries(c.porId).map(([id, item]) => {
      const { lado = LADO_DO_JOGADOR, ...resto } = item as Omit<T, 'lado'> & { readonly lado?: number };
      // `id, lado` primeiro, a ordem de quem cria: o save migrado sai byte a byte igual
      return [id, { id, lado, ...resto } as unknown as T];
    })),
  });
  return { ...estado, predios: comLado(estado.predios), unidades: comLado(estado.unidades) };
}

/** Versao 3 -> 4 (F-CERCO-b): o reparo nasce desligado, e numa partida anterior a ele
 *  nenhum predio o tinha ligado. So o COMPLETO ganha o campo — obra nao tem reparo. O
 *  campo entra por ultimo, a ordem de `completarObra`: o save migrado sai byte a byte
 *  igual ao de uma partida nova. */
function migrarDaVersao3(estado: GameState): GameState {
  const porId = Object.fromEntries(Object.entries(estado.predios.porId).map(([id, p]) => {
    if (p.estado !== 'completo' || 'reparo' in p) return [id, p];
    return [id, { ...(p as Omit<typeof p, 'reparo'>), reparo: false }];
  }));
  return { ...estado, predios: { ...estado.predios, porId } };
}

/** Versao antiga que ainda se le, e o passo que a traz para `VERSAO_DO_SAVE`. A 2 passa
 *  pela 3: cada migracao conhece so a versao seguinte. */
/** 4 -> 5 (J-SAVE-LADO-DO-COMANDO): o solo tem um lado humano, o do jogador. */
function migrarDaVersao4(estado: GameState): GameState {
  return { ...estado, ladosHumanos: [LADO_DO_JOGADOR] };
}

const MIGRACOES: Readonly<Record<string, (estado: GameState) => GameState>> = {
  '2': (estado) => migrarDaVersao4(migrarDaVersao3(migrarDaVersao2(estado))),
  '3': (estado) => migrarDaVersao4(migrarDaVersao3(estado)),
  '4': migrarDaVersao4,
  // 5 -> 6 (K-COMBATE-GRUPO-PERMANENTE): so faltam os bandos, que `carregar` forma depois de toda migracao
  '5': (estado) => estado,
};
