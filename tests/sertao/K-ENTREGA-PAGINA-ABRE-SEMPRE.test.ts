// K-ENTREGA-PAGINA-ABRE-SEMPRE: quem fotografa e mede abre o Chromium com o reenvio de conexao local ligado, e a espera escrita e a que vale.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { argumentosDaConexao, DO_PLAYWRIGHT } from '../../tools/_conexao-local.js';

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
    expect(ROTEIROS.length).toBeGreaterThanOrEqual(5);
    expect(ROTEIROS.filter((f) => prazoNoLugarErrado(ler(`tools/shots/${f}`)).length > 0)).toEqual([]);
  });

  it('a lista do Playwright copiada aqui e a do Playwright instalado', () => {
    const pacote = readFileSync(path.join(RAIZ, 'node_modules/playwright-core/lib/coreBundle.js'), 'utf8');
    const lista = /\n\s*disabledFeatures = \[([\s\S]*?)\n\s*\]\.filter\(Boolean\);/.exec(pacote)?.[1] ?? '';
    expect([...lista.replace(/^\s*\/\/.*$/gm, '').matchAll(/"([^"]+)"/g)].map((m) => m[1])).toEqual(DO_PLAYWRIGHT);
  });

  it('no Windows a lista leva o nosso ajuste e todos os do Playwright; fora dele nao muda nada', () => {
    expect(argumentosDaConexao('win32')).toEqual([`--disable-features=${[...DO_PLAYWRIGHT, 'EnableWindowsTcpLoopbackFastFail'].join(',')}`]);
    expect(argumentosDaConexao('linux')).toEqual([]);
  });

  it.each(['tools/shot.js', 'tools/sertao/navegador.mjs', 'tools/sertao/alocacao.mjs', 'tools/sertao/paginas.mjs'])('%s abre o Chromium com ele', (f) => {
    const texto = ler(f);
    expect([...texto.matchAll(/chromium\.launch\(/g)]).toHaveLength(1);
    expect(texto).toMatch(/chromium\.launch\(.*\.\.\.argumentosDaConexao\(\)/);
  });
});
