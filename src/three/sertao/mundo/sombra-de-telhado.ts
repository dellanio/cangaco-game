import { DataTexture, LinearFilter, RedFormat } from 'three';
import { camadaDe } from '../materia/texturas';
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
  // A metade inferior reúne contato fino e a perda de luz difusa junto à casa.
  // Mesma grade e filtro linear, sem uma segunda textura ou passagem.
  const deslocamento = largura * altura;
  const pixels = new Uint8Array(2 * deslocamento);
  const indices = new Map<string, number>();
  const areia = camadaDe('areia');
  const cobertura = new Uint8Array(LADO * LADO);
  const parcial = new Float32Array(LADO * LADO);
  for (const [nome, modelo] of predios) {
    cobertura.fill(0);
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
      // O piso de areia é o receptor. Incluí-lo carimba um retângulo opaco no largo.
      if (dados.getX(a) === areia && Math.max(p.getY(a), p.getY(b), p.getY(c)) < 0.1) continue;
      const ax = x(a), az = z(a), bx = x(b), bz = z(b), cx = x(c), cz = z(c);
      const dx = bx - ax, dz = bz - az, ex = cx - ax, ez = cz - az;
      const area = dx * ez - dz * ex;
      if (Math.abs(area) < 0.0001) continue;
      const ha = p.getY(a), hb = p.getY(b), hc = p.getY(c);
      const baixo = Math.min(ha, hb, hc) < 0.14;
      const fimX = Math.min(LADO - 1, Math.max(ax, bx, cx));
      const fimZ = Math.min(LADO - 1, Math.max(az, bz, cz));
      for (let j = Math.max(0, Math.floor(Math.min(az, bz, cz))); j <= fimZ; j++) {
        for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i <= fimX; i++) {
          const u = ((i + 0.5 - ax) * ez - (j + 0.5 - az) * ex) / area;
          const v = ((j + 0.5 - az) * dx - (i + 0.5 - ax) * dz) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const pos = base + j * largura + i;
          pixels[pos] = 255;

          // Distância ao chão interpolada no triângulo projetado.
          const h = ha + u * (hb - ha) + v * (hc - ha);
          // Remover o deslocamento do sol para estimar o céu encoberto
          // no chão. O telhado já faz sombra ao norte na outra metade.
          const linha = Math.round(j + h * RAZAO * LADO / 6);
          if (h > 0.28 && linha >= 0 && linha < LADO) cobertura[linha * LADO + i] = 1;
          if (!baixo || h >= 0.14) continue;
          const apoio = pos + deslocamento;
          pixels[apoio] = 255;
        }
      }
    }
    // Atenuação curta ao redor de cada apoio, inclusive sob o alpendre.
    // Só os texels do núcleo propagam sombra. Os limites isolam cada casa.
    const inicio = base + deslocamento;
    // Duas somas deslizantes dão a fração de cobertura em uma vizinhança
    // de cerca de uma célula, sem custo por fragmento ou por quadro.
    const raio = 6;
    for (let j = 0; j < LADO; j++) {
      let soma = 0;
      for (let i = -raio; i < LADO; i++) {
        if (i + raio < LADO) soma += cobertura[j * LADO + i + raio]!;
        if (i > raio) soma -= cobertura[j * LADO + i - raio - 1]!;
        if (i >= 0) parcial[j * LADO + i] = soma;
      }
    }
    for (let i = 0; i < LADO; i++) {
      let soma = 0;
      for (let j = -raio; j < LADO; j++) {
        if (j + raio < LADO) soma += parcial[(j + raio) * LADO + i]!;
        if (j > raio) soma -= parcial[(j - raio - 1) * LADO + i]!;
        if (j < 0) continue;
        const pos = inicio + j * largura + i;
        const difusa = Math.round(177 * soma / ((2 * raio + 1) ** 2));
        pixels[pos] = Math.max(pixels[pos]!, difusa);
      }
    }
    for (let z = 0; z < LADO; z++) for (let x = 0; x < LADO; x++) {
      const apoio = inicio + z * largura + x;
      if (pixels[apoio] !== 255) continue;
      for (let dz = Math.max(-5, -z); dz <= Math.min(6, LADO - 1 - z); dz++) {
        for (let dx = Math.max(-5, -x); dx <= Math.min(5, LADO - 1 - x); dx++) {
          // Compensar o recuo da projeção junto ao chão.
          const d2 = dx * dx + (dz - 0.65) ** 2;
          const vizinho = apoio + dz * largura + dx;
          const escuro = Math.round(225 * Math.max(0, 1 - d2 / 21) / (1 + 0.21 * d2));
          pixels[vizinho] = Math.max(pixels[vizinho]!, escuro);
        }
      }
    }
  }
  return { pixels, largura, altura: altura * 2, indices };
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
  // Cada mundo recebe uma textura nova, inclusive quando os pixels vêm do cache.
  textura.needsUpdate = true;
  return { indices, textura };
}
