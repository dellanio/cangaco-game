/**
 * J-TERRENO-MAPAS-PARA-QUATRO — os mapas de escaramuca para 3 e 4 vilas (`data/salas/<id>.json`, emitidos por
 * `tools/gerar-mapas-de-sala.mjs`). Cada um declara `maxJogadores` (R2) e o tile do armazem de cada vila (`inicios`); a vila
 * em si e o molde de `data/escaramuca.json`, deslocado para a ancora (ver `criarPartidaDeSala` em `cenario.ts`).
 *
 * `dadosDaSala`: o `GameData` com o mapa da sala no lugar do `sertao-128` e sem a vila do jogo livre, como o `dadosDaFase` da
 * campanha. A pagina de uma sala troca o `gameData` UMA vez, antes do `main.ts` (`usarDadosDaFase`, com o id do mapa); o juiz
 * do servidor passa estes dados direto, sem trocar o global.
 */
import quatroCantos from '../../data/salas/quatro-cantos.json';
import triangulo from '../../data/salas/triangulo.json';
import { deepFreeze } from './freeze';
import { loadGameData } from './data/loader';
import { rawGameData } from './data/raw';
import type { RawGameData } from './data/raw';
import type { GameData } from './data/types';

export interface InicioDeVila {
  readonly lado: number;
  /** O tile do armazem da vila: a ancora do molde da escaramuca. */
  readonly gx: number;
  readonly gy: number;
}

export interface MapaDeSala {
  readonly id: string;
  readonly nome: string;
  readonly maxJogadores: number;
  readonly inicios: readonly InicioDeVila[];
  readonly mapa: {
    readonly largura: number;
    readonly altura: number;
    readonly legenda: Readonly<Record<string, string>>;
    readonly linhas: readonly string[];
    readonly recursos: Readonly<Record<string, readonly (readonly [number, number])[]>>;
  };
}

/** Os mapas de sala, na ordem em que o saguao os oferece. */
export const MAPAS_DE_SALA: readonly MapaDeSala[] = [quatroCantos, triangulo] as unknown as readonly MapaDeSala[];

export function mapaDeSala(id: string): MapaDeSala | undefined {
  return MAPAS_DE_SALA.find((m) => m.id === id);
}

/** A sim com o mapa da sala `id` no lugar do `sertao-128`, e sem a vila inicial do jogo livre. Congelado, como o `gameData`. */
export function dadosDaSala(id: string, raw: RawGameData = rawGameData): GameData {
  const sala = mapaDeSala(id);
  if (sala === undefined) throw new Error(`dadosDaSala: '${id}' nao e mapa de sala`);
  const { largura, altura } = sala.mapa;
  const mapa = { ...raw.mapa, id: sala.id, largura, altura, linhas: sala.mapa.linhas, recursos: sala.mapa.recursos };
  const economy = { ...raw.economy, estadoInicial: { ...raw.economy.estadoInicial, predios: [], unidades: {} } };
  const terrain = { ...raw.terrain, mapaPadrao: { largura, altura } };
  return deepFreeze(loadGameData({ ...raw, terrain, mapa, economy } as unknown as RawGameData));
}
