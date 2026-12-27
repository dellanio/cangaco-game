// K-TELA-FONTE-NAO-PRENDE-A-PAGINA, aceite 3: nada de fora segura a abertura do jogo. O navegador so roda o jogo depois de ler as folhas de
// estilo do HTML e tudo o que elas importam; se o endereco de fora trava, a pagina trava junto. O roteiro do mesmo nome prova na tela.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENDERECO_DA_FONTE, pedirFonteDoTitulo } from '../../src/ui/fonte-do-titulo';

const RAIZ = path.resolve(__dirname, '../..');
const PAGINAS = ['index.html', 'three.html', 'sertao.html'];
const FORA = /^(?:https?:)?\/\//;
const folhas = readdirSync(path.join(RAIZ, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css'));
/** Os enderecos de `@import`, com ou sem `url(...)`. Comentario nao conta. */
const importados = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/g)].map((m) => m[1] ?? '');

function pagina(estado: 'loading' | 'complete') {
  const pedidos: { rel: string; href: string }[] = []; const ouvintes: (() => void)[] = [];
  return {
    pedidos, carregar: () => { for (const f of ouvintes) f(); },
    doc: { readyState: estado, createElement: () => ({ rel: '', href: '' }), head: { append: (l: { rel: string; href: string }) => { pedidos.push(l); } } } as unknown as Document,
    janela: { addEventListener: (_nome: 'load', f: () => void) => { ouvintes.push(f); } } as unknown as Window,
  };
}

describe('K-TELA-FONTE-NAO-PRENDE-A-PAGINA', () => {
  it('o leitor de @import enxerga as formas que o CSS aceita, e pula comentario', () => {
    expect(importados("@import url('https://a.b/c.css');\n@import \"//d.e/f.css\";\n/* @import url(https://nao.conta/x.css); */\n@import url(./g.css);")).toEqual(['https://a.b/c.css', '//d.e/f.css', './g.css']);
  });

  it('nenhuma folha de src/ importa endereco de fora', () => {
    expect(folhas.length).toBeGreaterThan(1);
    expect(folhas.flatMap((f) => importados(readFileSync(path.join(RAIZ, 'src', f), 'utf8')).filter((u) => FORA.test(u)).map((u) => `${f}: ${u}`))).toEqual([]);
  });

  it.each(PAGINAS)('%s nao tem folha de estilo de fora no HTML', (nome) => {
    const links = [...readFileSync(path.join(RAIZ, nome), 'utf8').matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((l) => /rel="?stylesheet/.test(l));
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((l) => FORA.test(/href="([^"]*)"/.exec(l)?.[1] ?? ''))).toEqual([]);
  });

  it('a fonte so e pedida depois de a pagina carregar, e uma vez', () => {
    const p = pagina('loading');
    pedirFonteDoTitulo(p.doc, p.janela);
    expect(p.pedidos).toEqual([]);
    p.carregar();
    expect(p.pedidos).toEqual([{ rel: 'stylesheet', href: ENDERECO_DA_FONTE }]);
  });

  it('com a pagina ja carregada, pede na hora', () => {
    const p = pagina('complete');
    pedirFonteDoTitulo(p.doc, p.janela);
    expect(p.pedidos).toHaveLength(1);
  });

  it.each(['src/inicio.ts', 'src/three/inicio.ts', 'src/three/sertao/entrada.ts'])('%s pede a fonte', (nome) => {
    expect(readFileSync(path.join(RAIZ, nome), 'utf8')).toMatch(/^pedirFonteDoTitulo\(document, window\);$/m);
  });
});
