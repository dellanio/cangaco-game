// K-ENTREGA-PLACAR — o lado que toca disco e git: o hash das entradas, a leitura das provas e o contexto do conferidor.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

export const PLACAR = 'docs/propostas/placar-reconstrucao.json';
export const CASOS = 'tools/sertao/casos.json';
export const EVIDENCIAS = 'docs/propostas/evidencias';
export const FECHAMENTO = 'test-output/fechamento-sertao.json';

export const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
export const sha256 = (dado) => createHash('sha256').update(dado).digest('hex');
export const lerJson = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'));

const TEXTO = /\.(ts|mts|js|mjs|cjs|json|html|css|md|tmj|tsj|glsl|py)$/;
/** O checkout do Windows troca o fim de linha: o hash das entradas e sobre o texto com LF, igual nas duas maquinas. */
function conteudo(caminho) {
  const bruto = readFileSync(caminho);
  return TEXTO.test(caminho) ? Buffer.from(bruto.toString('utf8').replaceAll('\r\n', '\n')) : bruto;
}

/** Um hash para todos os arquivos versionados (e os novos nao ignorados) debaixo das entradas, na ordem do nome. */
export function hashDasEntradas(entradas) {
  const lista = git('ls-files', '-co', '--exclude-standard', '--', ...entradas).split('\n').filter((c) => c !== '' && existsSync(c)).sort();
  for (const e of entradas) if (!lista.some((c) => c === e || c.startsWith(`${e.replace(/\/$/, '')}/`))) throw new Error(`entrada sem arquivo: ${e}`);
  const h = createHash('sha256');
  for (const c of lista) h.update(`${c}\0${sha256(conteudo(c))}\n`);
  return h.digest('hex');
}

export function lerProva(caminho) {
  if (!existsSync(caminho) || !statSync(caminho).isFile()) return null;
  const bruto = readFileSync(caminho);
  // a prova em texto tambem passa pelo fim de linha do checkout
  const dado = TEXTO.test(caminho) ? conteudo(caminho) : bruto;
  return { bytes: bruto.length, sha256: sha256(dado), json: () => JSON.parse(bruto.toString('utf8')) };
}

export function contextoReal() {
  const memoria = new Map();
  return {
    head: git('rev-parse', 'HEAD'),
    arvoreLimpa: git('status', '--short') === '',
    ler: lerProva,
    ehAncestral(sha) {
      try { git('merge-base', '--is-ancestor', sha, 'HEAD'); return true; } catch { return false; }
    },
    hashDasEntradas(entradas) {
      const chave = entradas.join('\n');
      if (!memoria.has(chave)) memoria.set(chave, hashDasEntradas(entradas));
      return memoria.get(chave);
    },
  };
}
