// I-ENTREGA-SUITE-MAIS-RAPIDA (aceite 3) — todo roteiro de `tools/shots/` carrega: os `require` resolvem.
import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const carregar = createRequire(import.meta.url);

describe('I-ENTREGA-SUITE-MAIS-RAPIDA', () => {

  it('aceite 3: todo roteiro carrega e exporta o roteiro', () => {
    for (const f of readdirSync('tools/shots').filter((x) => x.endsWith('.js') && !x.startsWith('_'))) {
      const modulo = carregar(`../tools/shots/${f}`) as { roteiro?: unknown };
      expect(typeof modulo.roteiro, f).toBe('function');
    }
  });
});
