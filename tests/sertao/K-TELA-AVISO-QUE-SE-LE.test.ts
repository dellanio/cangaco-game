// O balao da casa parada se le na aproximacao de abertura, o da gente e menor, e o de uma casa nao tapa o da vizinha.
// A legenda do chao riscado e provada na pagina de verdade, em tools/sertao/telas.mjs.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/sim/state';
import { DESENHO_NA_PLACA, PLACA_DA_GENTE, tamanhoDaPlaca } from '../../src/three/sertao/sinais/placas';
import { projetar } from '../../src/three/sertao/visao/camera';
import { abrirTela } from './apoio';

/** O papel pintado, com a moldura e sem o bico, em 96 avos do quadro da placa: o menor lado e a altura. */
const PAPEL = { meio: 42.5, alto: 2.5, baixo: 77.5 };
const vila = (JSON.parse(readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8')) as { estado: GameState }).estado;

describe('K-TELA-AVISO-QUE-SE-LE', () => {
  it.each([[44, 40, 26], [80, 54, 34]])('a %i px por celula o balao da casa tem %i px de lado, e a mercadoria %i', (px, lado, desenho) => {
    const quadro = tamanhoDaPlaca(px);
    expect((quadro * (PAPEL.baixo - PAPEL.alto)) / 96).toBeGreaterThanOrEqual(lado);
    expect((quadro * DESENHO_NA_PLACA) / 96).toBeGreaterThanOrEqual(desenho);
    expect(PLACA_DA_GENTE).toBeLessThan(0.7);
  });

  it('de longe o balao nao encolhe a ponto de sumir, e de perto para de crescer', () => {
    const tamanhos = [16, 22, 30, 44, 60, 80, 100, 140].map(tamanhoDaPlaca);
    expect(tamanhos[0]).toBeGreaterThanOrEqual(38);
    tamanhos.forEach((t, i) => { if (i > 0) expect(t).toBeGreaterThanOrEqual(tamanhos[i - 1]!); });
    expect(tamanhos.at(-1)).toBeLessThanOrEqual(76);
  });

  it.each([44, 80])('na vila da regua, a %i px, os baloes de duas casas nao se cobrem', (px) => {
    const t = abrirTela(0, 33, 34, px);
    t.passo(vila); t.quadro();
    const vista = { x: 33, z: 34, pxPorCelula: px, largura: 1920, altura: 1080, inclinacao: 52 };
    const T = tamanhoDaPlaca(px);
    // como se toda casa a vista estivesse parada ao mesmo tempo: e o pior caso
    const caixas = [...t.mundo.predios.naTela.values()].map((v) => {
      const p = t.mundo.placas.lugar(v.id)!;
      const s = projetar(vista, p.x, p.y, p.z);
      const de = (n: number): number => s.y + ((n - 96 * 0.94) / 96) * T;
      return { id: `${v.tipo}:${v.id}`, x0: s.x - (PAPEL.meio / 96) * T, x1: s.x + (PAPEL.meio / 96) * T, y0: de(PAPEL.alto), y1: de(PAPEL.baixo) };
    });
    expect(caixas.length).toBeGreaterThan(8);
    const cobertas = caixas.flatMap((a, i) => caixas.slice(i + 1).filter((b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1).map((b) => `${a.id} x ${b.id}`));
    expect(cobertas).toEqual([]);
  });
});
