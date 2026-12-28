// O que a luta fez neste passo, lido de dois estados seguidos: cada evento da simulacao uma vez, com o lugar, o rumo e o
// resultado. Puro: quem decide acerto, dano e morte e a regra; aqui so se conta.
import { gameData } from '../../../sim/data';
import { caixaDeTipo } from '../../../sim/footprint';
import { posicaoDaUnidade } from '../../../sim/selectors';
import type { GameState, Projetil } from '../../../sim/state';
import type { VisaoLocal } from '../ponte/visao-local';

export type Resultado = 'disparo' | 'acerto' | 'erro' | 'chao' | 'casa' | 'conversao';
export interface Golpe {
  readonly tipo: Resultado;
  /** `corpo` = arma de mao; senao o id do projetil. */
  readonly arma: string;
  /** Quem deu: unidade ou torre. */
  readonly de: string;
  /** Quem levou: unidade ou predio. */
  readonly alvo: string | null;
  /** Onde aconteceu, em celulas (o centro da celula em ,5). */
  readonly x: number; readonly z: number;
  /** O rumo do golpe, de quem deu para quem levou: vetor unitario, ou zero. */
  readonly dx: number; readonly dz: number;
  /** Fogo do proprio lado. */
  readonly amigo: boolean;
  matou: boolean;
}

/** A marca que cada arma deixa em quem ela acerta. `jeito`: como quem bateu segura a arma; `null` se ele ja saiu da vista. */
export function marcaDoGolpe(arma: string, jeito: string | null): 'talho' | 'estocada' | 'pancada' | 'pedrada' {
  if (arma === 'corpo') return jeito === 'haste' ? 'estocada' : 'talho';
  return arma === 'virote' ? 'pancada' : 'pedrada';
}

interface Ponto { readonly x: number; readonly z: number }

/** A boca do bacamarte na mira, vista de quem atira: quanto para a direita dele, para cima e para a frente. O teste a confere no esqueleto. */
const BOCA = { direita: 0.12, alto: 0.66, frente: 0.585 } as const;
/** O lugar da boca do cano de quem esta em (x, z) e atira no rumo (dx, dz). */
export function bocaDoCano(x: number, z: number, dx: number, dz: number): { readonly x: number; readonly alto: number; readonly z: number } {
  return { x: x + dx * BOCA.frente - dz * BOCA.direita, alto: BOCA.alto, z: z + dz * BOCA.frente + dx * BOCA.direita };
}

function ondeEsta(id: string, agora: GameState, antes: GameState): Ponto | null {
  const estado = agora.unidades.porId[id] !== undefined ? agora : antes;
  const u = estado.unidades.porId[id];
  if (u !== undefined) { const p = posicaoDaUnidade(estado, u); return { x: p.gx + 0.5, z: p.gy + 0.5 }; }
  const p = agora.predios.porId[id] ?? antes.predios.porId[id];
  const c = p === undefined ? null : caixaDeTipo(p.tipo, p.gx, p.gy, gameData);
  return c === null ? null : { x: (c.x0 + c.x1) / 2, z: (c.y0 + c.y1) / 2 };
}
const ladoDe = (id: string, agora: GameState, antes: GameState): number | undefined =>
  (agora.unidades.porId[id] ?? antes.unidades.porId[id] ?? agora.predios.porId[id] ?? antes.predios.porId[id])?.lado;

function golpe(tipo: Resultado, arma: string, de: string, alvo: string | null, onde: Ponto, origem: Ponto | null, amigo: boolean, matou = false): Golpe {
  const [vx, vz] = origem === null ? [0, 0] : [onde.x - origem.x, onde.z - origem.z];
  const d = Math.hypot(vx, vz) || 1;
  return { tipo, arma, de, alvo, x: onde.x, z: onde.z, dx: vx / d, dz: vz / d, amigo, matou };
}

/** Onde o projetil cai: a pedra da torre segue quem ela persegue (`src/sim/systems/projeteis.ts`). */
export function ondeCai(p: Projetil, estado: GameState): Ponto {
  const u = p.alvoUnidade === undefined ? undefined : estado.unidades.porId[p.alvoUnidade];
  const t = u ?? p.alvoTile;
  return { x: t.gx + 0.5, z: t.gy + 0.5 };
}

