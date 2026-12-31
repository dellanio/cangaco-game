/**
 * I-TELA-COMENSAIS-NA-BODEGA — quem esta `comendo` aparece sentado a mesa da Bodega, um por lugar do manifesto.
 * A parte pura (quem senta, o quadro) e a regra do manifesto; a captura e do roteiro.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { LugarDeComensal } from '../src/tela/manifesto';
import { LACOS_DO_COMENSAL, LACO_DO_COMENSAL } from '../src/tela/manifesto-camadas';

interface Entrada { id: string; tipo: string; footprint: [number, number]; estados: Record<string, string>; ancoras?: { comensais?: LugarDeComensal[] } }
const manifesto = JSON.parse(readFileSync('assets/manifest.json', 'utf8')) as { assets: Entrada[] };
const inn = manifesto.assets.find((a) => a.id === 'inn' && a.tipo === 'predio');
const LUGARES = inn?.ancoras?.comensais ?? [];

describe('I-TELA-COMENSAIS-NA-BODEGA', () => {
  it('o manifesto: quatro lugares na Bodega, e o comensal com o laco comer de 4 quadros em PNG', () => {
    expect(LUGARES.length).toBe(4);
    const comensal = manifesto.assets.find((a) => a.id === 'comensal' && a.tipo === 'trabalho');
    const n = LACOS_DO_COMENSAL[LACO_DO_COMENSAL] ?? 0;
    expect(Object.keys(comensal?.estados ?? {}).sort()).toEqual(Array.from({ length: n }, (_, i) => `${LACO_DO_COMENSAL}_${i + 1}`));
  });
});
