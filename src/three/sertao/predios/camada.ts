// Os predios: um lote por tipo, a obra que sobe por etapas, as partes que so andam com trabalho na casa, e o entulho da que caiu.
import { frentes, ritmoDeAtendimento, servicos } from '../gente/postos';
import { acasoDe } from '../gente/corpo';
import { comidasNaBodega, ehBodegaCompleta } from '../../../sim/bodega';
import { gameData } from '../../../sim/data';
import { caixaDoPredio } from '../../../sim/footprint';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import { corDoBando } from '../cores';
import type { FamiliaDePecas } from '../materia/familia-de-pecas';
import type { Alturas, LoteAplainado } from '../mundo/alturas';
import { DEGRAUS, nivelDeDetalhe } from '../nucleo/detalhe';
import type { Quadro } from '../nucleo/camada';
import type { VisaoLocal } from '../ponte/visao-local';
import { retanguloVisto } from '../visao/camera';
import { danoDoPredio, estadoNaTela, oficioDoPredio, progressoDaObra } from './estado';
import type { EstadoNaTela } from './estado';

/** Voltas da roda por segundo de jogo com o ciclo andando. */
const VOLTAS = 0.22;
export const ALTO_TIPICO = 2.6;
const DETALHE_OBLIQUO = { medio: 67, longe: 50 };
/** Passos em que o entulho fica no lugar; nos ultimos, ele afunda no chao. */
export const RUINA = { passos: 900, some: 60, fundo: 0.45 } as const;

export interface PredioNaTela {
  readonly id: string; readonly tipo: string; readonly lado: number;
  readonly cx: number; readonly cz: number; readonly lote: LoteAplainado;
  /** `anda`: ha trabalho dentro da casa agora. `progresso` e o ponto do ciclo, em passos da simulacao. */
  obra: number; dano: number; estado: EstadoNaTela; anda: boolean; progresso: number; giro: number;
  /** O que falta, para o sinal sobre a casa. */
  causa: string | null; falta: string | null; cheia: string | null;
}

/** A casa que caiu a vista. So desenho: nao ocupa o lote, nao recebe clique, e quem constroi ali a tira do caminho. */
export interface Ruina { readonly id: string; readonly tipo: string; readonly lado: number; readonly cx: number; readonly cz: number; readonly lote: LoteAplainado; readonly giro: number; readonly desde: number; idade: number }