export function lerGolpes(antes: GameState, agora: GameState): Golpe[] {
  const golpes: Golpe[] = [];
  const chegam = (antes.projeteis ?? []).filter((p) => p.restantes <= 1);
  /** O projetil que chegou agora e e deste golpe: a chegada vem antes da luta de mao no passo, e na ordem da lista. */
  const tirar = (serve: (p: Projetil) => boolean): Projetil | null => {
    const i = chegam.findIndex(serve);
    return i < 0 ? null : chegam.splice(i, 1)[0]!;
  };
  for (const e of agora.events) {
    if (e.type === 'unit-struck') {
      // o tiro acerta quem estava na celula no comeco do passo: a facada do mesmo homem noutro lugar nao e a flecha dele
      const levou = antes.unidades.porId[e.alvo];
      const p = tirar((q) => q.alvoUnidade === undefined && q.de.id === e.atacante && q.alvoTile.gx === levou?.gx && q.alvoTile.gy === levou.gy);
      const onde = ondeEsta(e.alvo, agora, antes);
      if (onde === null) continue;
      const lado = p?.de.lado ?? ladoDe(e.atacante, agora, antes);
      golpes.push(golpe(e.acertou ? 'acerto' : 'erro', p?.projetil ?? 'corpo', e.atacante, e.alvo, onde,
        p === null ? ondeEsta(e.atacante, agora, antes) : { x: p.origem.gx + 0.5, z: p.origem.gy + 0.5 }, lado === ladoDe(e.alvo, agora, antes)));
    } else if (e.type === 'unit-killed') {
      let dado: Golpe | null = null;
      for (const g of golpes) if (g.alvo === e.unidade && g.tipo === 'acerto') dado = g;
      if (dado !== null) { dado.matou = true; continue; }
      // a pedra da torre mata sem `unit-struck`
      const p = tirar((q) => q.predio === e.por);
      const onde = ondeEsta(e.unidade, agora, antes);
      if (p === null || onde === null) continue;
      golpes.push(golpe('acerto', p.projetil, e.por, e.unidade, onde, ondeEsta(e.por, agora, antes), p.de.lado === e.lado, true));
    } else if (e.type === 'projectile-fired') {
      const onde = ondeEsta(e.de, agora, antes);
      if (onde === null) continue;
      golpes.push({ ...golpe('disparo', e.projetil, e.de, null, { x: e.alvo.gx + 0.5, z: e.alvo.gy + 0.5 }, onde, false), x: onde.x, z: onde.z });
    } else if (e.type === 'building-attacked') {
      const [de, casa] = [ondeEsta(e.unidade, agora, antes), agora.predios.porId[e.predio] ?? antes.predios.porId[e.predio]];
      const c = casa === undefined ? null : caixaDeTipo(casa.tipo, casa.gx, casa.gy, gameData);
      if (de === null || c === null) continue;
      // o ponto da parede mais perto de quem bate
      const parede = { x: Math.min(c.x1 - 0.1, Math.max(c.x0 + 0.1, de.x)), z: Math.min(c.y1 - 0.1, Math.max(c.y0 + 0.1, de.z)) };
      golpes.push(golpe('casa', 'corpo', e.unidade, e.predio, parede, de, false));
    } else if (e.type === 'unit-converted') {
      const onde = ondeEsta(e.unidade, agora, antes);
      if (onde !== null) golpes.push(golpe('conversao', 'reza', e.padre, e.unidade, onde, ondeEsta(e.padre, agora, antes), false));
    }
  }
  for (const p of chegam) golpes.push(golpe('chao', p.projetil, p.de.id, null, ondeCai(p, agora), { x: p.origem.gx + 0.5, z: p.origem.gy + 0.5 }, false));
  return golpes;
}

/** So o que o lado da pagina ve: o disparo pede ver quem atira; o resto, o lugar. Efeito nenhum denuncia quem esta no escuro. */
export function golpesAVista(golpes: readonly Golpe[], visao: Pick<VisaoLocal, 'vejo' | 'unidade' | 'predio'>): Golpe[] {
  return golpes.filter((g) => (g.tipo === 'disparo' ? visao.unidade(g.de) || visao.predio(g.de) : visao.vejo(g.x, g.z)));
}
