/**
 * F18c-1c — o guarda da corrida transladada (`npm run test:transladado`).
 *
 * Ela so protege se a troca de fato aconteceu: se o caminho de um dos tres JSON
 * mudar, o plugin nao casa, a suite roda no mundo versionado e passa por
 * vacuidade. Na corrida transladada, este arquivo confere que o que a suite ve
 * — por `import` E por `fs` — e o mundo versionado andado de +K. Na corrida
 * normal, confere que a translacao NAO vazou.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import apoio from '../data/apoio-geologico-serra-pintada.json';
import serra from '../data/serra-oeste-pintada-piloto.json';
import { alturasDoMapa } from '../src/render/relevo';
import { especieNoTile, origemDoSorteio } from '../src/sim/caatinga';
import { gameData } from '../src/sim/data';
import { ancoraDaVila } from './helpers/ancoras';

interface Versionado {
  readonly k: number;
  readonly largura: number;
  readonly altura: number;
  readonly predios: readonly { id: string; gx: number; gy: number }[];
}

const bruto = process.env['CANGACO_MUNDO_VERSIONADO'];
const lidoPorFs = (): { largura: number; altura: number } =>
  JSON.parse(readFileSync('data/maps/sertao-128.json', 'utf8')) as { largura: number; altura: number };

describe('F18c-1c — o mundo que a suite ve', () => {
  if (bruto === undefined) {
    it('corrida normal: import e fs leem o MESMO mapa, sem translacao', () => {
      expect(process.env['CANGACO_TRANSLADO_K']).toBeUndefined();
      const { largura, altura } = lidoPorFs();
      const fs = { largura, altura };
      expect({ largura: gameData.mapa.largura, altura: gameData.mapa.altura }).toEqual(fs);
      expect(gameData.terreno.mapaPadrao).toEqual(fs);
      expect(origemDoSorteio('tree')).toEqual({ gx: 0, gy: 0 });
    });
    return;
  }
  const v = JSON.parse(bruto) as Versionado;

  it('corrida transladada: K e positivo', () => {
    expect(v.k).toBeGreaterThan(0);
  });

  it('o mapa importado cresceu de K, e o tamanho declarado acompanha', () => {
    expect(gameData.mapa.largura).toBe(v.largura + v.k);
    expect(gameData.mapa.altura).toBe(v.altura + v.k);
    expect(gameData.terreno.mapaPadrao).toEqual({ largura: v.largura + v.k, altura: v.altura + v.k });
  });

  it('a vila importada andou de +K, e a ancora dos testes com ela', () => {
    const esperado = v.predios.map((p) => ({ id: p.id, gx: p.gx + v.k, gy: p.gy + v.k }));
    expect(gameData.economia.estadoInicial.predios.map((p) => ({ id: p.id, gx: p.gx, gy: p.gy }))).toEqual(esperado);
    const armazem = esperado.find((p) => p.id === 'storehouse');
    expect(ancoraDaVila()).toEqual({ gx: armazem?.gx, gy: armazem?.gy });
  });

  // K-TERRENO-MUNDO-DESLOCADO
  it('a mata andou inteira: cada arvore tem a especie que tinha, e a serra pintada continua sobre a serra', () => {
    const raiz = { ...gameData, recursos: { ...gameData.recursos, tipos: { ...gameData.recursos.tipos } } };
    const arvore = gameData.recursos.tipos['tree'];
    if (arvore?.especies == null) throw new Error('a arvore perdeu as especies');
    raiz.recursos.tipos['tree'] = { ...arvore, especies: { ...arvore.especies, origem: { gx: 0, gy: 0 } } };
    expect(origemDoSorteio('tree')).toEqual({ gx: v.k, gy: v.k });
    const recurso = { tipo: 'tree' };
    for (const [gx, gy] of gameData.mapa.recursos['tree'] ?? []) {
      expect(especieNoTile(gx, gy, recurso), `${gx},${gy}`).toBe(especieNoTile(gx - v.k, gy - v.k, recurso, raiz));
    }
    const { linhas, legenda } = gameData.mapa;
    for (const t of serra.tiles) expect(legenda[linhas[t.gy]?.[t.gx] ?? '']).toBe('montanha');
    expect(apoio.geometria).toMatchObject({ gx: serra.tiles[0]!.gx - 1, gy: serra.tiles[0]!.gy - 1 });
  });

  it('a altura de render cresceu com o mapa, e a faixa nova repete a borda', () => {
    const a = alturasDoMapa(gameData.mapa.id);
    expect([a.largura, a.altura]).toEqual([gameData.mapa.largura + 1, gameData.mapa.altura + 1]);
    for (let y = 0; y < a.altura; y += 1) expect(a.h[y * a.largura]).toBe(a.h[y * a.largura + v.k]);
  });

  it('o que se le por fs e o mesmo mundo transladado do import', () => {
    expect(lidoPorFs()).toMatchObject({ largura: v.largura + v.k, altura: v.altura + v.k });
  });
});
