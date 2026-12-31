import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { configDoMapa } from '../src/tela/mapa';
import { gameData } from '../src/sim/data';

describe('F04 — tile vem de data/terrain.json, nao hardcoded', () => {
  it('configDoMapa.tilePx bate com gameData.terreno.tilePx', () => {
    expect(configDoMapa.tilePx).toBe(gameData.terreno.tilePx);
    expect(gameData.terreno.tilePx).toBe(64); // rastreado ate data/terrain.json: tile_px
  });

  it('configDoMapa.largura/altura batem com gameData.terreno.mapaPadrao', () => {
    expect(configDoMapa.largura).toBe(gameData.terreno.mapaPadrao.largura);
    expect(configDoMapa.altura).toBe(gameData.terreno.mapaPadrao.altura);
  });

  it('larguraPx/alturaPx sao o produto direto, sem arredondamento escondido', () => {
    expect(configDoMapa.larguraPx).toBe(configDoMapa.largura * configDoMapa.tilePx);
    expect(configDoMapa.alturaPx).toBe(configDoMapa.altura * configDoMapa.tilePx);
  });
});

/**
 * Os arquivos de `tela/` que sao aritmetica pura: prometem ZERO import no
 * proprio comentario, e e essa promessa que os mantem fora da regra dos funis —
 * eles nao leem `sim/data` porque nao leem NADA. Generalizada na F17d: ate ela,
 * so `grid.ts` era verificado, e os outros dois prometiam sem prova.
 */
const ARITMETICA_PURA_EM_TELA = [
  join('src', 'tela', 'estagio-obra.ts'),
  join('src', 'tela', 'medidor-obra.ts'),
  join('src', 'tela', 'nivelamento-obra.ts'),
];

function arquivosPurosComImport(): string[] {
  return ARITMETICA_PURA_EM_TELA.filter((f) => /^\s*import\b/m.test(readFileSync(f, 'utf-8')));
}

describe('F04 — guardas estruturais', () => {
  it('os arquivos de aritmetica pura de src/tela/ nao importam nada', () => {
    expect(arquivosPurosComImport()).toEqual([]);
  });
});
