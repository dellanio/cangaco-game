// A marcacao no chao: a rua e a roca que o jogador mandou fazer e que ninguem fez ainda. Sem ela o pedido some da tela ate o
// obreiro chegar, e o jogador pede de novo. A rua e o risco de cal nas beiras; a roca, os sulcos, deitados no milho e em pe na cana.
import type { IUniform, Scene } from 'three';
import { estagiosDaRuaEmObra } from '../../../render/rua-em-obra';
import { gameData } from '../../../sim/data';
import type { GameState } from '../../../sim/state';
import type { Ambiente } from '../materia/ambiente';
import { MARCA, Marcas } from '../materia/marcas';
import type { VisaoLocal } from '../ponte/visao-local';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';

const TETO = 1600;
/** A janela anda em degraus: a camera pode passear sem refazer a lista a cada quadro. */
const DEGRAU = 6;
const CAL = [0.86, 0.80, 0.66] as const;
const VIZINHOS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]] as const;
const AVANCO = { marcado: 0, pedras: 0.25, 'obra-1': 0.6, 'obra-2': 0.9 } as const;

export interface Plano {
  readonly gx: number; readonly gz: number; readonly tipo: 'rua' | 'roca';
  /** Beiras que levam o risco: norte 1, leste 2, sul 4, oeste 8. */
  readonly beiras: number;
  /** Na rua, quanto da calha ja foi feito; na roca, 1 para os sulcos em pe. */
  readonly jeito: number;
}

/** O que a tela marca agora: so o que o lado conhece. Puro. */
export function planosNoChao(estado: GameState, visao: Pick<VisaoLocal, 'conhecido' | 'estradas'>): Plano[] {
  const { estradasPlanejadas, camposPlanejados } = visao.conhecido.planos(estado);
  const lista: Plano[] = [];
  const ruas = Object.keys(estradasPlanejadas);
  const estagios = ruas.length === 0 ? {} : estagiosDaRuaEmObra(estado, gameData.construcao.ticksAssentarEstradaPorTile);
  for (const chave of ruas) {
    const [gx, gz] = chave.split(',').map(Number) as [number, number];
    let beiras = 0;
    for (const [dx, dz, bit] of VIZINHOS) { const v = `${gx + dx},${gz + dz}`; if (!(v in estradasPlanejadas) && !(v in visao.estradas)) beiras |= bit; }
    lista.push({ gx, gz, tipo: 'rua', beiras, jeito: AVANCO[estagios[chave] ?? 'marcado'] });
  }
  for (const [chave, cultura] of Object.entries(camposPlanejados)) {
    const [gx, gz] = chave.split(',').map(Number) as [number, number];
    let beiras = 0;
    for (const [dx, dz, bit] of VIZINHOS) if (camposPlanejados[`${gx + dx},${gz + dz}`] !== cultura) beiras |= bit;
    lista.push({ gx, gz, tipo: 'roca', beiras, jeito: cultura === 'corn' ? 0 : 1 });
  }
  return lista;
}

export interface Planos {
  /** Marcacoes na placa agora, para teste e diagnostico. */
  readonly quantos: number;
  sincronizar(estado: GameState, visao: VisaoLocal): void;
  enquadrar(v: Vista): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarPlanos(cena: Scene, a: Ambiente, fracao: IUniform<number>): Planos {
  const marcas = new Marcas(cena, a, fracao, TETO, 1, 1, false);
  let lista: Plano[] = [];
  let [x0, z0, x1, z1] = [0, 0, -1, -1];
  let sujo = true;
  return {
    get quantos() { return marcas.quantos; },
    sincronizar(estado, visao) {
      const nova = planosNoChao(estado, visao);
      if (nova.length === 0 && lista.length === 0) return;
      const igual = nova.length === lista.length && nova.every((p, i) => { const q = lista[i]!; return p.gx === q.gx && p.gz === q.gz && p.tipo === q.tipo && p.beiras === q.beiras && p.jeito === q.jeito; });
      if (!igual) { lista = nova; sujo = true; }
    },
    enquadrar(v) {
      const r = retanguloVisto(v);
      const [a0, b0, a1, b1] = [Math.floor((r.x0 - 1) / DEGRAU) * DEGRAU, Math.floor((r.z0 - 1) / DEGRAU) * DEGRAU, Math.ceil((r.x1 + 1) / DEGRAU) * DEGRAU, Math.ceil((r.z1 + 2) / DEGRAU) * DEGRAU];
      if (a0 !== x0 || b0 !== z0 || a1 !== x1 || b1 !== z1) { x0 = a0; z0 = b0; x1 = a1; z1 = b1; if (lista.length > 0) sujo = true; }
      if (!sujo) return;
      sujo = false;
      marcas.limpar();
      for (const p of lista) {
        if (p.gx < x0 || p.gx > x1 || p.gz < z0 || p.gz > z1) continue;
        const [x, z] = [p.gx + 0.5, p.gz + 0.5];
        marcas.por(p.tipo === 'rua' ? MARCA.rua : MARCA.sulco, x, z, x, z, 0.5, 0.5, 0, ...CAL, 1, p.beiras, p.jeito);
      }
      marcas.enviar();
    },
    reiniciar() { lista = []; sujo = true; },
    descartar() { marcas.descartar(); },
  };
}
