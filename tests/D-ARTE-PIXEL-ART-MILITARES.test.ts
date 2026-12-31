import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import { assetDaCamada, type Manifesto } from '../src/tela/manifesto';

const real = JSON.parse(readFileSync('assets/manifest.json', 'utf8')) as Manifesto;

describe('D-ARTE-PIXEL-ART-MILITARES — o atlas de depuracao vence o real do mesmo tipo', () => {

  it('o cabra e o obreiro novos tem atlas com a acao deles (atacar, trabalhar)', () => {
    expect(Object.keys(assetDaCamada(real, 'unidade', 'militia')?.animacoes ?? {})).toContain('atacar');
    expect(Object.keys(assetDaCamada(real, 'unidade', 'laborer')?.animacoes ?? {})).toContain('trabalhar');
  });
});
