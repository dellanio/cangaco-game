// K-ENTREGA-PROVA-NO-BUILD-ATUAL — o build guarda de que fontes saiu, e quem abre a pagina recusa build de outro codigo. O placar compara o
// codigo-fonte com o da prova: sem isto, uma prova feita num build velho entraria como prova do codigo novo.
//   node tools/sertao/build-atual.mjs <dist|dist-three|dist-sertao>     (o fim de cada script de build; grava em test-output/, fora do que se publica)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashDasEntradas, lerJson, sha256 } from './arquivos.mjs';

/** De que sai cada build. `pagina`: o HTML gerado, que traz o nome com hash de tudo o que ele carrega. */
export const FONTES = {
  dist: { pagina: 'index.html', comando: 'build', entradas: ['src', 'data', 'assets', 'public', 'index.html', 'vite.config.mts', 'tools/sertao/pele.mjs', 'package-lock.json'] },
  'dist-three': { pagina: 'three.html', comando: 'build:three', entradas: ['src', 'data', 'assets', 'public', 'three.html', 'vite.three.config.mts', 'package-lock.json'] },
  'dist-sertao': {
    pagina: 'sertao.html', comando: 'build:sertao',
    entradas: ['src', 'data', 'assets/sons', 'public/sertao-novo', 'sertao.html', 'vite.sertao.config.mts', 'tools/sertao/pele.mjs', 'package-lock.json'],
  },
};
const registroDe = (saida) => `test-output/build-${saida}.json`;
const retratoDe = (saida) => ({ fontes: hashDasEntradas(FONTES[saida].entradas), pagina: sha256(readFileSync(`${saida}/${FONTES[saida].pagina}`)) });

/** `null` se o build serve de prova; senao, o que ha com ele e o que rodar. */
export function problemaDoBuild(saida, registro, agora) {
  const refazer = `rode npm run ${FONTES[saida].comando}`;
  if (registro === null) return `${saida}: nao se sabe de que codigo saiu este build; ${refazer}`;
  if (registro.fontes !== agora.fontes) return `${saida}: este build saiu de outro codigo; ${refazer}`;
  if (registro.pagina !== agora.pagina) return `${saida}: a pagina foi trocada depois do registro do build; ${refazer}`;
  return null;
}

const conferidos = new Set();
/** Uma vez por processo: a prova longa abre o navegador muitas vezes, e o codigo dela e conferido de novo no registro. */
export function exigirBuildAtual(saida) {
  if (conferidos.has(saida)) return;
  if (!existsSync(`${saida}/${FONTES[saida].pagina}`)) throw new Error(`${saida}: falta o build; rode npm run ${FONTES[saida].comando}`);
  const problema = problemaDoBuild(saida, existsSync(registroDe(saida)) ? lerJson(registroDe(saida)) : null, retratoDe(saida));
  if (problema !== null) throw new Error(problema);
  conferidos.add(saida);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const saida = process.argv[2];
  if (FONTES[saida] === undefined) { console.error(`build-atual: ${String(saida)} nao e um dos builds (${Object.keys(FONTES).join(', ')})`); process.exit(2); }
  mkdirSync('test-output', { recursive: true });
  writeFileSync(registroDe(saida), `${JSON.stringify({ ...retratoDe(saida), quando: new Date().toISOString() }, null, 2)}\n`);
  console.log(`${saida}: registrado de que fontes saiu.`);
}