export interface CamadaDePredios {
  readonly naTela: ReadonlyMap<string, PredioNaTela>;
  readonly ruinas: readonly Ruina[];
  /** O nivel de detalhe do ultimo quadro. */
  readonly nivel: number;
  /** Lotes com chao plano: de casa (a de pe e a caida), de obra ja cavada e de planta so riscada. */
  readonly prontos: readonly LoteAplainado[];
  readonly obras: readonly LoteAplainado[];
  readonly plantas: readonly LoteAplainado[];
  /** Tipos presentes na partida e sem modelo no acervo: aparecem no diagnostico, nunca viram caixa calada. */
  readonly semModelo: ReadonlySet<string>;
  /** A planta na mao, desenhada vazada. `null` tira. */
  fantasma: { readonly tipo: string; readonly x: number; readonly z: number; readonly cor: readonly [number, number, number] } | null;
  sincronizar(estado: GameState, visao: VisaoLocal): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarCamadaDePredios(familia: FamiliaDePecas, acervo: Acervo, alturas: Alturas): CamadaDePredios {
  const clipes = acervo.poses.pe.clipes;
  const ciclos = new Map([
    ['bakery', clipes['civil.amassar']!.segundos * gameData.tempo.tickHz],
    ['stables', clipes['civil.alimentar']!.segundos * gameData.tempo.tickHz],
  ]);
  for (const [tipo, f] of Object.entries(frentes)) ciclos.set(tipo, clipes[`civil.${f.gesto}`]!.segundos * gameData.tempo.tickHz);
  for (const [tipo, gesto] of Object.entries(servicos)) ciclos.set(tipo, clipes[`civil.${gesto}`]!.segundos * gameData.tempo.tickHz * ritmoDeAtendimento);
  const pecas = new Map<string, number>([...acervo.predios.keys()].map((tipo) => [tipo, familia.indice(tipo)]));
  let nivel = 0;
  const naTela = new Map<string, PredioNaTela>();
  const prontos: LoteAplainado[] = [];
  const obras: LoteAplainado[] = [];
  const plantas: LoteAplainado[] = [];
  const ruinas: Ruina[] = [];
  const semModelo = new Set<string>();
  /** Alguma celula do lote responde `sim`? */
  function alguma(l: LoteAplainado, sim: (gx: number, gy: number) => boolean): boolean {
    for (let z = l.z0; z < l.z1; z += 1) for (let x = l.x0; x < l.x1; x += 1) if (sim(x, z)) return true;
    return false;
  }
  const encosta = (a: LoteAplainado, b: LoteAplainado): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  function envelhecer(tick: number, visao: VisaoLocal): void {
    let fica = 0;
    for (const r of ruinas) {
      r.idade = tick - r.desde;
      if (r.idade >= RUINA.passos || [...naTela.values()].some((v) => encosta(v.lote, r.lote)) || alguma(r.lote, (x, y) => `${x},${y}` in visao.estradas || visao.recursos.has(`${x},${y}`))) continue;
      ruinas[fica++] = r;
    }
    ruinas.length = fica;
  }
  return {
    naTela, ruinas, prontos, obras, plantas, semModelo, fantasma: null,
    get nivel() { return nivel; },
    sincronizar(estado, visao) {
      prontos.length = 0; obras.length = 0; plantas.length = 0;
      for (const [id, v] of naTela) {
        const existe = estado.predios.porId[id] !== undefined;
        if (existe && visao.predio(id)) continue;
        naTela.delete(id);
        // caiu: so ve o entulho quem via o lugar na hora. O dono sempre via, mesmo que a vista dele fosse a da propria casa
        if (!existe && v.obra === 1 && (v.lado === visao.lado || alguma(v.lote, (x, y) => visao.vejo(x, y)))) ruinas.push({ id, tipo: v.tipo, lado: v.lado, cx: v.cx, cz: v.cz, lote: v.lote, giro: v.giro, desde: estado.tick, idade: 0 });
      }
      for (const id of estado.predios.ordem) {
        const p = estado.predios.porId[id];
        if (p === undefined || !visao.predio(id)) continue;
        let v = naTela.get(id);
        if (v === undefined || v.tipo !== p.tipo || v.lado !== p.lado) {
          const c = caixaDoPredio(p, gameData);
          if (c === null) continue;
          v = { id, tipo: p.tipo, lado: p.lado, cx: (c.x0 + c.x1) / 2, cz: (c.y0 + c.y1) / 2, lote: { x0: c.x0, z0: c.y0, x1: c.x1, z1: c.y1 }, obra: 0, dano: 0, estado: 'planta', anda: false, progresso: 0, giro: (id.length * 0.13) % 1, causa: null, falta: null, cheia: null };
          naTela.set(id, v);
        }
        v.obra = progressoDaObra(p);
        v.dano = danoDoPredio(p);
        v.estado = estadoNaTela(p);
        const o = oficioDoPredio(estado, p);
        v.anda = o.dentro; v.progresso = o.progresso; v.causa = o.causa; v.falta = o.falta; v.cheia = o.cheia;
        const ciclo = ciclos.get(p.tipo);
        if (ciclo && p.estado === 'completo') {
          // O atendimento civil também existe com a despensa vazia. Só o fogão exige comida.
          if (ehBodegaCompleta(p)) v.anda = p.lado === visao.lado && !p.pausado && comidasNaBodega(estado, id).length > 0;
          const civil = servicos[p.tipo];
          const pessoa = civil ? 'posto-' + id : p.ocupante;
          const ativo = civil ? !p.pausado : v.anda;
          v.giro = ativo && pessoa && p.lado === visao.lado ? (estado.tick / ciclo + acasoDe(pessoa)) % 1 : -1;
        }
        (p.estado === 'completo' ? prontos : v.estado === 'planta' ? plantas : obras).push(v.lote);
        if (!pecas.has(p.tipo)) semModelo.add(p.tipo);
      }
      if (ruinas.length > 0) envelhecer(estado.tick, visao);
      for (const r of ruinas) prontos.push(r.lote);
    },
    desenhar(q) {
      // Com a face lateral visível, o LOD distante fecha o arco e a
      // armação do Armazém. Nas vilas pequenas preservar venezianas e guaritas abertas.
      const obliqua = q.vista.azimute && naTela.size <= 12;
      nivel = nivelDeDetalhe(ALTO_TIPICO * q.vista.pxPorCelula, nivel, obliqua ? DETALHE_OBLIQUO : DEGRAUS.predio);
      for (const i of pecas.values()) { familia.usar(i, nivel); familia.limpar(i); }
      const r = retanguloVisto(q.vista);
      // a casa ao sul da tela ainda aparece pelo telhado, e a sombra da que esta fora entra nela
      const fora = (l: LoteAplainado): boolean => l.x1 < r.x0 - 1 || l.x0 > r.x1 + 1 || l.z1 < r.z0 - 2 || l.z0 > r.z1 + 4;
      const passo = (q.deltaDoJogoMs / 1000) * VOLTAS;
      for (const v of naTela.values()) {
        if (v.anda && !ciclos.has(v.tipo)) v.giro = (v.giro + passo) % 1;
        const i = pecas.get(v.tipo);
        if (i === undefined || fora(v.lote)) continue;
        const c = corDoBando(v.lado);
        const ciclo = ciclos.get(v.tipo);
        let movimento = v.giro;
        if (ciclo) {
          const t = (v.giro + q.fracao / ciclo) % 1;
          if (v.obra < 1 || v.giro < 0 || (!servicos[v.tipo] && !v.anda)) movimento = 0;
          else if (servicos[v.tipo]) movimento = t;
          else if (frentes[v.tipo]) movimento = t;
          else if (v.tipo === 'stables') movimento = 1 + t;
          else movimento = Math.max(0, Math.min(1, (t - 0.16) / 0.14, (0.72 - t) / 0.25));
        }
        familia.por(i, v.cx, alturas.em(v.cx, v.cz), v.cz, 0, v.obra, v.dano, movimento, 1, c.r, c.g, c.b, -1);
      }
      for (const v of ruinas) {
        const i = pecas.get(v.tipo);
        if (i === undefined || fora(v.lote)) continue;
        const c = corDoBando(v.lado);
        const some = Math.max(0, 1 - (RUINA.passos - v.idade) / RUINA.some);
        familia.por(i, v.cx, alturas.em(v.cx, v.cz) - RUINA.fundo * some, v.cz, 0, 1, 1, v.giro, 1, c.r, c.g, c.b, -1);
      }
      const f = this.fantasma;
      if (f !== null) {
        const [r, g, b] = f.cor;
        const i = pecas.get(f.tipo);
        if (i !== undefined) familia.por(i, f.x, alturas.em(f.x, f.z) + 0.02, f.z, 0, 1, 0, 0, 1, r, g, b, 3);
      }
    },
    reiniciar() { naTela.clear(); ruinas.length = 0; prontos.length = 0; obras.length = 0; plantas.length = 0; semModelo.clear(); },
    descartar() { naTela.clear(); ruinas.length = 0; },
  };
}
