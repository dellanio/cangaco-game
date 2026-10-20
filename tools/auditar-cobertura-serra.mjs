import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';
import { argv } from 'node:process';
import { decodePng, encodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

/** Geometria do PNG projetada no mundo; nao confundir com colisao ou perspectiva 3D. */
export function auditarCobertura(imagem, tiles, registro, alfaMinimo) {
  const { width, height, data } = imagem;
  const { gx, gy, density, anchorX, anchorY, tilePx } = registro;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 ||
      !(data instanceof Uint8Array) || data.length !== width * height * 4) throw Error('RGBA invalido');
  if (![gx, gy, density, anchorX, anchorY, tilePx].every(Number.isFinite) || density <= 0 || tilePx <= 0 ||
      anchorX < 0 || anchorX > 1 || anchorY < 0 || anchorY > 1 ||
      !Number.isInteger(alfaMinimo) || alfaMinimo < 1 || alfaMinimo > 255) throw Error('Registro invalido');
  const lado = density * tilePx;
  const origemX = width * anchorX, origemY = height * anchorY;
  if (!Number.isInteger(lado) || !Number.isInteger(origemX) || !Number.isInteger(origemY)) {
    throw Error('Auditoria exige registro integral no raster, sem arredondamento oculto');
  }
  const vistos = new Set();
  const alfa = (x, y) => x < 0 || x >= width || y < 0 || y >= height ? 0 : data[(y * width + x) * 4 + 3];
  const celulas = tiles.map(tile => {
    if (!Number.isInteger(tile.gx) || !Number.isInteger(tile.gy)) throw Error('Tile invalido');
    const chave = `${tile.gx},${tile.gy}`;
    if (vistos.has(chave)) throw Error('Tile repetido');
    vistos.add(chave);
    const x0 = (tile.gx - gx) * lado + origemX, y0 = (tile.gy - gy) * lado + origemY;
    if (!Number.isInteger(x0) || !Number.isInteger(y0)) throw Error('Tile fora do registro integral');
    const cx = Math.floor(x0 + lado / 2), cy = Math.floor(y0 + lado / 2);
    let pixelsCobertos = 0;
    for (let y = y0; y < y0 + lado; y++) for (let x = x0; x < x0 + lado; x++) {
      if (alfa(x, y) >= alfaMinimo) pixelsCobertos++;
    }
    return { gx: tile.gx, gy: tile.gy, x0, y0, centro: [cx, cy], alfaCentro: alfa(cx, cy),
      centroCoberto: alfa(cx, cy) >= alfaMinimo, pixelsCobertos,
      pixelsDaCelula: lado * lado, fracaoCoberta: pixelsCobertos / (lado * lado) };
  });
  return { alfaMinimo, ladoRaster: lado, totalTiles: celulas.length,
    centrosCobertos: celulas.filter(t => t.centroCoberto).length,
    centrosDescobertos: celulas.filter(t => !t.centroCoberto).map(t => [t.gx, t.gy]),
    pixelsCobertos: celulas.reduce((s, t) => s + t.pixelsCobertos, 0),
    pixelsDasCelulas: celulas.length * lado * lado, celulas };
}

/** Guarda necessaria para um futuro apoio; nao garante estetica nem cobertura integral. */
export function exigirCentrosCobertos(relatorio) {
  if (!relatorio.totalTiles || relatorio.centrosDescobertos.length) {
    throw Error(`Apoio insuficiente: ${relatorio.centrosDescobertos.length}/${relatorio.totalTiles} centros descobertos`);
  }
}

function main(destino) {
  if (!destino) throw Error('Informe o diretorio de evidencia (fora dos assets)');
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const configBytes = readFileSync(resolve(raiz, 'data/serra-oeste-pintada-piloto.json'));
  const cfg = JSON.parse(configBytes);
  const corpo = cfg.images.find(i => i.key === cfg.body.key);
  const bytes = readFileSync(resolve(raiz, 'assets', corpo.file));
  const imagem = decodePng(bytes);
  const registro = { ...cfg.body, tilePx: cfg.referenceTilePx };
  const relatorio = auditarCobertura(imagem, cfg.tiles, registro, 128);
  const sha = b => createHash('sha256').update(b).digest('hex');
  const saida = { escopo: 'Diagnostico do corpo isolado; nao aprova apoio nem altera o jogo',
    imagem: corpo.file, sha256Imagem: sha(bytes), sha256Registro: sha(configBytes), registro, ...relatorio };
  mkdirSync(destino, { recursive: true });
  writeFileSync(resolve(destino, 'serra-oeste-cobertura.json'), JSON.stringify(saida, null, 2) + '\n');
  const grade = relatorio.celulas.map(t => {
    const cor = t.centroCoberto ? '#45c985' : '#ff4757';
    return `<rect x="${t.x0}" y="${t.y0}" width="${relatorio.ladoRaster}" height="${relatorio.ladoRaster}" fill="none" stroke="${cor}" stroke-width="2"/><circle cx="${t.centro[0]}" cy="${t.centro[1]}" r="6" fill="${cor}"/><text x="${t.x0 + 6}" y="${t.y0 + 20}" fill="${cor}" stroke="#111" stroke-width="0.5" font-size="16">${t.gx},${t.gy}: ${(t.fracaoCoberta * 100).toFixed(1)}%</text>`;
  }).join('\n');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${imagem.width}" height="${imagem.height}" viewBox="0 0 ${imagem.width} ${imagem.height}"><rect width="100%" height="100%" fill="#242424"/><image width="${imagem.width}" height="${imagem.height}" href="data:image/png;base64,${Buffer.from(bytes).toString('base64')}"/>${grade}<text x="12" y="26" fill="white" font-size="16">DIAGNOSTICO: vermelho = centro descoberto. Nao e arte nem colisao.</text></svg>`;
  writeFileSync(resolve(destino, 'serra-oeste-cobertura.svg'), svg);
  // Diagrama de medicao: copia anotada, nunca textura do jogo ou referencia de arte.
  const anotada = { ...imagem, data: new Uint8Array(imagem.data) };
  const ponto = (x, y, cor) => {
    if (x < 0 || y < 0 || x >= imagem.width || y >= imagem.height) return;
    anotada.data.set(cor, (y * imagem.width + x) * 4);
  };
  for (const t of relatorio.celulas) {
    const cor = t.centroCoberto ? [69, 201, 133, 255] : [255, 71, 87, 255];
    for (let k = 0; k < relatorio.ladoRaster; k++) {
      ponto(t.x0 + k, t.y0, cor); ponto(t.x0 + k, t.y0 + relatorio.ladoRaster - 1, cor);
      ponto(t.x0, t.y0 + k, cor); ponto(t.x0 + relatorio.ladoRaster - 1, t.y0 + k, cor);
    }
    for (let k = -6; k <= 6; k++) {
      ponto(t.centro[0] + k, t.centro[1], cor); ponto(t.centro[0], t.centro[1] + k, cor);
    }
  }
  writeFileSync(resolve(destino, 'serra-oeste-cobertura-diagnostico.png'), encodePng(anotada));
  return saida;
}

if (argv[1] && import.meta.url === pathToFileURL(resolve(argv[1])).href) main(argv[2]);

