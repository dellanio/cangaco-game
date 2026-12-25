/**
 * K-ENTREGA-CAMPANHA-PELA-INTERFACE (BUILD_PLAN.md, B7) — como se ganha e como se perde cada fase. Junta os jogadores automaticos
 * (`jogador-da-campanha.ts`, so tropa; `jogador-da-vila.ts`, vila e tropa) num lugar so: a prova sem tela da as ordens ao `step`, e
 * `tools/sertao/campanha.mjs` as transforma em gestos na pagina.
 */
import planos from './planos-da-campanha.json';
import type { Command } from '../../src/sim/commands';
import type { GameData } from '../../src/sim/data/types';
import type { GameState, Predio } from '../../src/sim/state';
import { LADO_DO_JOGADOR } from '../../src/sim/state';
import { tilesDaPorta } from '../../src/sim/estradas';
import { tileAndavel } from '../../src/sim/pathfinding';
import { predioNaVista } from '../../src/sim/nevoa';
import { CADA_TICKS, militares, ordensDoAtaque } from './jogador-da-campanha';
import { lembrancaNova, ordensDaVila } from './jogador-da-vila';
import type { Lembranca, PlanoDaVila } from './jogador-da-vila';

/** `robo`: so ordens de tropa; com `reune`, a tropa se junta uma vez naquele ponto antes do ataque, para quem vai a cavalo nao chegar sozinho. Senao, um
 *  plano de vila. */
type PlanoDeVencer = { readonly robo: 'ataque' | 'frente'; readonly reune?: readonly [number, number] } | PlanoDaVila;
/**
 * O jeito natural de perder a fase:
 *  - `parado`: ninguem da ordem nenhuma;
 *  - `ataque` / `frente`: a tropa inicial vai direto ao alvo;
 *  - `derrubar`: o jogador poe abaixo os proprios predios (a fase 1 nao tem ataque inimigo);
 *  - `contra`: a tropa derruba o predio que a fase manda poupar.
 */
type PlanoDePerder = { readonly como: 'parado' | 'ataque' | 'frente' } | { readonly como: 'derrubar' | 'contra'; readonly predios: readonly string[] };
export interface PlanoDaFase { readonly vencer: PlanoDeVencer; readonly perder: PlanoDePerder }

export const PLANOS = planos as unknown as Readonly<Record<string, PlanoDaFase>>;

export interface Estrategia {
  /** O que faria agora, sem se comprometer: a lembranca nao muda. */
  ensaiar(s: GameState): readonly Command[];
  /** As ordens deste passo. */
  ordens(s: GameState): readonly Command[];
  /** A tropa ja saiu de casa para o golpe final. */
  readonly saiu: boolean;
}

const predioDe = (s: GameState, lado: number, tipos: readonly string[]): Predio | undefined => {
  for (const tipo of tipos) for (const id of s.predios.ordem) { const p = s.predios.porId[id]; if (p !== undefined && p.lado === lado && p.tipo === tipo) return p; }
  return undefined;
};

function ordensContra(s: GameState, tipos: readonly string[], dados: GameData): Command[] {
  if (s.tick % CADA_TICKS !== 0) return [];
  const unidades = militares(s, dados, LADO_DO_JOGADOR).filter((u) => u.fsm === 'ocioso').map((u) => u.id);
  const alvo = s.predios.ordem.map((id) => s.predios.porId[id]).find((p) => p !== undefined && p.lado !== LADO_DO_JOGADOR && tipos.includes(p.tipo));
  if (unidades.length === 0 || alvo === undefined) return [];
  if (predioNaVista(s, alvo.id, dados)) return [{ type: 'AttackBuilding', unidades, predio: alvo.id }];
  const porta = tilesDaPorta(alvo, dados).find((t) => tileAndavel(s, t, 'livre', dados));
  return porta === undefined ? [] : [{ type: 'MoveUnits', unidades, destino: { gx: porta.gx, gy: porta.gy } }];
}

/** Ate que distancia do ponto de encontro a tropa conta como junta, e que parte dela basta. */
const JUNTA = { tiles: 9, parte: 0.85 } as const;

/** Todos ao ponto de encontro. `null`: ja se juntaram, ou o inimigo apareceu, e o ataque comeca. */
function ordensDoEncontro(s: GameState, [gx, gy]: readonly [number, number], dados: GameData): Command[] | null {
  if (s.tick % CADA_TICKS !== 0) return [];
  const tropa = militares(s, dados, LADO_DO_JOGADOR);
  const longe = (a: { readonly gx: number; readonly gy: number }, b: { readonly gx: number; readonly gy: number }): number => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy));
  const fora = tropa.filter((u) => longe(u, { gx, gy }) > JUNTA.tiles);
  const ameaca = militares(s, dados).some((e) => tropa.some((u) => longe(u, e) <= JUNTA.tiles));
  if (ameaca || fora.length <= tropa.length * (1 - JUNTA.parte)) return null;
  const parados = fora.filter((u) => u.fsm === 'ocioso').map((u) => u.id);
  return parados.length === 0 ? [] : [{ type: 'MoveUnits', unidades: parados, destino: { gx, gy } }];
}

function ordensDePerder(s: GameState, p: PlanoDePerder, dados: GameData): Command[] {
  if (p.como === 'parado') return [];
  if (p.como === 'ataque' || p.como === 'frente') return ordensDoAtaque(s, dados, p.como === 'ataque');
  if (p.como === 'contra') return ordensContra(s, p.predios, dados);
  if (p.como !== 'derrubar') return [];
  const meu = s.tick % CADA_TICKS === 0 ? predioDe(s, LADO_DO_JOGADOR, p.predios) : undefined;
  return meu === undefined ? [] : [{ type: 'DemolishBuilding', predio: meu.id }];
}

export function criarEstrategia(fase: string, quer: 'vencer' | 'perder', dados: GameData, plano: PlanoDaFase | undefined = PLANOS[fase]): Estrategia {
  if (plano === undefined) throw new Error(`estrategias: a fase ${fase} nao tem plano`);
  let lembra: Lembranca = lembrancaNova();
  const pensar = (s: GameState, l: Lembranca): readonly Command[] => {
    if (quer === 'perder') return ordensDePerder(s, plano.perder, dados);
    if ('robo' in plano.vencer && plano.vencer.reune !== undefined && !l.saiu) {
      const encontro = ordensDoEncontro(s, plano.vencer.reune, dados);
      if (encontro !== null) return encontro;
      l.saiu = true;
    }
    return 'robo' in plano.vencer ? ordensDoAtaque(s, dados, plano.vencer.robo === 'ataque') : ordensDaVila(s, dados, plano.vencer, l);
  };
  return {
    ensaiar: (s) => pensar(s, structuredClone(lembra)),
    ordens(s) {
      const nova = structuredClone(lembra);
      const cmds = pensar(s, nova);
      lembra = nova;
      return cmds;
    },
    get saiu() { return quer === 'vencer' && ('robo' in plano.vencer || lembra.saiu); },
  };
}
