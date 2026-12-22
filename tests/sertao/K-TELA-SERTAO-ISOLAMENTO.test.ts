// K-TELA-SERTAO-PAGINA (aceite 2 e 3) — nada do visual antigo entra na pagina nova, e o teste acusa quando entra.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { corrente, fechoDeImports, urlsDoCss, violacoesDasRequisicoes, violacoesDoBuild, violacoesDoCss, violacoesDosImports } from '../../tools/sertao/isolamento.mjs';
import { ehPedidoDaPele, imagensPendentes, vestir } from '../../tools/sertao/pele.mjs';

const ENTRADA = 'src/three/sertao/entrada.ts';

describe('K-TELA-SERTAO-PAGINA — o isolamento', () => {
  it('os imports transitivos da entrada nao alcancam o visual antigo', () => {
    const fecho = fechoDeImports([ENTRADA]);
    expect(fecho.size).toBeGreaterThan(60);
    expect([...fecho.keys()].filter((a) => a.endsWith('(nao encontrado)'))).toEqual([]);
    expect(violacoesDosImports([ENTRADA])).toEqual([]);
  });
  it('a pagina aponta so para a entrada nova e para o estilo com a pele nova', () => {
    const html = readFileSync('sertao.html', 'utf8');
    const locais = [...html.matchAll(/(?:src|href)="(\/[^"]*)"/g)].map((m) => m[1]);
    expect(locais.sort()).toEqual(['/src/three/sertao/entrada.ts', '/src/ui/estilo.css?sertao']);
  });
  it('acusa cada violacao plantada, com a corrente de quem puxou', () => {
    const arvore: Record<string, string> = {
      'a.ts': "import './b'; import type { X } from './so-tipo'; const n = () => import('./c');",
      'b.ts': "export { f } from 'phaser';",
      'c.ts': "import g from './src/three/game'; const s = import.meta.glob(['./assets/sprites/**/*.png', '!./assets/sprites/x']); new URL('./public/meshy/a.glb', import.meta.url); import h from './data/maps/x.relevo.json';",
      'src/three/game.ts': '', 'so-tipo.ts': "import 'phaser';",
    };
    const v = violacoesDosImports(['a.ts'], (c) => arvore[c] ?? null);
    expect(v.map((x) => x.motivo).sort()).toEqual(['arte 2D antiga (assets/)', 'modelo antigo (public/meshy/)', 'phaser', 'relevo do desenho antigo (data/)', 'visual 3D anterior (src/three/)']);
    expect(v.find((x) => x.motivo === 'phaser')?.corrente).toEqual(['a.ts', 'b.ts', 'node_modules/phaser']);
    const fecho = fechoDeImports(['a.ts'], (c) => arvore[c] ?? null);
    expect(fecho.has('so-tipo.ts')).toBe(false);
    expect(corrente(fecho, 'src/three/game.ts')).toEqual(['a.ts', 'c.ts', 'src/three/game.ts']);
  });
  it('acusa requisicao e arquivo de build do visual antigo, e deixa passar os novos', () => {
    expect(violacoesDasRequisicoes(['http://localhost:5400/public/meshy/x.glb', 'http://localhost:5400/node_modules/.vite/deps/phaser.js', 'http://localhost:5400/src/three/sertao/palco.ts', 'http://localhost:5400/sertao-novo/ui/a.png', 'data:,'])).toHaveLength(2);
    expect(violacoesDoBuild({ 'sertao.html': { src: 'sertao.html' }, x: { src: 'assets/sprites/ui/logo.png' } }, ['dist-sertao/meshy/a.glb', 'dist-sertao/sertao-novo/b.glb'])).toHaveLength(2);
  });
});

describe('K-TELA-SERTAO-PAGINA — a pele', () => {
  const css = readFileSync('src/ui/estilo.css', 'utf8');
  it('so mexe no pedido com ?sertao', () => {
    expect(ehPedidoDaPele('/x/src/ui/estilo.css?sertao')).toBe(true);
    expect(ehPedidoDaPele('/x/src/ui/estilo.css?direct&sertao')).toBe(true);
    expect(ehPedidoDaPele('/x/src/ui/estilo.css')).toBe(false);
    expect(ehPedidoDaPele('/x/src/ui/outro.css?sertao')).toBe(false);
  });
  it('nenhuma imagem antiga sobra, e toda imagem apontada existe', () => {
    expect(violacoesDoCss(css).length).toBeGreaterThan(30);
    const novo = vestir(css);
    expect(violacoesDoCss(novo)).toEqual([]);
    const locais = urlsDoCss(novo).filter((u) => u.startsWith('/sertao-novo/'));
    expect(locais.filter((u) => !existsSync(`public${u}`))).toEqual([]);
    expect(novo.split('\n').length).toBe(css.split('\n').length);
  });
  it('a imagem que ainda nao foi feita esta na lista declarada, sem sobra', () => {
    const pedidas = new Set(violacoesDoCss(css).map((v) => v.arquivo.replace(/^.*assets\/sprites\/ui\//, '')));
    const semArquivo = [...pedidas].filter((n) => !existsSync(`public/sertao-novo/ui/${n}`)).sort();
    expect([...imagensPendentes].sort()).toEqual(semArquivo);
  });
});
