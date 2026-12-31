import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

import manifesto from '../assets/manifest.json';
const require = createRequire(import.meta.url);
const { decodePng } = require('../skills/pianco-sprite-tools/scripts/png-rgba.mjs') as { decodePng: (b: Uint8Array) => { width: number; height: number; data: Uint8Array } };

describe('I-ARTE-PEIXES-PENDURADOS-NA-BODEGA', () => {
  it('base original com hash, alpha limpo e peixe vertical de 32x80', () => {
    const e = manifesto.assets.find(a => a.tipo === 'pilha' && a.id === 'fish')!;
    const p = decodePng(readFileSync(`assets/${e.estados.unidade}`));
    expect([p.width, p.height]).toEqual([32, 80]);
    expect(e.tamanho).toEqual([p.width, p.height]);
    expect(e.anchor).toEqual([0.5, 1]);
    expect(p.data[3]).toBe(0);
    expect(p.data.some((v, i) => i % 4 === 3 && v >= 128)).toBe(true);
    const registro = JSON.parse(readFileSync('assets/base/fish-stock/geracao.json', 'utf8')) as { sha256: string };
    expect(createHash('sha256').update(readFileSync(`assets/${e.origem.base}`)).digest('hex')).toBe(registro.sha256);
  });
});
