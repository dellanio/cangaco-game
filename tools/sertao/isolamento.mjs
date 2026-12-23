// K-TELA-SERTAO-PAGINA — o que entra na pagina nova. Segue os imports de verdade (AST do TypeScript, sem os `import type`),
// os `url()` do CSS depois da pele, o build e a lista de requisicoes. Nada do visual antigo pode aparecer em nenhum deles.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const barra = (p) => p.replaceAll('\\', '/');
const EXTENSOES = ['', '.ts', '.tsx', '.mts', '.js', '.mjs', '.json', '/index.ts'];

/** O caminho proibido, com o motivo; `null` se pode entrar. Recebe caminho relativo a raiz, com `/`. */
export function motivoDaProibicao(caminho) {
  const c = barra(caminho).replace(/^\.?\//, '');
  if (/(^|\/)(node_modules\/)?phaser(\/|$|[-.][\w.-]*js$)/.test(c)) return 'phaser';
  if (c.startsWith('src/three/') && !c.startsWith('src/three/sertao/')) return 'visual 3D anterior (src/three/)';
  if (/(^|\/)meshy\//.test(c) && !c.includes('sertao-novo/')) return 'modelo antigo (public/meshy/)';
  if (/(^|\/)assets\/(sprites|depuracao|base)\//.test(c)) return 'arte 2D antiga (assets/)';
  if (/(^|\/)data\/(relevo|maps\/[^/]*\.relevo)\.json\b/.test(c)) return 'relevo do desenho antigo (data/)';
  return null;
}

function especificadores(arquivo, texto) {
  const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.ES2022, true);
  const achados = [];
  const soTipos = (clausula) => {
    if (clausula === undefined) return false;
    if (clausula.isTypeOnly) return true;
    if (clausula.name !== undefined) return false;
    const nomes = clausula.namedBindings;
    return nomes !== undefined && ts.isNamedImports(nomes) && nomes.elements.length > 0 && nomes.elements.every((e) => e.isTypeOnly);
  };
  const visitar = (no) => {
    if (ts.isImportDeclaration(no) && !soTipos(no.importClause)) achados.push({ alvo: no.moduleSpecifier.text });
    else if (ts.isExportDeclaration(no) && no.moduleSpecifier !== undefined && !no.isTypeOnly) achados.push({ alvo: no.moduleSpecifier.text });
    else if (ts.isCallExpression(no)) {
      const [primeiro] = no.arguments;
      if (no.expression.kind === ts.SyntaxKind.ImportKeyword && primeiro !== undefined && ts.isStringLiteralLike(primeiro)) achados.push({ alvo: primeiro.text });
      if (/^import\.meta\.glob(Eager)?$/.test(no.expression.getText(fonte)) && primeiro !== undefined) {
        const padroes = ts.isArrayLiteralExpression(primeiro) ? primeiro.elements : [primeiro];
        for (const p of padroes) if (ts.isStringLiteralLike(p) && !p.text.startsWith('!')) achados.push({ alvo: p.text, glob: true });
      }
    } else if (ts.isNewExpression(no) && no.expression.getText(fonte) === 'URL') {
      const [primeiro, base] = no.arguments ?? [];
      if (primeiro !== undefined && ts.isStringLiteralLike(primeiro) && base?.getText(fonte) === 'import.meta.url') achados.push({ alvo: primeiro.text });
    }
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return achados;
}

/**
 * Todos os arquivos (e pacotes) que a entrada carrega, com o caminho de quem os puxou.
 * `ler(caminho)` devolve o texto ou `null`: o teste passa uma arvore de mentira para plantar a violacao.
 * Cada caminho e lido uma vez so (K-ENTREGA-ISOLAMENTO-LE-UMA-VEZ): descobrir a extensao e abrir o arquivo pedem o mesmo texto.
 */
export function fechoDeImports(entradas, ler = lerDoDisco) {
  const visto = new Map();
  const textos = new Map();
  const textoDe = (caminho) => {
    if (!textos.has(caminho)) textos.set(caminho, ler(caminho));
    return textos.get(caminho);
  };
  const fila = entradas.map((e) => ({ arquivo: barra(e), por: null }));
  while (fila.length > 0) {
    const { arquivo, por } = fila.shift();
    if (visto.has(arquivo)) continue;
    visto.set(arquivo, por);
    if (!/\.(ts|tsx|mts|js|mjs)$/.test(arquivo)) continue;
    const texto = textoDe(arquivo);
    if (texto === null) continue;
    for (const { alvo, glob } of especificadores(arquivo, texto)) {
      const limpo = alvo.split('?')[0];
      if (!limpo.startsWith('.') && !limpo.startsWith('/')) { fila.push({ arquivo: `node_modules/${limpo}`, por: arquivo }); continue; }
      const base = limpo.startsWith('/') ? limpo.slice(1) : barra(path.posix.join(path.posix.dirname(arquivo), limpo));
      if (glob) { fila.push({ arquivo: base, por: arquivo }); continue; }
      const achado = EXTENSOES.map((e) => base + e).find((c) => textoDe(c) !== null);
      fila.push({ arquivo: achado ?? `${base} (nao encontrado)`, por: arquivo });
    }
  }
  return visto;
}

function lerDoDisco(caminho) {
  return existsSync(caminho) && statSync(caminho).isFile() ? readFileSync(caminho, 'utf8') : null;
}

/** A corrente de quem puxou o arquivo, da entrada ate ele: e o que diz onde cortar. */
export function corrente(fecho, arquivo) {
  const passos = [];
  for (let a = arquivo; a !== null && a !== undefined; a = fecho.get(a)) passos.unshift(a);
  return passos;
}

/** As violacoes de um fecho ja montado. */
export function violacoesDoFecho(fecho) {
  return [...fecho.keys()].flatMap((a) => {
    const motivo = motivoDaProibicao(a);
    return motivo === null ? [] : [{ arquivo: a, motivo, corrente: corrente(fecho, a) }];
  });
}

export function violacoesDosImports(entradas, ler) {
  return violacoesDoFecho(fechoDeImports(entradas, ler));
}

export function urlsDoCss(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)].map((m) => m[2]);
}

export function violacoesDoCss(css) {
  return urlsDoCss(css).flatMap((u) => {
    const motivo = motivoDaProibicao(u.replace(/^(\.\.\/)+/, ''));
    return motivo === null ? [] : [{ arquivo: u, motivo }];
  });
}

/** O `manifest.json` do Vite guarda o `src` de cada arquivo: e por ele que se sabe de onde a arte do build veio. */
export function violacoesDoBuild(manifesto, arquivos) {
  const origens = Object.values(manifesto).flatMap((e) => [e.src, ...(e.moduleIds ?? [])]).filter((s) => typeof s === 'string');
  return [...origens, ...arquivos].flatMap((a) => {
    const motivo = motivoDaProibicao(a);
    return motivo === null ? [] : [{ arquivo: a, motivo }];
  });
}

export function violacoesDasRequisicoes(urls) {
  return urls.flatMap((u) => {
    if (!/^https?:/.test(u)) return [];
    const motivo = motivoDaProibicao(decodeURIComponent(new URL(u).pathname).replace(/^\/@fs\/.*?claude-igreja\//, ''));
    return motivo === null ? [] : [{ arquivo: u, motivo }];
  });
}

export function listarArquivos(pasta) {
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
    .map((d) => barra(path.join(d.parentPath, d.name)));
}
