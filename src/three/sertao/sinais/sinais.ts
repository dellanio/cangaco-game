// O que o jogador precisa enxergar da propria mao: quem esta escolhido, para onde vai, onde a obra cabe e por que nao cabe.
import type { IUniform, Scene } from 'three';
import { previaDeAlcance } from '../../../render/alcance-de-colheita';
import { canPlowField } from '../../../sim/campos';
import { canPlaceRoad, chaveDeTile } from '../../../sim/estradas';
import { canPlace } from '../../../sim/placement';
import { gameData } from '../../../sim/data';
import type { GameState } from '../../../sim/state';
import { corDoBando } from '../cores';
import type { CamadaDeGente } from '../gente/camada';
import type { Ambiente } from '../materia/ambiente';
import { MARCA, Marcas } from '../materia/marcas';
import type { Quadro, Recibo } from '../nucleo/camada';
import type { CamadaDePredios } from '../predios/camada';
import type { VisaoLocal } from '../ponte/visao-local';

/** Cores dos sinais, em RGB linear: gelo da selecao, verde do que cabe, vermelho do que nao, ocre do alerta. */
// a cor vai na chamada como tres numeros: espalhar o vetor cria uma lista por marca a cada quadro
const COR = { gelo: [0.871, 0.973, 1.0], cabe: [0.184, 0.701, 0.323], recusa: [0.956, 0.162, 0.107], alerta: [1.0, 0.462, 0.069] } as const;
const DESTINO_MS = 1400;
const RECIBO_MS = 520;

/** O que a ferramenta na mao faria agora: a etiqueta junto do cursor le daqui. */
export interface Previa {
  readonly tipo: 'predio' | 'estrada' | 'campo' | 'apagar';
  readonly predio: string | null;
  readonly cabe: boolean;
  readonly motivo: string | null;
  /** Pedras da estrada; o custo do predio sai do dado dele. */
  readonly pedras: number;
  readonly celulas: readonly { readonly gx: number; readonly gy: number }[];
}

export function lerPrevia(estado: GameState, q: Quadro): Previa | null {
  const { ferramenta: f, celula, trecho } = q.mao;
  if (f.modo === 'nenhum' || celula === null) return null;
  if (f.modo === 'predio') {
    if (f.predioAtivo === null) return null;
    const r = canPlace(estado, f.predioAtivo, celula.gx, celula.gy);
    return { tipo: 'predio', predio: f.predioAtivo, cabe: r.ok, motivo: r.ok ? null : r.motivo, pedras: 0, celulas: [celula] };
  }
  const celulas = [...new Map((trecho ?? [celula]).map((t) => [chaveDeTile(t), t])).values()];
  if (f.modo === 'apagar-campo' || f.modo === 'demolir-estrada') {
    const alvo = celulas.filter((t) => { const k = chaveDeTile(t); return f.modo === 'apagar-campo' ? estado.camposPlanejados[k] !== undefined : estado.estradas[k] === true || estado.estradasPlanejadas[k] === true; });
    return { tipo: 'apagar', predio: null, cabe: alvo.length > 0, motivo: null, pedras: 0, celulas: alvo.length > 0 ? alvo : celulas };
  }
  if (f.modo === 'campo') {
    if (f.culturaAtiva === null) return null;
    const r = canPlowField(estado, f.culturaAtiva, celulas);
    return { tipo: 'campo', predio: null, cabe: r.ok, motivo: r.ok ? null : r.motivo, pedras: 0, celulas };
  }
  const r = canPlaceRoad(estado, celulas);
  return { tipo: 'estrada', predio: null, cabe: r.ok, motivo: r.ok ? null : r.motivo, pedras: r.ok ? r.novos.length * gameData.terreno.estrada.custoStonePorTile : 0, celulas };
}

