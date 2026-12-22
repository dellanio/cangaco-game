// O que a ferramenta na mao faria agora, pelo que este lado conhece. Puro, sem Three: a etiqueta, o chao e o recibo leem daqui.
import { canPlowField } from '../../../sim/campos';
import type { Command } from '../../../sim/commands';
import { gameData } from '../../../sim/data';
import { canPlaceRoad, chaveDeTile } from '../../../sim/estradas';
import { ehTransponivel } from '../../../sim/mapa';
import { canPlace } from '../../../sim/placement';
import { ladoDoTile } from '../../../sim/state';
import type { GameEvent, GameState } from '../../../sim/state';
import type { Mao } from '../nucleo/camada';
import type { VisaoLocal } from '../ponte/visao-local';

type Celula = { readonly gx: number; readonly gy: number };

export interface Previa {
  readonly tipo: 'predio' | 'estrada' | 'campo' | 'apagar';
  readonly predio: string | null;
  readonly cabe: boolean;
  readonly motivo: string | null;
  /** Ha chao que ninguem deste lado viu ainda: a tela nao promete nem recusa, so avisa. */
  readonly incerto: boolean;
  /** Pedras da estrada; o custo do predio sai do dado dele. */
  readonly pedras: number;
  readonly celulas: readonly Celula[];
}

const { largura, altura } = gameData.mapa;
const noMapa = (c: Celula): boolean => c.gx >= 0 && c.gy >= 0 && c.gx < largura && c.gy < altura;

/** O lote e a faixa da porta, que a regra tambem olha. */
function celulasDoPredio(tipo: string, { gx, gy }: Celula): Celula[] {
  const [l, h] = gameData.predios.find((p) => p.id === tipo)?.tamanho ?? [1, 1];
  const lista: Celula[] = [];
  for (let y = gy; y <= gy + h!; y += 1) for (let x = gx; x < gx + l!; x += 1) lista.push({ gx: x, gy: y });
  return lista;
}

/** A conta do lote com o que se conhece. O terreno de onde ninguem foi nao vira motivo: seria contar o mapa. */
export function caberDoPredio(estado: GameState, visao: VisaoLocal, tipo: string, celula: Celula): Pick<Previa, 'cabe' | 'motivo' | 'incerto'> {
  const r = canPlace(visao.conhecido.ler(estado), tipo, celula.gx, celula.gy);
  const lote = celulasDoPredio(tipo, celula).filter(noMapa);
  const incerto = lote.some((c) => !visao.conheco(c.gx, c.gy));
  if (r.ok) return { cabe: true, motivo: null, incerto };
  const doChao = r.motivo === 'terreno' || r.motivo === 'porta-sem-saida';
  if (incerto && doChao && lote.every((c) => !visao.conheco(c.gx, c.gy) || ehTransponivel(c.gx, c.gy, gameData))) return { cabe: true, motivo: null, incerto };
  return { cabe: false, motivo: r.motivo, incerto: false };
}

export function lerPrevia(estado: GameState, visao: VisaoLocal, mao: Pick<Mao, 'ferramenta' | 'celula' | 'trecho'>): Previa | null {
  const { ferramenta: f, celula, trecho } = mao;
  if (f.modo === 'nenhum' || celula === null) return null;
  if (f.modo === 'predio') {
    if (f.predioAtivo === null) return null;
    return { tipo: 'predio', predio: f.predioAtivo, ...caberDoPredio(estado, visao, f.predioAtivo, celula), pedras: 0, celulas: [celula] };
  }
  const celulas = [...new Map((trecho ?? [celula]).map((t) => [chaveDeTile(t), t])).values()];
  const sabido = visao.conhecido.ler(estado);
  if (f.modo === 'apagar-campo' || f.modo === 'demolir-estrada') {
    // a borracha so apaga o que e daqui
    const alvo = celulas.filter((t) => {
      const k = chaveDeTile(t);
      const tem = f.modo === 'apagar-campo' ? sabido.camposPlanejados[k] !== undefined : sabido.estradas[k] === true || sabido.estradasPlanejadas[k] === true;
      return tem && ladoDoTile(estado, k) === visao.lado;
    });
    return { tipo: 'apagar', predio: null, cabe: alvo.length > 0, motivo: null, incerto: false, pedras: 0, celulas: alvo.length > 0 ? alvo : celulas };
  }
  const vistas = celulas.filter((c) => !noMapa(c) || visao.conheco(c.gx, c.gy));
  const incerto = vistas.length < celulas.length;
  if (f.modo === 'campo') {
    if (f.culturaAtiva === null) return null;
    const r = canPlowField(sabido, f.culturaAtiva, vistas);
    return { tipo: 'campo', predio: null, cabe: r.ok, motivo: r.ok ? null : r.motivo, incerto: r.ok && incerto, pedras: 0, celulas };
  }
  const r = canPlaceRoad(sabido, vistas);
  const novos = (r.ok ? r.novos.length : 0) + celulas.length - vistas.length;
  return { tipo: 'estrada', predio: null, cabe: r.ok, motivo: r.ok ? null : r.motivo, incerto: r.ok && incerto, pedras: r.ok ? novos * gameData.terreno.estrada.custoStonePorTile : 0, celulas };
}

