/** Chao do carvao: leitura pura de presenca e fases, nunca escreve no estado. */
import config from '../../data/carvao-no-chao-pintado-piloto.json';
import { estadoDaFonte } from './fontes-naturais';
import { ruidoDeValor } from './terreno-natural';
export type FaseDoCarvao = 'presente' | 'reduzido' | 'remanescente';
export type RecursosDoCarvao = Readonly<Record<string, { readonly tipo: string; readonly quantidade: number }>>;
export type TilesDoCarvao = ReadonlyMap<string, FaseDoCarvao>;
export interface ComponenteDeCarvao {
  readonly id: string;
  readonly gx: number;
  readonly gy: number;
  readonly largura: number;
  readonly altura: number;
  readonly tiles: TilesDoCarvao;
  readonly assinatura: string;
}
const fases: readonly FaseDoCarvao[] = ['presente', 'reduzido', 'remanescente'];
const coordenadas = (k: string): readonly [number, number] => {
  const [x, y] = k.split(',').map(Number);
  if (x === undefined || y === undefined || !Number.isInteger(x) || !Number.isInteger(y)) throw new Error('Carvao: coordenada invalida');
  return [x, y];
};
const ordenar = (a: string, b: string): number => {
  const [ax, ay] = coordenadas(a), [bx, by] = coordenadas(b);
  return ay - by || ax - bx;
};
export function componentesDoCarvao(recursos: RecursosDoCarvao, rendimento: number): readonly ComponenteDeCarvao[] {
  const ativos = new Map<string, FaseDoCarvao>();
  for (const [k, r] of Object.entries(recursos)) if (r.tipo === 'coal') {
    const fase = estadoDaFonte(r.quantidade, rendimento);
    if (fase !== null) { coordenadas(k); ativos.set(k, fase as FaseDoCarvao); }
  }
  const restantes = new Set([...ativos.keys()].sort(ordenar)), componentes: ComponenteDeCarvao[] = [];
  while (restantes.size > 0) {
    const id = restantes.values().next().value!;
    const fila = [id], grupo = new Map<string, FaseDoCarvao>();
    restantes.delete(id);
    for (let i = 0; i < fila.length; i++) {
      const chave = fila[i]!, [gx, gy] = coordenadas(chave);
      grupo.set(chave, ativos.get(chave)!);
      for (const vizinho of [`${gx},${gy - 1}`, `${gx + 1},${gy}`, `${gx},${gy + 1}`, `${gx - 1},${gy}`]) {
        if (restantes.delete(vizinho)) fila.push(vizinho);
      }
    }
    const chaves = [...grupo.keys()].sort(ordenar), pontos = chaves.map(coordenadas);
    const gx = Math.min(...pontos.map(p => p[0])), gy = Math.min(...pontos.map(p => p[1]));
    componentes.push({ id, gx, gy, largura: Math.max(...pontos.map(p => p[0])) - gx + 1,
      altura: Math.max(...pontos.map(p => p[1])) - gy + 1, tiles: grupo,
      assinatura: chaves.map(k => `${k}:${grupo.get(k)}`).join(';') });
  }
  return componentes;
}
/** Coordenadas em tiles; fora da uniao e no tile esgotado nao sobra nenhum pixel. */
export function amostraDoCarvao(tiles: TilesDoCarvao, x: number, y: number, semente: number): {
  readonly alfa: number; readonly pesos: readonly [number, number, number];
} {
  const gx = Math.floor(x), gy = Math.floor(y);
  if (!tiles.has(`${gx},${gy}`)) return { alfa: 0, pesos: [0, 0, 0] };
  let distancia = Number.POSITIVE_INFINITY;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const vx = gx + dx, vy = gy + dy;
    if (tiles.has(`${vx},${vy}`)) continue;
    distancia = Math.min(distancia, Math.hypot(Math.max(vx - x, 0, x - vx - 1), Math.max(vy - y, 0, y - vy - 1)));
  }
  const b = config.borda;
  const ruido = ruidoDeValor(x / b.escalaRuidoTiles, y / b.escalaRuidoTiles, semente);
  const t = Math.max(0, Math.min(1, (distancia - b.recuoTiles - ruido * b.ruidoTiles) / b.suavidadeTiles));
  const pesos: [number, number, number] = [0, 0, 0];
  const x0 = Math.floor(x - 0.5), y0 = Math.floor(y - 0.5), fx = x - 0.5 - x0, fy = y - 0.5 - y0;
  let soma = 0;
  for (const [vx, wx] of [[x0, 1 - fx], [x0 + 1, fx]] as const) for (const [vy, wy] of [[y0, 1 - fy], [y0 + 1, fy]] as const) {
    const fase = tiles.get(`${vx},${vy}`);
    if (fase === undefined) continue;
    const peso = wx * wy, indice = fases.indexOf(fase);
    pesos[indice] = pesos[indice]! + peso;
    soma += peso;
  }
  return { alfa: t * t * (3 - 2 * t), pesos: pesos.map(p => p / soma) as [number, number, number] };
}
/** Conta leituras e recomposicoes; quantidade no mesmo patamar nao refaz o chao. */
export class MemoriaDoChaoDeCarvao {
  private recursos: RecursosDoCarvao | null = null;
  private tick = -1;
  private semente: number | null = null;
  private rendimento: number | null = null;
  private assinatura: string | null = null;
  componentes: readonly ComponenteDeCarvao[] = [];
  leituras = 0;
  recomposicoes = 0;
  atualizar(recursos: RecursosDoCarvao, tick: number, rendimento: number, semente: number): boolean {
    if (recursos === this.recursos && tick === this.tick && rendimento === this.rendimento && semente === this.semente) return false;
    this.recursos = recursos; this.tick = tick; this.leituras++;
    const lista = componentesDoCarvao(recursos, rendimento);
    const assinatura = lista.map(c => c.assinatura).join('|');
    const mudou = assinatura !== this.assinatura || semente !== this.semente;
    this.semente = semente; this.rendimento = rendimento; this.assinatura = assinatura;
    if (mudou) { this.componentes = lista; this.recomposicoes++; }
    return mudou;
  }
}export const configDoCarvaoNoChao = config;
export const FASES_DO_CARVAO = fases;
export function carvaoNoChaoAtivo(urls: Readonly<Record<string, string>>, carregada: (chave: string) => boolean): boolean {
  return fases.every(fase => urls[`carvao-no-chao:${fase}`] !== undefined && carregada(`carvao-no-chao:${fase}`));
}
export interface MaterialDoCarvao { readonly width: number; readonly height: number; readonly data: Uint8ClampedArray | Uint8Array }
/** Composicao dos materiais nativos, em coordenadas mundiais; nao cria ilustracao nova. */
export function rasterDoCarvao(componente: ComponenteDeCarvao, semente: number, tilePx: number,
  materiais: readonly MaterialDoCarvao[]): MaterialDoCarvao {
  if (materiais.length !== fases.length) throw new Error('Carvao: tres materiais obrigatorios');
  const porTile = tilePx * config.densidade, width = componente.largura * porTile, height = componente.altura * porTile;
  const data = new Uint8ClampedArray(width * height * 4), modulo = (v: number, n: number): number => ((v % n) + n) % n;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const wx = componente.gx + (x + 0.5) / porTile, wy = componente.gy + (y + 0.5) / porTile;
    const a = amostraDoCarvao(componente.tiles, wx, wy, semente), p = (y * width + x) * 4;
    if (a.alfa <= 0) continue;
    for (let k = 0; k < 3; k++) {
      let cor = 0;
      materiais.forEach((m, i) => {
        const mx = Math.floor(modulo(wx / config.materialTiles, 1) * m.width), my = Math.floor(modulo(wy / config.materialTiles, 1) * m.height);
        cor += m.data[(my * m.width + mx) * 4 + k]! * a.pesos[i]!;
      });
      data[p + k] = Math.round(cor);
    }
    data[p + 3] = Math.round(a.alfa * 255);
  }
  return { width, height, data };
}
/** Aliases adicionais: nunca substituem as texturas coal do consumidor anterior. */
export function texturasAdicionaisDoCarvao(urls: Readonly<Record<string, string>>): readonly { readonly chave: string; readonly url: string }[] {
  return fases.flatMap(fase => {
    const chave = `carvao-no-chao:${fase}`, url = urls[chave];
    return url === undefined ? [] : [{ chave, url }];
  });
}
