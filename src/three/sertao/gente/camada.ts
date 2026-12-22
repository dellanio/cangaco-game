// A gente toda: le o estado uma vez por passo, guarda de onde a onde cada corpo vai, e a placa anima o meio do caminho.
import type { IUniform, Scene } from 'three';
import { unidadesInvisiveis } from '../../../render/visibilidade';
import { gameData } from '../../../sim/data';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import { corDoBando } from '../cores';
import type { Ambiente } from '../materia/ambiente';
import type { Quadro } from '../nucleo/camada';
import { DEGRAUS, nivelDeDetalhe } from '../nucleo/detalhe';
import type { VisaoLocal } from '../ponte/visao-local';
import { andar, cair, nascer } from './corpo';
import type { Corpo } from './corpo';
import { gestoDaUnidade } from './gesto';
import { LoteDeGente } from './lote-de-gente';

const TETO = 700;
const TETO_DA_CARGA = 200;
const CARGA = 17;
export const MILITARES: ReadonlySet<string> = new Set([...gameData.unidades.militares.tipos, ...gameData.unidades.mercenarios.tipos].map((t) => t.id));
const HZ = gameData.tempo.tickHz;

export interface CamadaDeGente {
  /** Os corpos vivos a vista, por id: seleção, vida e sons leem daqui onde cada um esta desenhado. */
  readonly vivos: ReadonlyMap<string, Corpo>;
  readonly mortos: readonly { readonly corpo: Corpo; idade: number }[];
  readonly semModelo: ReadonlySet<string>;
  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarCamadaDeGente(cena: Scene, a: Ambiente, acervo: Acervo, fracao: IUniform<number>): CamadaDeGente {
  const lotes = new Map<string, LoteDeGente>();
  const cargas = new Map<string, LoteDeGente>();
  const vivos = new Map<string, Corpo>();
  const mortos: { corpo: Corpo; idade: number }[] = [];
  const semModelo = new Set<string>();
  const apanharam = new Set<string>();
  const morreram = new Set<string>();
  let nivel = 0;
  let sujo = true;

  const loteDe = (tipo: string): LoteDeGente | null => {
    const pronto = lotes.get(tipo);
    if (pronto !== undefined) return pronto;
    const m = acervo.gente.get(tipo);
    if (m === undefined) { semModelo.add(tipo); return null; }
    const novo = new LoteDeGente(cena, a, fracao, m, acervo.poses[m.familia === 'montado' ? 'montado' : 'pe'], TETO);
    novo.usar(nivel);
    lotes.set(tipo, novo);
    return novo;
  };
  const cargaDe = (id: string): LoteDeGente | null => {
    const pronto = cargas.get(id);
    if (pronto !== undefined) return pronto;
    const m = acervo.mercadorias.get(id);
    if (m === undefined) { semModelo.add(`carga:${id}`); return null; }
    const novo = new LoteDeGente(cena, a, fracao, m, acervo.poses.pe, TETO_DA_CARGA, { osso: CARGA, escala: 1 });
    novo.usar(nivel);
    cargas.set(id, novo);
    return novo;
  };
  const clipesDe = (c: Corpo): Acervo['poses']['pe']['clipes'] => acervo.poses[c.familia].clipes;

  return {
    vivos, mortos, semModelo,
    sincronizar(antes, estado, visao) {
      apanharam.clear(); morreram.clear();
      if (antes !== null) for (const e of estado.events) {
        if (e.type === 'unit-struck' && e.acertou) apanharam.add(e.alvo);
        else if (e.type === 'unit-killed' || e.type === 'unit-starved') morreram.add(e.unidade);
      }
      let fica = 0;
      for (const m of mortos) { m.idade += 1; if (cair(m.corpo, clipesDe(m.corpo), HZ, m.idade)) mortos[fica++] = m; }
      mortos.length = fica;
      for (const [id, c] of vivos) {
        if (estado.unidades.porId[id] !== undefined) continue;
        vivos.delete(id);
        // so cai a vista de quem esta vendo o lugar
        if (morreram.has(id) && visao.vejo(c.x1, c.z1)) { cair(c, clipesDe(c), HZ, 0); mortos.push({ corpo: c, idade: 0 }); }
      }
      const dentro = unidadesInvisiveis(estado);
      for (const id of estado.unidades.ordem) {
        const u = estado.unidades.porId[id];
        if (u === undefined) continue;
        if (dentro.has(id) || !visao.unidade(id)) { vivos.delete(id); continue; }
        const g = gestoDaUnidade(estado, u, MILITARES.has(u.tipo));
        let c = vivos.get(id);
        if (c === undefined || c.tipo !== u.tipo || c.lado !== u.lado) {
          const m = acervo.gente.get(u.tipo);
          if (m === undefined) { semModelo.add(u.tipo); continue; }
          const familia = m.familia === 'montado' ? 'montado' : 'pe';
          c = nascer(id, u.tipo, u.lado, familia, familia === 'montado' ? 'monta' : m.jeito ?? 'civil', g, acervo.poses[familia].clipes);
          const cor = corDoBando(u.lado);
          c.r = cor.r; c.g = cor.g; c.b = cor.b;
          vivos.set(id, c);
        }
        andar(c, g, clipesDe(c), HZ, apanharam.has(id));
      }
      sujo = true;
    },
    desenhar(q) {
      const novo = nivelDeDetalhe(q.vista.pxPorCelula, nivel, DEGRAUS.pessoa);
      if (novo !== nivel) { nivel = novo; for (const l of [...lotes.values(), ...cargas.values()]) l.usar(nivel); sujo = true; }
      if (!sujo) return;
      sujo = false;
      for (const l of lotes.values()) l.limpar();
      for (const l of cargas.values()) l.limpar();
      for (const c of vivos.values()) { loteDe(c.tipo)?.por(c); if (c.carga !== null) cargaDe(c.carga)?.por(c); }
      for (const m of mortos) loteDe(m.corpo.tipo)?.por(m.corpo);
      for (const l of lotes.values()) l.enviar();
      for (const l of cargas.values()) l.enviar();
    },
    reiniciar() { vivos.clear(); mortos.length = 0; semModelo.clear(); sujo = true; },
    descartar() { for (const l of [...lotes.values(), ...cargas.values()]) l.descartar(); lotes.clear(); cargas.clear(); },
  };
}
