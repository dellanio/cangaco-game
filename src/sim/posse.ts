/**
 * J-SAVE-LADO-DO-COMANDO (R2) — a posse: um lado so mexe no que e dele. TypeScript puro.
 *
 * `step` chama `verificarPosse` ANTES de despachar cada comando. O que e de outro lado vira um
 * `command-rejected` com `motivo: 'nao-e-seu'` e o estado nao muda; uma lista de unidades (ou de tiles) com
 * parte alheia segue sem a parte alheia, e so a lista que ficaria vazia por causa disso e recusada. O que nao
 * existe passa adiante: quem recusa "inexistente" continua sendo o aplicador, com o motivo dele.
 *
 * Os aplicadores nao conferem dono: moram atras desta porta (a IA, que chama alguns direto, so age no que e dela).
 */
import type { Command } from './commands';
import type { GameEvent, GameState } from './state';
import { chaveDeTile } from './estradas';
import { ladoDoTile } from './state';
import { grupoDeId } from './grupos';

export type ResultadoDaPosse =
  | { readonly ok: true; readonly comando: Command }
  | { readonly ok: false; readonly evento: GameEvent };

const recusado = (comando: Command, lado: number): ResultadoDaPosse => ({
  ok: false,
  evento: { type: 'command-rejected', command: 'nao-e-seu', comando: comando.type, lado, motivo: 'nao-e-seu' },
});

/** O comando que age sobre UM predio pelo id: o dono do predio e quem manda. */
const COMANDOS_DE_PREDIO = new Set<Command['type']>([
  'DemolishBuilding', 'EnqueueTraining', 'CancelTraining', 'SetBuildingPaused', 'SetBuildingMode',
  'SetProductionQuota', 'SetBuildingRepair', 'SetStorehouseAccept', 'SetTrade', 'TrainSoldier', 'HireMercenary',
]);

/**
 * As unidades da lista que sobram para `lado`: tira as que existem e sao de outro lado. Devolve `null` se a
 * lista tinha unidade alheia e NADA ficou (recusa); a mesma lista se nada saiu.
 */
function soAsProprias(
  state: GameState, unidades: readonly string[], lado: number,
): readonly string[] | null {
  const ficam = unidades.filter((id) => {
    const u = state.unidades.porId[id];
    return u === undefined || u.lado === lado;
  });
  if (ficam.length === unidades.length) return unidades;
  return ficam.length === 0 ? null : ficam;
}

/** Os tiles da lista que sobram para `lado`: tira os que tem rua/rocado de outro lado. */
function soOsProprios(
  state: GameState, tiles: readonly { readonly gx: number; readonly gy: number }[],
  lado: number, noMapa: (chave: string) => boolean,
): readonly { readonly gx: number; readonly gy: number }[] | null {
  const ficam = tiles.filter((t) => {
    const chave = chaveDeTile(t);
    return !noMapa(chave) || ladoDoTile(state, chave) === lado;
  });
  if (ficam.length === tiles.length) return tiles;
  return ficam.length === 0 ? null : ficam;
}

export function verificarPosse(state: GameState, comando: Command, lado: number): ResultadoDaPosse {
  if (COMANDOS_DE_PREDIO.has(comando.type)) {
    const predio = state.predios.porId[(comando as { readonly predio: string }).predio];
    return predio !== undefined && predio.lado !== lado ? recusado(comando, lado) : { ok: true, comando };
  }
  switch (comando.type) {
    case 'ConvertUnit': {
      const padre = state.unidades.porId[comando.padre];
      return padre !== undefined && padre.lado !== lado ? recusado(comando, lado) : { ok: true, comando };
    }
    // K-COMBATE-PARAR-DIVIDIR-JUNTAR: o bando inteiro tem um dono so
    case 'HaltGroup':
    case 'SplitGroup':
    case 'LinkGroups': {
      const grupos = comando.type === 'LinkGroups' ? [comando.de, comando.para] : [comando.grupo];
      const alheio = grupos.some((id) => (grupoDeId(state, id)?.lado ?? lado) !== lado);
      return alheio ? recusado(comando, lado) : { ok: true, comando };
    }
    case 'MoveUnits':
    case 'StormAttack':
    case 'FeedUnits':
    case 'AttackUnit':
    case 'AttackBuilding': {
      const proprias = soAsProprias(state, comando.unidades, lado);
      if (proprias === null) return recusado(comando, lado);
      return { ok: true, comando: proprias === comando.unidades ? comando : { ...comando, unidades: proprias } };
    }
    case 'DemolishRoad': {
      const proprios = soOsProprios(state, comando.tiles, lado, (c) => state.estradas[c] === true || state.estradasPlanejadas[c] === true);
      if (proprios === null) return recusado(comando, lado);
      return { ok: true, comando: proprios === comando.tiles ? comando : { ...comando, tiles: proprios } };
    }
    case 'UnplanField': {
      const proprios = soOsProprios(state, comando.tiles, lado, (c) => state.camposPlanejados[c] !== undefined);
      if (proprios === null) return recusado(comando, lado);
      return { ok: true, comando: proprios === comando.tiles ? comando : { ...comando, tiles: proprios } };
    }
    // PlaceBlueprint, PlaceRoad, PlowField e SetWareDistribution nao mexem no que e de outro: nascem com o lado
    // do autor (o aplicador recebe o lado)
    default:
      return { ok: true, comando };
  }
}
