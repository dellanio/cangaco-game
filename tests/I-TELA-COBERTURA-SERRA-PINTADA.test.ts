import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { auditarCobertura, exigirCentrosCobertos } from '../tools/auditar-cobertura-serra.mjs';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import cfg from '../data/serra-oeste-pintada-piloto.json';

const registro = { gx: 0, gy: 0, density: 1, tilePx: 4, anchorX: 0, anchorY: 0 };
function imagem(alfa: number) {
  const data = new Uint8Array(4 * 4 * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = alfa;
  return { width: 4, height: 4, data };
}
const tile = [{ gx: 0, gy: 0 }];
describe('I-TELA-COBERTURA-SERRA-PINTADA — cobertura do corpo isolado', () => {
  it('transparente recusa o apoio e opaca cobre a celula inteira', () => {
    const vazia = auditarCobertura(imagem(0), tile, registro, 128);
    expect(vazia.centrosDescobertos).toEqual([[0, 0]]);
    expect(vazia.celulas[0]!.fracaoCoberta).toBe(0);
    expect(() => exigirCentrosCobertos(vazia)).toThrow('1/1 centros');
    const cheia = auditarCobertura(imagem(255), tile, registro, 128);
    expect(cheia.pixelsCobertos).toBe(16);
    expect(cheia.celulas[0]!.fracaoCoberta).toBe(1);
    expect(() => exigirCentrosCobertos(cheia)).not.toThrow();
  });
  it('o limiar de alfa nao confunde 127 com 128', () => {
    expect(auditarCobertura(imagem(127), tile, registro, 128).centrosCobertos).toBe(0);
    expect(auditarCobertura(imagem(128), tile, registro, 128).centrosCobertos).toBe(1);
  });
  it('area fora do canvas conta no denominador e tem alfa zero', () => {
    const r = auditarCobertura(imagem(255), tile, { ...registro, gx: 0.5 }, 128);
    expect(r.celulas[0]!.x0).toBe(-2);
    expect(r.celulas[0]!.fracaoCoberta).toBe(0.5);
    expect(r.celulas[0]!.centro).toEqual([0, 2]);
    const fora = auditarCobertura(imagem(255), [{ gx: 1, gy: 0 }], registro, 128);
    expect(fora.centrosCobertos).toBe(0);
    expect(fora.pixelsCobertos).toBe(0);
  });
  it('mudar anchor muda a projecao; centro coberto nao significa celula coberta', () => {
    const img = imagem(0);
    img.data[(2 * 4 + 2) * 4 + 3] = 255;
    const r = auditarCobertura(img, tile, registro, 128);
    expect(r.centrosCobertos).toBe(1);
    expect(r.celulas[0]!.fracaoCoberta).toBe(1 / 16);
    expect(auditarCobertura(img, tile, { ...registro, anchorX: 0.5 }, 128).centrosCobertos).toBe(0);
  });
  it('recusa RGBA, registro, limiar e duplicata invalidos', () => {
    expect(() => auditarCobertura({ ...imagem(0), data: new Uint8Array(1) }, tile, registro, 128)).toThrow('RGBA');
    for (const alteracao of [{ density: 0 }, { anchorX: 2 }, { gy: NaN }, { tilePx: 0 }, { anchorX: 0.1 }]) {
      expect(() => auditarCobertura(imagem(0), tile, { ...registro, ...alteracao }, 128)).toThrow();
    }
    for (const alfa of [0, 256, NaN, 127.5]) expect(() => auditarCobertura(imagem(0), tile, registro, alfa)).toThrow();
    expect(() => auditarCobertura(imagem(0), [...tile, ...tile], registro, 128)).toThrow('repetido');
    expect(() => auditarCobertura(imagem(0), [{ gx: 0.1, gy: 0 }], registro, 128)).toThrow('Tile');
    expect(() => exigirCentrosCobertos(auditarCobertura(imagem(255), [], registro, 128))).toThrow();
  });
  it('mede os 39 tiles reais e acusa as 11 lacunas sem aprovar a arte atual', () => {
    const bytes = readFileSync('assets/' + cfg.images[0]!.file), img = decodePng(bytes);
    const hash = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
    const antes = hash(img.data), posicoes = JSON.stringify(cfg);
    const r = auditarCobertura(img, cfg.tiles, { ...cfg.body, tilePx: cfg.referenceTilePx }, 128);
    expect(r.totalTiles).toBe(39);
    expect(r.centrosCobertos).toBe(28);
    // contados do canto noroeste da serra, que fica em (8, 32) no mapa publicado
    const x0 = Math.min(...cfg.tiles.map(t => t.gx)), y0 = Math.min(...cfg.tiles.map(t => t.gy));
    expect(r.centrosDescobertos.map(([gx, gy]) => [gx! - x0, gy! - y0])).toEqual([[0,0],[4,0],[0,1],[4,1],[0,2],[0,3],[0,5],[0,6],[1,6],[4,6],[5,6]]);
    expect(() => exigirCentrosCobertos(r)).toThrow('11/39 centros');
    expect(auditarCobertura(img, cfg.tiles, { ...cfg.body, tilePx: cfg.referenceTilePx }, 128)).toEqual(r);
    expect(hash(img.data)).toBe(antes);
    expect(JSON.stringify(cfg)).toBe(posicoes);
  });
});