export interface Sinais {
  readonly previa: Previa | null;
  /** Quantas marcas o ultimo quadro pos no chao: a prova de que o sinal foi desenhado, e nao so guardado. */
  readonly marcas: number;
  sincronizar(estado: GameState, visao: VisaoLocal): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarSinais(cena: Scene, a: Ambiente, fracao: IUniform<number>, predios: CamadaDePredios, gente: CamadaDeGente): Sinais {
  const perto = new Marcas(cena, a, fracao, 1600, 1, 4, false);
  const largas = new Marcas(cena, a, fracao, 8, 24, 3, false);
  let estado: GameState | null = null;
  let previa: Previa | null = null;
  let chaveDaPrevia = '';
  /** O anel de quem recebeu a ordem fecha sobre ele; o alvo ganha a mira. A forma muda com a ordem, nao so a cor. */
  function desenharRecibo(r: Recibo, t: number): void {
    // o relogio do quadro pode estar um fio atras do clique: o sinal nasce assim mesmo
    if (t >= 1) return;
    const k = Math.max(0, t);
    const forca = 1 - k * k;
    const ataque = r.tipo === 'atacar' || r.tipo === 'converter' || r.tipo === 'investir';
    const cor: readonly [number, number, number] = ataque ? COR.alerta : COR.gelo;
    for (const id of r.tropa) {
      const c = gente.vivos.get(id);
      if (c === undefined) continue;
      const raio = (c.familia === 'montado' ? 0.52 : 0.33) * (r.tipo === 'dividir' ? 1 + 0.7 * k : 1.7 - 0.7 * k);
      if (r.tipo === 'parar') perto.por(MARCA.lote, c.x0, c.z0, c.x1, c.z1, raio, raio, 0, cor[0], cor[1], cor[2], forca);
      else perto.por(MARCA.anel, c.x0, c.z0, c.x1, c.z1, raio, raio, 0, cor[0], cor[1], cor[2], forca);
    }
    if (r.lote !== null) {
      // a planta bate no chao: o contorno do lote chega de fora e assenta
      const folga = 0.35 * (1 - k);
      const [x, z] = [r.lote.gx + r.lote.largo / 2, r.lote.gy + r.lote.fundo / 2];
      const tinta: readonly [number, number, number] = r.lote.cabe ? COR.cabe : COR.recusa;
      largas.por(MARCA.lote, x, z, x, z, r.lote.largo / 2 + folga, r.lote.fundo / 2 + folga, 0, tinta[0], tinta[1], tinta[2], forca);
    }
    if (r.alvo === null) return;
    const alvo = gente.vivos.get(r.alvo);
    const casa = alvo === undefined ? predios.naTela.get(r.alvo) : undefined;
    if (alvo !== undefined) {
      const raio = 0.62 - 0.2 * k;
      perto.por(MARCA.recusa, alvo.x0, alvo.z0, alvo.x1, alvo.z1, raio, raio, Math.PI / 4, COR.recusa[0], COR.recusa[1], COR.recusa[2], forca);
    } else if (casa !== undefined) {
      const { x0, z0, x1, z1 } = casa.lote;
      largas.por(MARCA.recusa, (x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.2 * (1 - k), (z1 - z0) / 2 + 0.2 * (1 - k), 0, COR.recusa[0], COR.recusa[1], COR.recusa[2], forca);
    }
  }
  return {
    get previa() { return previa; },
    get marcas() { return perto.quantos + largas.quantos; },
    sincronizar(agora) { estado = agora; chaveDaPrevia = ''; },
    desenhar(q) {
      perto.limpar(); largas.limpar();
      if (estado === null) return;
      const { mao } = q;
      for (const id of mao.tropa) {
        const c = gente.vivos.get(id);
        if (c === undefined) continue;
        const cor = corDoBando(c.lado);
        const r = c.familia === 'montado' ? 0.52 : 0.33;
        perto.por(MARCA.anel, c.x0, c.z0, c.x1, c.z1, r, r, 0, cor.r, cor.g, cor.b, 1);
        // para onde ela olha: a frente decide o combate
        const s = r + 0.13;
        const dx = Math.sin(c.g1) * s; const dz = Math.cos(c.g1) * s;
        perto.por(MARCA.seta, c.x0 + dx, c.z0 + dz, c.x1 + dx, c.z1 + dz, 0.11, 0.11, c.g1, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.95);
      }
      if (mao.destino !== null) {
        const t = (q.agoraMs - mao.destino.desdeMs) / DESTINO_MS;
        if (t >= 0 && t < 1) { const x = mao.destino.gx + 0.5; const z = mao.destino.gy + 0.5; perto.por(MARCA.destino, x, z, x, z, 0.46, 0.46, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 1, t); }
      }
      if (mao.fileira !== null) {
        // um pe de cada homem no chao, e a seta da frente so na primeira fileira
        const giro = Math.PI - mao.fileira.direcao * (Math.PI / 4);
        const [fx, fz] = [Math.sin(giro), Math.cos(giro)];
        const naFrente = Math.max(...mao.fileira.lugares.map((t) => t.gx * fx + t.gy * fz));
        for (const t of mao.fileira.lugares) {
          const x = t.gx + 0.5; const z = t.gy + 0.5;
          perto.por(MARCA.anel, x, z, x, z, 0.27, 0.27, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.8);
          if (t.gx * fx + t.gy * fz > naFrente - 0.6) perto.por(MARCA.seta, x + fx * 0.44, z + fz * 0.44, x + fx * 0.44, z + fz * 0.44, 0.17, 0.17, giro, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.95);
        }
      }
      if (mao.recibo !== null) desenharRecibo(mao.recibo, (q.agoraMs - mao.recibo.desdeMs) / RECIBO_MS);
      // a regra so e consultada quando a mao ou o estado mudam, nunca a cada quadro
      const f = mao.ferramenta;
      const chave = `${f.modo}|${f.predioAtivo ?? ''}|${f.culturaAtiva ?? ''}|${mao.celula === null ? '' : `${mao.celula.gx},${mao.celula.gy}`}|${mao.trecho?.length ?? 0}`;
      if (chave !== chaveDaPrevia) { chaveDaPrevia = chave; previa = lerPrevia(estado, q); }
      let alcance = null;
      predios.fantasma = null;
      if (previa !== null) {
        const cor: readonly [number, number, number] = previa.tipo === 'apagar' ? COR.alerta : previa.cabe ? COR.cabe : COR.recusa;
        const tipo = previa.cabe ? MARCA.celula : MARCA.recusa;
        if (previa.predio !== null) {
          const [l, h] = gameData.predios.find((p) => p.id === previa!.predio)?.tamanho ?? [1, 1];
          const { gx, gy } = previa.celulas[0]!;
          const x = gx + l! / 2; const z = gy + h! / 2;
          largas.por(previa.cabe ? MARCA.lote : MARCA.recusa, x, z, x, z, l! / 2, h! / 2, 0, cor[0], cor[1], cor[2], 1);
          // a faixa sul e a porta: e por ela que a carga entra
          perto.por(MARCA.seta, x, gy + h! + 0.42, x, gy + h! + 0.42, 0.26, 0.26, Math.PI, cor[0], cor[1], cor[2], 0.95);
          predios.fantasma = { tipo: previa.predio, x, z, cabe: previa.cabe };
          alcance = previaDeAlcance(estado, previa.predio, gx, gy);
        } else for (const c of previa.celulas) perto.por(tipo, c.gx + 0.5, c.gy + 0.5, c.gx + 0.5, c.gy + 0.5, 0.47, 0.47, 0, cor[0], cor[1], cor[2], 0.95);
      } else if (mao.predioAberto !== null) {
        const p = predios.naTela.get(mao.predioAberto);
        if (p !== undefined) {
          const { x0, z0, x1, z1 } = p.lote;
          largas.por(MARCA.lote, (x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.04, (z1 - z0) / 2 + 0.04, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.95);
          alcance = previaDeAlcance(estado, p.tipo, x0, z0);
        }
      }
      if (alcance !== null) {
        const { x0, y0, x1, y1 } = alcance.moldura;
        largas.por(MARCA.lote, (x0 + x1) / 2, (y0 + y1) / 2, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, COR.alerta[0], COR.alerta[1], COR.alerta[2], 0.45);
      }
      perto.enviar(); largas.enviar();
    },
    reiniciar() { estado = null; previa = null; chaveDaPrevia = ''; },
    descartar() { perto.descartar(); largas.descartar(); },
  };
}
