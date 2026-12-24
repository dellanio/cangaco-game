// K-ENTREGA-FALHAS-HERDADAS — a lista de falhas da base, linha a linha, corrida de novo: a causa, o commit que corrigiu e o resultado de agora.
// O teste e achado pelo nome que tinha na base; nome que sumiu reprova, para um teste apagado nao contar como consertado.
//   node tools/sertao/herdadas.mjs [--saida docs/propostas/evidencias/falhas-herdadas] [--rodar-roteiros]
// Sem `--rodar-roteiros`, os roteiros de tela vem do ultimo `shot:todos`, e so valem se o jogo e os roteiros nao mudaram desde ele.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { RAIZ } from './navegador.mjs';

const { opcao, tem } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/falhas-herdadas'));
const ler = (arquivo) => JSON.parse(readFileSync(path.join(RAIZ, arquivo), 'utf8'));
const base = ler('docs/propostas/evidencias/base-b0/testes.json');
const { grupos } = ler('tools/sertao/herdadas-causas.json');
const { falhas, afirmar } = caderno();
const git = (...args) => spawnSync('git', args, { cwd: RAIZ, encoding: 'utf8' });

/** O primeiro grupo da suite cujo prefixo casa: os especificos vem antes do geral. */
const grupoDe = (suite, nome) => grupos.find((g) => g.suite === suite && g.prefixos.some((p) => nome.startsWith(p)));

/** O nome de hoje. O conserto pode ter trocado o titulo do teste: so vale se o PROPRIO commit do conserto tirou um e pos o outro. */
function nomeDeHoje(suite, nome) {
  const g = grupoDe(suite, nome); const troca = g?.renomeou;
  if (troca === undefined || !nome.endsWith(troca.de)) return nome;
  const mudanca = git('show', '--format=', g.conserto, '--', nome.split(' > ')[0]).stdout.split('\n');
  const provou = mudanca.some((l) => l.startsWith('-') && l.includes(`'${troca.de}'`)) && mudanca.some((l) => l.startsWith('+') && l.includes(`'${troca.para}'`));
  return provou ? nome.slice(0, -troca.de.length) + troca.para : nome;
}

/** Roda so os arquivos da lista e devolve nome -> resultado, com o nome como a base o escreveu. */
function correr(config, arquivos) {
  const saida = path.join(RAIZ, 'test-output', `herdadas-${path.basename(config, '.mts')}.json`);
  const r = spawnSync('npx', ['vitest', 'run', '-c', config, '--reporter=json', `--outputFile=${saida}`, ...arquivos], { cwd: RAIZ, encoding: 'utf8', shell: true, maxBuffer: 2 ** 28 });
  const nomes = new Map();
  for (const f of JSON.parse(readFileSync(saida, 'utf8')).testResults) {
    const arquivo = path.relative(RAIZ, f.name).replaceAll('\\', '/');
    for (const a of f.assertionResults) nomes.set([arquivo, ...a.ancestorTitles, a.title].join(' > '), a.status);
  }
  return { codigo: r.status, nomes };
}

const linhas = [];
const anotar = (suite, nome, resultado, corrida) => {
  const g = grupoDe(suite, nome);
  linhas.push({ suite, nome, grupo: g?.id ?? null, conserto: g?.conserto ?? null, resultado, corrida });
  afirmar(g !== undefined && resultado === 'passou', `${suite}: ${nome} — ${resultado}`);
};
const doTeste = (suite, lista, corridas) => {
  for (const nome of lista) {
    const achados = corridas.map((c) => c.nomes.get(nomeDeHoje(suite, nome)));
    anotar(suite, nome, achados.includes(undefined) ? 'nao existe mais com este nome' : achados.every((s) => s === 'passed') ? 'passou' : achados.join(' e '), corridas.map((c) => c.config));
  }
  for (const c of corridas) afirmar(c.codigo === 0, `${c.config}: codigo ${c.codigo}`);
};
const arquivosDe = (lista) => [...new Set(lista.map((n) => n.split(' > ')[0]))];
const corridasDe = (configs, lista) => configs.map((config) => ({ config, ...correr(config, arquivosDe(lista)) }));

for (const g of grupos) for (const c of [g.conserto, g.regra].filter(Boolean)) afirmar(git('merge-base', '--is-ancestor', c, 'HEAD').status === 0, `${g.id}: ${c} esta no historico`);
doTeste('verify', base.verify.falhas, corridasDe(['vitest.config.mts', 'vitest.transladado.config.mts'], base.verify.falhas));
doTeste('testLongo', base.testLongo.falhas, corridasDe(['vitest.longo.config.mts', 'vitest.longo.transladado.config.mts'], base.testLongo.falhas));

if (tem('--rodar-roteiros')) {
  for (const nome of base.shotTodos.falhas) {
    const r = spawnSync('node', ['tools/shot.js', nome], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 2 ** 28 });
    anotar('shotTodos', nome, r.status === 0 ? 'passou' : `codigo ${r.status}`, ['tools/shot.js']);
    if (r.status !== 0) console.log(`${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /erro|falh|timeout|shot:/i.test(l)).slice(-4).join('\n'));
  }
} else {
  const todos = ler('test-output/shot-todos.json');
  const mudou = git('diff', '--quiet', todos.commit, 'HEAD', '--', 'src', 'data', 'assets', 'tools/shots', 'tools/shot.js', 'index.html', 'three.html').status !== 0;
  afirmar(!mudou, `shot:todos de ${todos.commit.slice(0, 8)}: ${mudou ? 'o jogo ou os roteiros mudaram desde entao; rode com --rodar-roteiros' : 'o jogo e os roteiros sao os mesmos'}`);
  for (const nome of base.shotTodos.falhas) { const r = todos.roteiros.find((q) => q.nome === nome); anotar('shotTodos', nome, r === undefined ? 'nao rodou' : r.saida === 0 ? 'passou' : `codigo ${r.saida}`, [`shot:todos ${todos.commit.slice(0, 8)}`]); }
}
const total = base.verify.falhas.length + base.testLongo.falhas.length + base.shotTodos.falhas.length;
const passaram = linhas.filter((l) => l.resultado === 'passou').length;
afirmar(linhas.length === total && passaram === total, `${passaram} de ${total} falhas da base passam`);
mkdirSync(pasta, { recursive: true });
writeFileSync(path.join(pasta, 'herdadas.json'), `${JSON.stringify({ ...doCommit(), base: base.commit, total, passaram, grupos, linhas, falhas }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
