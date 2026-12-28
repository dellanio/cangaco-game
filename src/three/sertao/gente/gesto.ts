// O que cada pessoa esta fazendo, lido do estado: que clipe, que ritmo, para onde olha, onde pisa e o que leva. Puro: nada aqui
// decide regra nem guarda memoria.
import gestos from '../../../../data/gesto-do-trabalho.json';
import { colheitaNasMaos, tileDoNivelamento } from '../../../render/gesto-do-trabalho';
import { gameData } from '../../../sim/data';
import { caixaDeTipo } from '../../../sim/footprint';
import { ehADistancia } from '../../../sim/combate';
import { predioDoOcupante } from '../../../sim/ocupacao';
import { posicaoDaUnidade } from '../../../sim/selectors';
import type { GameState, Tarefa, Unidade } from '../../../sim/state';

export interface Gesto {
  /** O trabalho ou a luta deste instante; `null` = parado ou andando, conforme o chao que correu. */
  readonly clipe: string | null;
  /** Ticks que faltam para o golpe pegar, quando a luta tem cadencia. */
  readonly recarga: number | null;
  /** Celulas, com o centro da celula em ,5. */
  readonly x: number; readonly z: number;
  /** Para onde olhar quando parado; `null` = manter. */
  readonly giro: number | null;
  readonly carga: string | null;
  readonly ferramenta: boolean;
}

const LUTA: ReadonlySet<string> = new Set(['lutando', 'atirando', 'atacando']);
const BATE: ReadonlySet<string> = new Set(['stonemason', 'woodcutter', 'miner']);
const DO_OBREIRO: Readonly<Record<string, string>> = { construir: 'martelar', reparar: 'martelar', 'assentar-estrada': 'bater', arar: 'cavar' };
/** A que distancia do tronco ou da pedreira a pessoa para, em celulas. */
const DO_ALVO = 0.46;

const olhar = (dx: number, dz: number): number | null => (dx === 0 && dz === 0 ? null : Math.atan2(dx, dz));
/** 0 = norte, no sentido horario ate 7: o giro da malha, que nasce olhando para o sul. */
export const giroDaDirecao = (d: number): number => Math.PI - (d * Math.PI) / 4;

function alvoDaTarefa(estado: GameState, t: Tarefa | undefined): { readonly x: number; readonly z: number } | null {
  if (t === undefined) return null;
  if ('origemTile' in t && t.origemTile !== undefined) return { x: t.origemTile.gx + 0.5, z: t.origemTile.gy + 0.5 };
  if ('destinoTile' in t && t.destinoTile !== undefined) return { x: t.destinoTile.gx + 0.5, z: t.destinoTile.gy + 0.5 };
  if ('destino' in t) {
    const p = estado.predios.porId[t.destino];
    const c = p === undefined ? null : caixaDeTipo(p.tipo, p.gx, p.gy, gameData);
    if (c !== null) return { x: (c.x0 + c.x1) / 2, z: (c.y0 + c.y1) / 2 };
  }
  return null;
}

/**
 * Quem atira olha para o alvo de verdade, e nao para a mais perto das oito direcoes da regra, que nao o vira a cada tiro.
 * Alvo no escuro nao vira ninguem: o corpo de quem se ve nao denuncia quem nao se ve.
 */
function giroDaMira(estado: GameState, u: Unidade, vejo: (id: string) => boolean): number | null {
  const id = u.fsm === 'atirando' ? u.fsmData.alvoUnidade : undefined;
  const alvo = id === undefined || !vejo(id) ? undefined : estado.unidades.porId[id];
  return alvo === undefined ? null : olhar(alvo.gx - u.gx, alvo.gy - u.gy);
}

/** `vejo`: se o lado da pagina enxerga a unidade. */
export function gestoDaUnidade(estado: GameState, u: Unidade, militar: boolean, vejo: (id: string) => boolean): Gesto {
  const p = posicaoDaUnidade(estado, u);
  const x = p.gx + 0.5; const z = p.gy + 0.5;
  if (militar) {
    const naLuta = LUTA.has(u.fsm);
    const reza = u.fsm === 'convertendo';
    return {
      clipe: naLuta ? 'atacar' : reza ? 'converter' : null, x, z,
      recarga: naLuta ? u.fsmData.recarga ?? gameData.combate.ticksCadenciaDeAtaque : null,
      giro: giroDaMira(estado, u, vejo) ?? giroDaDirecao(u.direcao ?? 4), carga: null, ferramenta: true,
    };
  }
  const tarefa = u.fsmData.tarefa === undefined ? undefined : estado.jobs.tarefas.porId[u.fsmData.tarefa];
  const carga = u.fsmData.carga ?? colheitaNasMaos(estado, u, gestos);
  const parado: Gesto = { clipe: null, recarga: null, x, z, giro: null, carga, ferramenta: carga === null && u.tipo !== 'serf' };
  if (u.tipo === 'laborer' && u.fsm === 'nivelando') {
    const t = tileDoNivelamento(estado, u, (tipo, gx, gy) => caixaDeTipo(tipo, gx, gy, gameData));
    if (t !== null) return { ...parado, clipe: 'cavar', x: t.gx + 0.5, z: t.gy + 0.5 };
  }
  if (u.tipo === 'laborer' && u.fsm === 'martelando') {
    const alvo = alvoDaTarefa(estado, tarefa);
    if (alvo === null) return { ...parado, clipe: 'martelar' };
    const dx = alvo.x - x; const dz = alvo.z - z; const d = Math.hypot(dx, dz) || 1;
    const clipe = DO_OBREIRO[tarefa?.tipo ?? ''] ?? 'martelar';
    const passo = clipe === 'martelar' ? Math.min(0.2, d) : 0;
    return { ...parado, clipe, x: x + (dx / d) * passo, z: z + (dz / d) * passo, giro: olhar(dx, dz) };
  }
  if (u.fsm === 'colhendo' || u.fsm === 'semeando') {
    const plantio = u.fsm === 'semeando' ? predioDoOcupante(estado, u.id)?.producao?.plantio?.tile : undefined;
    const alvo = plantio !== undefined ? { x: plantio.gx + 0.5, z: plantio.gy + 0.5 } : alvoDaTarefa(estado, tarefa);
    const clipe = u.fsm === 'semeando' ? (u.tipo === 'woodcutter' ? 'cavar' : 'semear') : u.tipo === 'fisherman' ? 'pescar' : BATE.has(u.tipo) ? 'bater' : 'colher';
    if (alvo === null) return { ...parado, clipe };
    const dx = alvo.x - x; const dz = alvo.z - z; const d = Math.hypot(dx, dz);
    // o roceiro entra no rocado; o lenhador e o pedreiro param ao alcance do cabo; o pescador nao pisa na agua
    const passo = u.tipo === 'fisherman' ? 0 : BATE.has(u.tipo) ? Math.max(0, d - DO_ALVO) : d;
    return { ...parado, clipe, x: d === 0 ? x : x + (dx / d) * passo, z: d === 0 ? z : z + (dz / d) * passo, giro: olhar(dx, dz), ferramenta: clipe !== 'semear' && clipe !== 'colher' };
  }
  return parado;
}

export const atiraDeLonge = (tipo: string): boolean => ehADistancia(tipo, gameData);
