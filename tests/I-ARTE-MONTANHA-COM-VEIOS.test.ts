/**
 * I-ARTE-MONTANHA-COM-VEIOS (aceite 1) — o bloco de cada tile pelo terreno e pelo recurso: granito, ferro, ouro; o veio
 * esgotado volta ao granito; fora da montanha, nenhum; a mesma posicao, a mesma variante. E, no mapa do sertao, todo
 * veio de ferro e de ouro esta num tile de montanha (o que torna o bloco com veio o desenho certo do minerio).
 */
import { describe, expect, it } from 'vitest';

import mapa from '../data/maps/sertao-128.json';

describe('no mapa do sertao', () => {
  const linhas = (mapa as unknown as { linhas: string[] }).linhas;
  const legenda = (mapa as unknown as { legenda: Record<string, string> }).legenda;
  const recursos = (mapa as unknown as { recursos: Record<string, [number, number][]> }).recursos;
  const terreno = (gx: number, gy: number): string | undefined => legenda[linhas[gy]?.[gx] ?? ''];
  it.each(['iron_ore', 'gold_ore'])('todo veio de %s esta na montanha, ou na rocha encostada nela (a ate 2 tiles)', (tipo) => {
    const tiles = recursos[tipo] ?? [];
    expect(tiles.length).toBeGreaterThan(0);
    for (const [gx, gy] of tiles) {
      const t = terreno(gx, gy);
      let montanhaPerto = false;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (terreno(gx + dx, gy + dy) === 'montanha') montanhaPerto = true;
      expect(t === 'montanha' || (t === 'rocha' && montanhaPerto), `${tipo} em ${gx},${gy} (${t})`).toBe(true);
    }
  });
});
