interface Imagem { readonly width: number; readonly height: number; readonly data: Uint8Array }
interface Tile { readonly gx: number; readonly gy: number }
interface Registro extends Tile { readonly density: number; readonly anchorX: number; readonly anchorY: number; readonly tilePx: number }
interface Celula extends Tile {
  x0: number; y0: number; centro: number[]; alfaCentro: number; centroCoberto: boolean;
  pixelsCobertos: number; pixelsDaCelula: number; fracaoCoberta: number;
}
interface Relatorio {
  alfaMinimo: number; ladoRaster: number; totalTiles: number; centrosCobertos: number;
  centrosDescobertos: number[][]; pixelsCobertos: number; pixelsDasCelulas: number; celulas: Celula[];
}
export function auditarCobertura(imagem: Imagem, tiles: readonly Tile[], registro: Registro, alfaMinimo: number): Relatorio;
export function exigirCentrosCobertos(relatorio: Relatorio): void;
