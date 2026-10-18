// I-ENTREGA-SUITE-MAIS-RAPIDA (aceites 2 e 3) — o `shot:todos` lista so a raiz de `tools/shots/` (a pasta `arquivo` fica
// de fora), e todo roteiro, da raiz e do arquivo, carrega: os `require` reescritos resolvem.
import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { listarRoteiros } from '../tools/shot-todos-regra.js';

const carregar = createRequire(import.meta.url);

describe('I-ENTREGA-SUITE-MAIS-RAPIDA', () => {
  it('aceite 2: o shot:todos nao lista a pasta do arquivo nem os roteiros dela', () => {
    const raiz = readdirSync('tools/shots');
    const arquivados = readdirSync('tools/shots/arquivo').filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
    const lista = listarRoteiros(raiz);
    expect(lista).not.toContain('arquivo');
    expect(arquivados.length).toBeGreaterThan(0);
    for (const n of arquivados) expect(lista, n).not.toContain(n);
  });

  it('aceite 3: todo roteiro carrega e exporta o roteiro', () => {
    for (const pasta of ['tools/shots', 'tools/shots/arquivo']) {
      for (const f of readdirSync(pasta).filter((x) => x.endsWith('.js') && !x.startsWith('_'))) {
        const modulo = carregar(`../${pasta}/${f}`) as { roteiro?: unknown };
        expect(typeof modulo.roteiro, `${pasta}/${f}`).toBe('function');
      }
    }
  });
});