/** O "nao" da regra, no lugar em que o jogador pediu. `motivo` nulo: o que impede este lado nao ve, e a tela diz so isso. */
export interface RecusaNoChao { readonly lote: { readonly gx: number; readonly gy: number; readonly largo: number; readonly fundo: number }; readonly motivo: string | null }

type NoChao = Extract<Command, { type: 'PlaceBlueprint' | 'PlaceRoad' | 'PlowField' }>;
const ehNoChao = (c: Command): c is NoChao => c.type === 'PlaceBlueprint' || c.type === 'PlaceRoad' || c.type === 'PlowField';
/** Passos que um pedido espera a resposta: em rede o comando so vale alguns passos depois. */
const ESPERA = 60;

export interface Pedidos {
  pedir(c: Command, tick: number): void;
  ouvir(estado: GameState, visao: VisaoLocal): RecusaNoChao | null;
  /** Esta recusa responde a um comando que saiu desta mao ha pouco? */
  minha(e: GameEvent, tick: number): boolean;
  reiniciar(): void;
}

/**
 * Os pedidos desta mao a espera da regra. O evento da recusa nao diz de quem e: a de outro bando nao pode soar nem escrever aqui.
 * `demora`: em quantos passos a resposta vem, no maximo (1 no solo; em rede, o atraso do comando).
 */
export function criarPedidos(demora: number = ESPERA): Pedidos {
  const ultimo = new Map<string, number>();
  let lista: { readonly c: NoChao; readonly desde: number }[] = [];
  const casa = (c: NoChao, e: GameEvent): Celula | null => {
    if (e.type !== 'command-rejected' || e.command !== c.type) return null;
    if (e.command === 'PlaceBlueprint') return c.type === 'PlaceBlueprint' && c.buildingId === e.buildingId && c.gx === e.gx && c.gy === e.gy ? e : null;
    if (c.type === 'PlaceBlueprint' || !('tile' in e) || e.tile === null) return null;
    const { tile } = e;
    return c.tiles.some((t) => t.gx === tile.gx && t.gy === tile.gy) ? tile : null;
  };
  return {
    pedir(c, tick) { ultimo.set(c.type, tick); if (ehNoChao(c)) lista.push({ c, desde: tick }); },
    minha: (e, tick) => e.type === 'command-rejected' && tick - (ultimo.get(e.command) ?? -Infinity) <= demora,
    ouvir(estado, visao) {
      lista = lista.filter((p) => estado.tick - p.desde <= ESPERA);
      if (lista.length === 0) return null;
      let recusa: RecusaNoChao | null = null;
      for (const e of estado.events) {
        const i = lista.findIndex((p) => casa(p.c, e) !== null);
        if (i < 0) continue;
        const { c } = lista.splice(i, 1)[0]!;
        const onde = casa(c, e)!;
        const [largo, fundo] = c.type === 'PlaceBlueprint' ? gameData.predios.find((p) => p.id === c.buildingId)?.tamanho ?? [1, 1] : [1, 1];
        // o motivo so sai se este lado chega nele com o que ja sabe
        const sabido = visao.conhecido.ler(estado);
        const r = c.type === 'PlaceBlueprint' ? { ok: caberDoPredio(estado, visao, c.buildingId, onde).cabe, motivo: caberDoPredio(estado, visao, c.buildingId, onde).motivo }
          : !visao.conheco(onde.gx, onde.gy) && noMapa(onde) ? { ok: true, motivo: null }
            : c.type === 'PlaceRoad' ? canPlaceRoad(sabido, [onde]) : canPlowField(sabido, c.recurso, [onde]);
        recusa = { lote: { gx: onde.gx, gy: onde.gy, largo: largo!, fundo: fundo! }, motivo: r.ok || !('motivo' in r) ? null : r.motivo };
      }
      return recusa;
    },
    reiniciar() { lista = []; ultimo.clear(); },
  };
}
