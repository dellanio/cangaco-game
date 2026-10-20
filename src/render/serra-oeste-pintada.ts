/** Serra regional: apresentacao pura, sem escrever na simulacao. */
import config from '../../data/serra-oeste-pintada-piloto.json';
import { estadoDaFonte } from './fontes-naturais';
export const configDaSerraOeste = config;
export type RecursosDaSerra = Readonly<Record<string, { readonly tipo: string; readonly quantidade: number }>>;
export type FaseDoVeio = 'presente' | 'reduzido' | 'remanescente';
export interface VeioDaSerra { readonly tile: string; readonly tipo: string; readonly fase: FaseDoVeio; readonly chave: string; readonly x: number; readonly y: number }
const tiles = new Set(config.tiles.map(t => `${t.gx},${t.gy}`));
export const tileDaSerraOeste = (chave: string): boolean => tiles.has(chave);
export function geometriaDaSerraOesteValida(id: string, terreno: { readonly largura: number; readonly altura: number; readonly tipos: readonly string[]; readonly codigos: Uint8Array }): boolean {
  return id === config.mapId && terreno.largura === config.mapWidth && terreno.altura === config.mapHeight
    && config.tiles.every(t => terreno.tipos[terreno.codigos[t.gy * terreno.largura + t.gx] ?? -1] === 'montanha');
}
export function texturasAdicionaisDaSerraOeste(urls: Readonly<Record<string, string>>): readonly { readonly chave: string; readonly url: string }[] {
  return config.images.flatMap(i => urls[i.key] ? [{ chave: i.key, url: urls[i.key]! }] : []);
}
export function texturasDaSerraOesteCompletas(urls: Readonly<Record<string, string>>, carregada: (chave: string) => boolean): boolean {
  return config.images.every(i => Boolean(urls[i.key]) && carregada(i.key));
}
export function veiosDaSerraOeste(recursos: RecursosDaSerra, rendimentos: Readonly<Record<string, number>>): readonly VeioDaSerra[] {
  return config.positions.flatMap(p => {
    const tile = `${p.gx},${p.gy}`, r = recursos[tile];
    if (!r || r.tipo !== p.type) return [];
    const fase = estadoDaFonte(r.quantidade, rendimentos[r.tipo]!);
    if (fase === null) return [];
    if (fase !== 'presente' && fase !== 'reduzido' && fase !== 'remanescente') throw new Error('Serra: fase desconhecida');
    return [{ tile, tipo: r.tipo, fase, chave: `serra-oeste:${r.tipo}:${fase}`, x: p.worldX, y: p.worldY }];
  });
}
/** Quadro repetido nao le recursos; quantidade no mesmo patamar nao recompoe. */
export class MemoriaDaSerraOeste {
  private recursos: RecursosDaSerra | null = null;
  private tick = -1;
  private rendimentos: Readonly<Record<string, number>> | null = null;
  private assinatura: string | null = null;
  veios: readonly VeioDaSerra[] = [];
  leituras = 0;
  recomposicoes = 0;
  atualizar(recursos: RecursosDaSerra, tick: number, rendimentos: Readonly<Record<string, number>>): boolean {
    if (recursos === this.recursos && tick === this.tick && rendimentos === this.rendimentos) return false;
    this.recursos = recursos; this.tick = tick; this.rendimentos = rendimentos; this.leituras++;
    const veios = veiosDaSerraOeste(recursos, rendimentos), assinatura = veios.map(v => `${v.tile}:${v.chave}`).join(';');
    if (assinatura === this.assinatura) return false;
    this.assinatura = assinatura; this.veios = veios; this.recomposicoes++; return true;
  }
}

export const TILES_DOS_VEIOS_DA_SERRA = config.positions.map(p => `${p.gx},${p.gy}`);
/** Mesmo predicado para fonte antiga e marcador, inclusive no esgotamento. */
export function fonteAntigaSubstituidaPelaSerra(chave: string, tipo: string | undefined, ativa: boolean): boolean {
  return ativa && config.positions.some(p => `${p.gx},${p.gy}` === chave && (tipo === undefined || tipo === p.type));
}
