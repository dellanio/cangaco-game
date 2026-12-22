// Os predios: um lote por tipo, a obra que sobe por etapas e as partes que so andam quando o ciclo anda.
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
import { danoDoPredio, oficioDoPredio, progressoDaObra } from './estado';

/** Voltas da roda por segundo de jogo com o ciclo andando. */
const VOLTAS = 0.22;
const ALTO_TIPICO = 2.6;

export interface PredioNaTela {
  readonly id: string; readonly tipo: string; readonly lado: number;
  readonly cx: number; readonly cz: number; readonly lote: LoteAplainado;
  /** `progresso` e o ponto do ciclo, em passos da simulacao. */
  obra: number; dano: number; anda: boolean; progresso: number; giro: number;
  /** O que falta, para o sinal sobre a casa. */
  causa: string | null; falta: string | null; cheia: string | null;
}

export interface CamadaDePredios {
  readonly naTela: ReadonlyMap<string, PredioNaTela>;
  /** Lotes com chao plano, prontos e em obra. */
  readonly prontos: readonly LoteAplainado[];
  readonly obras: readonly LoteAplainado[];
  /** Tipos presentes na partida e sem modelo no acervo: aparecem no diagnostico, nunca viram caixa calada. */
  readonly semModelo: ReadonlySet<string>;
  /** A planta na mao, desenhada vazada. `null` tira. */
  fantasma: { readonly tipo: string; readonly x: number; readonly z: number; readonly cabe: boolean } | null;
  sincronizar(estado: GameState, visao: VisaoLocal): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarCamadaDePredios(familia: FamiliaDePecas, acervo: Acervo, alturas: Alturas): CamadaDePredios {
  const pecas = new Map<string, number>([...acervo.predios.keys()].map((tipo) => [tipo, familia.indice(tipo)]));
  let nivel = 0;
  const naTela = new Map<string, PredioNaTela>();
  const prontos: LoteAplainado[] = [];
  const obras: LoteAplainado[] = [];
  const semModelo = new Set<string>();
  return {
    naTela, prontos, obras, semModelo, fantasma: null,
    sincronizar(estado, visao) {
      prontos.length = 0; obras.length = 0;
      for (const id of naTela.keys()) if (!visao.predio(id) || estado.predios.porId[id] === undefined) naTela.delete(id);
      for (const id of estado.predios.ordem) {
        const p = estado.predios.porId[id];
        if (p === undefined || !visao.predio(id)) continue;
        let v = naTela.get(id);
        if (v === undefined || v.tipo !== p.tipo || v.lado !== p.lado) {
          const c = caixaDoPredio(p, gameData);
          if (c === null) continue;
          v = { id, tipo: p.tipo, lado: p.lado, cx: (c.x0 + c.x1) / 2, cz: (c.y0 + c.y1) / 2, lote: { x0: c.x0, z0: c.y0, x1: c.x1, z1: c.y1 }, obra: 0, dano: 0, anda: false, progresso: 0, giro: (id.length * 0.13) % 1, causa: null, falta: null, cheia: null };
          naTela.set(id, v);
        }
        v.obra = progressoDaObra(p);
        v.dano = danoDoPredio(p);
        const o = oficioDoPredio(estado, p);
        v.anda = o.anda; v.progresso = o.progresso; v.causa = o.causa; v.falta = o.falta; v.cheia = o.cheia;
        (p.estado === 'completo' ? prontos : obras).push(v.lote);
        if (!pecas.has(p.tipo)) semModelo.add(p.tipo);
      }
    },
    desenhar(q) {
      nivel = nivelDeDetalhe(ALTO_TIPICO * q.vista.pxPorCelula, nivel, DEGRAUS.predio);
      for (const i of pecas.values()) { familia.usar(i, nivel); familia.limpar(i); }
      const r = retanguloVisto(q.vista);
      const passo = (q.deltaDoJogoMs / 1000) * VOLTAS;
      for (const v of naTela.values()) {
        if (v.anda) v.giro = (v.giro + passo) % 1;
        const i = pecas.get(v.tipo);
        // a casa ao sul da tela ainda aparece pelo telhado, e a sombra da que esta fora entra nela
        if (i === undefined || v.lote.x1 < r.x0 - 1 || v.lote.x0 > r.x1 + 1 || v.lote.z1 < r.z0 - 2 || v.lote.z0 > r.z1 + 4) continue;
        const c = corDoBando(v.lado);
        familia.por(i, v.cx, alturas.em(v.cx, v.cz), v.cz, 0, v.obra, v.dano, v.giro, 1, c.r, c.g, c.b, 0);
      }
      const f = this.fantasma;
      if (f !== null) {
        const [r, g, b] = f.cabe ? [0.30, 0.95, 0.50] : [1.0, 0.18, 0.12];
        const i = pecas.get(f.tipo);
        if (i !== undefined) familia.por(i, f.x, alturas.em(f.x, f.z) + 0.02, f.z, 0, 1, 0, 0, 1, r!, g!, b!, 3);
      }
    },
    reiniciar() { naTela.clear(); prontos.length = 0; obras.length = 0; semModelo.clear(); },
    descartar() { naTela.clear(); },
  };
}
