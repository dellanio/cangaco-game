// K-ENTREGA-PLACAR — `node tools/sertao/registrar.mjs <caso>...`: roda o caso declarado em casos.json e guarda a prova.
// O estado de cada imagem vem do arquivo `<imagem>.json` que o ROTEIRO escreve com o que leu do jogo, nunca do declarado.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CASOS, EVIDENCIAS, PLACAR, contextoReal, git, hashDasEntradas, lerJson, lerProva } from './arquivos.mjs';
import { motivoDaExecucao } from './placar-regra.mjs';

const pedidos = process.argv.slice(2);
const { casos } = lerJson(CASOS);
let ruins = 0;
for (const id of pedidos) {
  const caso = casos.find((c) => c.id === id);
  if (caso === undefined) { console.error(`caso nao declarado: ${id}`); process.exit(2); }
  const sujas = git('status', '--short', '--', ...caso.entradas);
  if (sujas !== '') { console.error(`${id}: ha entrada nao commitada, e a prova seria de um codigo sem commit:\n${sujas}`); process.exit(2); }
  for (const p of caso.provas) if (p.gerada !== false) { rmSync(p.arquivo, { force: true }); rmSync(`${p.arquivo}.json`, { force: true }); }
  const relatorio = `test-output/vitest-${id}.json`;
  rmSync(relatorio, { force: true });
  const inicio = Date.now();
  let saida = 0;
  const rodar = (comando) => {
    const r = spawnSync(comando[0], comando.slice(1), { stdio: 'inherit', shell: process.platform === 'win32' && !/node(\.exe)?$/.test(comando[0]) });
    return r.status ?? 1;
  };
  if ((caso.testes ?? []).length > 0) saida = rodar(['node', 'tools/trava-de-testes.js', 'npx', 'vitest', 'run', ...caso.testes, '--reporter=json', `--outputFile=${relatorio}`]);
  if (saida === 0 && caso.comando.length > 0) saida = rodar(caso.comando);
  const testes = !existsSync(relatorio) ? [] : lerJson(relatorio).testResults.map((t) => ({
    arquivo: path.relative(process.cwd(), t.name).replaceAll('\\', '/'),
    passaram: t.assertionResults.filter((a) => a.status === 'passed').length,
    falharam: t.assertionResults.filter((a) => a.status === 'failed').length,
    pulados: t.assertionResults.filter((a) => a.status !== 'passed' && a.status !== 'failed').length,
  }));
  const pasta = `${EVIDENCIAS}/${id}`;
  mkdirSync(pasta, { recursive: true });
  // duas provas com o mesmo nome de arquivo (uma foto `abertura.jpg` por fase) cairiam uma por cima da outra: ai vale o nome da prova
  const nomes = caso.provas.map((p) => path.basename(p.arquivo));
  const guardada = (p) => { const nome = path.basename(p.arquivo); return nomes.filter((n) => n === nome).length > 1 ? `${p.id}${path.extname(nome)}` : nome; };
  const provas = caso.provas.filter((p) => existsSync(p.arquivo)).map((p) => {
    const caminho = `${pasta}/${guardada(p)}`;
    if (path.resolve(caminho) !== path.resolve(p.arquivo)) copyFileSync(p.arquivo, caminho);
    const lateral = `${p.arquivo}.json`;
    return { id: p.id, caminho, sha256: lerProva(caminho).sha256, ...(existsSync(lateral) ? { observado: JSON.parse(readFileSync(lateral, 'utf8')) } : {}) };
  });
  const execucao = {
    caso: id, comando: caso.comando.join(' '), saida, commit: git('rev-parse', 'HEAD'), quando: new Date(inicio).toISOString(),
    segundos: Math.round((Date.now() - inicio) / 1000), hashDasEntradas: hashDasEntradas(caso.entradas), testes, provas,
  };
  const placar = lerJson(PLACAR);
  placar.execucoes.push(execucao);
  writeFileSync(PLACAR, `${JSON.stringify(placar, null, 2)}\n`);
  const motivo = motivoDaExecucao(execucao, caso, contextoReal());
  console.log(`${id}: ${motivo ?? 'vale'}`);
  if (motivo !== null) ruins += 1;
}
process.exit(ruins === 0 ? 0 : 1);
