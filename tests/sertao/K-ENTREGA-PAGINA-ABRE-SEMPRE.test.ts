// K-ENTREGA-PAGINA-ABRE-SEMPRE: o servidor das provas nao fecha conexao ociosa, e a espera escrita e a que vale.
import { readdirSync, readFileSync } from 'node:fs';

import path from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = path.resolve(__dirname, '../..');
const ler = (f: string) => readFileSync(path.join(RAIZ, f), 'utf8');
const ROTEIROS = readdirSync(path.join(RAIZ, 'tools/shots')).filter((f) => f.startsWith('K-') && f.endsWith('.js'));

/** Os argumentos de cada `waitForFunction(...)`, separados no nivel de fora. */
function argumentos(texto: string): string[][] {
  return [...texto.matchAll(/waitForFunction\(/g)].map((m) => {
    const args = ['']; let nivel = 1; let aspas = '';
    for (let i = m.index + m[0].length; i < texto.length; i += 1) {
      const c = texto[i] ?? '';
      if (aspas !== '') { if (c === '\\') { args[args.length - 1] += c + (texto[i + 1] ?? ''); i += 1; continue; } if (c === aspas) aspas = ''; }
      else if ('\'"`'.includes(c)) aspas = c;
      else if ('([{'.includes(c)) nivel += 1;
      else if (')]}'.includes(c)) { nivel -= 1; if (nivel === 0) break; }
      else if (c === ',' && nivel === 1) { args.push(''); continue; }
      args[args.length - 1] += c;
    }
    return args.map((a) => a.trim()).filter((a) => a !== '');
  });
}
/** `(funcao, { timeout })`: o prazo entra como argumento da funcao, e vale o padrao de 30 s. */
const prazoNoLugarErrado = (texto: string) => argumentos(texto).filter((a) => a.length === 2 && /^\{\s*(timeout|polling)\b/.test(a[1] ?? ''));

describe('K-ENTREGA-PAGINA-ABRE-SEMPRE', () => {
  it('o leitor separa os argumentos e enxerga o prazo no lugar errado', () => {
    expect(argumentos('p.waitForFunction((s) => f(s, [1, 2]), null, { timeout: 5 })')).toEqual([['(s) => f(s, [1, 2])', 'null', '{ timeout: 5 }']]);
    expect(prazoNoLugarErrado("p.waitForFunction(() => q('a, b)'), { timeout: 60_000 })")).toHaveLength(1);
    expect(prazoNoLugarErrado('p.waitForFunction(() => 1, null, { timeout: 60_000 })')).toHaveLength(0);
  });

  it('nos roteiros da reconstrucao, o prazo escrito e o que vale', () => {
    expect(ROTEIROS.length).toBeGreaterThanOrEqual(4);
    expect(ROTEIROS.filter((f) => prazoNoLugarErrado(ler(`tools/shots/${f}`)).length > 0)).toEqual([]);
  });

  it('o servidor proprio de paginas.mjs tambem nao fecha', () => {
    expect(ler('tools/sertao/paginas.mjs')).toMatch(/servidor\.keepAliveTimeout = 0;/);
  });

  it.each(['tools/shot.js', 'tools/sertao/navegador.mjs', 'tools/sertao/alocacao.mjs', 'tools/sertao/paginas.mjs'])('%s usa o navegador como ele e', (f) => {
    expect(ler(f)).not.toMatch(/--disable-features|argumentosDaConexao/);
  });
});
