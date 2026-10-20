/** Solo de apoio e uma saia nativa; nao existe mascara mineral procedural. */
import config from '../../data/apoio-geologico-serra-pintada.json';
import { configDaSerraOeste, geometriaDaSerraOesteValida, tileDaSerraOeste } from './serra-oeste-pintada';
export const configDoApoioDaSerra = config;
export interface TerrenoDoApoio { readonly largura: number; readonly altura: number; readonly tipos: readonly string[]; readonly codigos: Uint8Array }
export interface MaterialDoApoio { readonly width: number; readonly height: number; readonly data: Uint8Array | Uint8ClampedArray }
export interface RasterDoApoio { readonly width: number; readonly height: number; readonly data: Uint8ClampedArray; readonly gx: number; readonly gy: number }
export function suporteDoApoioValido(id: string, terreno: TerrenoDoApoio): boolean {
  if (!geometriaDaSerraOesteValida(id, terreno)) return false;
  const b = config.geometria;
  for (let y = b.gy; y < b.gy + b.altura; y++) for (let x = b.gx; x < b.gx + b.largura; x++) {
    if (x < 0 || y < 0 || x >= terreno.largura || y >= terreno.altura) return false;
    if (terreno.tipos[terreno.codigos[y * terreno.largura + x] ?? -1] !== (tileDaSerraOeste(`${x},${y}`) ? 'montanha' : 'grama')) return false;
  }
  return true;
}
export function apoioDisponivel(serraAtiva: boolean, tilePx: number, carregada: (chave: string) => boolean): boolean {
  return serraAtiva && tilePx === config.referenceTilePx && carregada(config.saia.key) && config.materiais.every(m => carregada(m.key));
}
/** Somente solo seco, na mesma fase e variante de cada celula do chao original. */
export function rasterDoSoloDoApoio(materiais: readonly MaterialDoApoio[], tilePx: number, variante: (gx: number, gy: number) => number): RasterDoApoio {
  if (materiais.length !== config.materiais.length || materiais.some(m => !Number.isInteger(m.width) || !Number.isInteger(m.height) || m.width <= 0 || m.height <= 0 || m.data.length !== m.width * m.height * 4)) throw Error('Apoio: quatro materiais RGBA completos exigidos');
  if (!(tilePx > 0) || !Number.isInteger(tilePx * config.densidade)) throw Error('Apoio: resolucao invalida');
  const b = config.geometria, lado = tilePx * config.densidade, width = b.largura * lado, height = b.altura * lado;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < b.altura; row++) for (let col = 0; col < b.largura; col++) {
    const v = variante(b.gx + col, b.gy + row);
    if (!Number.isInteger(v) || v < 0 || v >= materiais.length) throw Error('Apoio: variante invalida');
    const m = materiais[v]!;
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
      const sx = Math.floor((x + .5) / lado * m.width), sy = Math.floor((y + .5) / lado * m.height);
      const i = (sy * m.width + sx) * 4, j = ((row * lado + y) * width + col * lado + x) * 4;
      if (m.data[i + 3] !== 255) throw Error('Apoio: solo precisa ser opaco para conservar a composicao');
      data.set(m.data.subarray(i, i + 4), j);
    }
  }
  return { width, height, data, gx: b.gx, gy: b.gy };
}
export class MemoriaDoApoio<T> {
  private grade: unknown = null;
  private fontes: readonly unknown[] = [];
  private semente: number | null = null;
  private tilePx: number | null = null;
  private valor: T | undefined;
  composicoes = 0;
  obter(grade: unknown, fontes: readonly unknown[], semente: number, tilePx: number, compor: () => T): T {
    if (this.valor !== undefined && grade === this.grade && semente === this.semente && tilePx === this.tilePx && fontes.length === this.fontes.length && fontes.every((f, i) => f === this.fontes[i])) return this.valor;
    const valor = compor(); this.valor = valor; this.grade = grade; this.fontes = [...fontes]; this.semente = semente; this.tilePx = tilePx; this.composicoes++; return valor;
  }
}
export const tilesDoApoio = configDaSerraOeste.tiles;
