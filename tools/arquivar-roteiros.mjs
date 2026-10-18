// I-ENTREGA-SUITE-MAIS-RAPIDA — move para `tools/shots/arquivo/` os roteiros que nao estao na lista de regressao, e
// reescreve os caminhos relativos: no arquivado, `./_x` vira `../_x`, `./OUTRO` vira `../OUTRO` se o outro ficou na raiz,
// e todo `../` (require, import ou path.join com __dirname) ganha um nivel; no que ficou, `./OUTRO` arquivado vira
// `./arquivo/OUTRO`. Usa `git mv`, para o historico seguir o arquivo.
// Uso: node tools/arquivar-roteiros.mjs <arquivo-com-a-lista-dos-que-ficam>
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import console from 'node:console';

const PASTA = 'tools/shots';
const ficam = new Set(readFileSync(process.argv[2], 'utf8').split(/\s+/).filter(Boolean));
const todos = readdirSync(PASTA).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3));
const faltam = [...ficam].filter((n) => !todos.includes(n));
if (faltam.length > 0) throw new Error(`a lista cita roteiros que nao existem: ${faltam.join(', ')}`);
const vao = new Set(todos.filter((n) => !ficam.has(n)));

mkdirSync(`${PASTA}/arquivo`, { recursive: true });
for (const n of vao) execFileSync('git', ['mv', `${PASTA}/${n}.js`, `${PASTA}/arquivo/${n}.js`]);

const relativo = /(require\(|import\()(['"])(\.{1,2}\/[^'"]*)\2/g;
for (const n of vao) {
  const p = `${PASTA}/arquivo/${n}.js`;
  let s = readFileSync(p, 'utf8');
  s = s.replace(relativo, (_m, chamada, aspas, alvo) => {
    if (alvo.startsWith('../')) return `${chamada}${aspas}../${alvo}${aspas}`;
    const nome = alvo.slice(2).replace(/\.js$/, '');
    const fica = nome.startsWith('_') || ficam.has(nome);
    return `${chamada}${aspas}${fica ? `../${alvo.slice(2)}` : alvo}${aspas}`;
  });
  s = s.replace(/path\.join\(__dirname, '\.\.', '\.\.'/g, "path.join(__dirname, '..', '..', '..'");
  writeFileSync(p, s);
}
for (const n of ficam) {
  const p = `${PASTA}/${n}.js`;
  const s = readFileSync(p, 'utf8');
  const novo = s.replace(relativo, (m, chamada, aspas, alvo) => {
    if (!alvo.startsWith('./')) return m;
    const nome = alvo.slice(2).replace(/\.js$/, '');
    return vao.has(nome) ? `${chamada}${aspas}./arquivo/${alvo.slice(2)}${aspas}` : m;
  });
  if (novo !== s) writeFileSync(p, novo);
}
console.log(`arquivar-roteiros: ${vao.size} arquivados, ${ficam.size} ficam`);
