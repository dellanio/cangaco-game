import { DataTexture, LinearFilter, RedFormat } from 'three';
import type { Modelo } from '../materia/glb';
import { ALTURA_DO_SOL } from './luz';

const LADO = 96;
const COLUNAS = 8;
const RAZAO = 1.12 / Math.tan(ALTURA_DO_SOL * Math.PI / 180);

/** Rasteriza uma única vez, em coordenadas locais. Cada quadro cobre seis
 * células, de -3 a +3 no eixo X e de -4 a +2 em Z. A direção é a do sol.
 * A máscara acompanha o relevo e só é usada por casas prontas e intactas. */
function projetar(predios: ReadonlyMap<string, Modelo>) {
  const largura = LADO * COLUNAS;
  const altura = LADO * Math.max(1, Math.ceil(predios.size / COLUNAS));
  const pixels = new Uint8Array(largura * altura);
  const indices = new Map<string, number>();
  for (const [nome, modelo] of predios) {
    const g = modelo.niveis[0]!;
    const p = g.getAttribute('position'), dados = g.getAttribute('aDados');
    const ids = g.index!;
    const indice = indices.size;
    const base = Math.floor(indice / COLUNAS) * LADO * largura + (indice % COLUNAS) * LADO;
    indices.set(nome, indice + 1);
    const x = (i: number) => (p.getX(i) + 3) * LADO / 6;
    const z = (i: number) => (p.getZ(i) - p.getY(i) * RAZAO + 4) * LADO / 6;
    for (let k = 0; k < ids.count; k += 3) {
      const a = ids.getX(k), b = ids.getX(k + 1), c = ids.getX(k + 2);
      if (dados.getY(a) === 0 || dados.getZ(a) < 1) continue;
      const ax = x(a), az = z(a), bx = x(b), bz = z(b), cx = x(c), cz = z(c);
      const dx = bx - ax, dz = bz - az, ex = cx - ax, ez = cz - az;
      const area = dx * ez - dz * ex;
      if (Math.abs(area) < 0.0001) continue;
      const fimX = Math.min(LADO - 1, Math.max(ax, bx, cx));
      const fimZ = Math.min(LADO - 1, Math.max(az, bz, cz));
      for (let j = Math.max(0, Math.floor(Math.min(az, bz, cz))); j <= fimZ; j++) {
        for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i <= fimX; i++) {
          const u = ((i + 0.5 - ax) * ez - (j + 0.5 - az) * ex) / area;
          const v = ((j + 0.5 - az) * dx - (i + 0.5 - ax) * dz) / area;
          if (u >= 0 && v >= 0 && u + v <= 1) pixels[base + j * largura + i] = 255;
        }
      }
    }
  }
  return { pixels, largura, altura, indices };
}

// O acervo é imutável. Partidas que o compartilham reutilizam os pixels,
// mas cada mundo controla a vida da sua própria textura na GPU.
const cache = new WeakMap<ReadonlyMap<string, Modelo>, ReturnType<typeof projetar>>();
export function sombrasDosPredios(predios: ReadonlyMap<string, Modelo>) {
  let mapa = cache.get(predios);
  if (!mapa) {
    mapa = projetar(predios);
    cache.set(predios, mapa);
  }
  const { pixels, largura, altura, indices } = mapa;
  const textura = new DataTexture(pixels, largura, altura, RedFormat);
  textura.magFilter = textura.minFilter = LinearFilter;
  return { indices, textura };
}
