// K-ENTREGA-PLACAR — `node tools/sertao/fechar.mjs`: roda, em serie e no mesmo HEAD limpo, os comandos do fechamento, com a
// `test:longo` por ultimo. Guarda so em test-output/ (fora do git): o placar nao pode conter o hash do proprio commit.
// K-ENTREGA-FECHAMENTO-RETOMAVEL — com `--refazer --motivo "<causa>"`, roda so o que reprovou ou faltou no registro deste mesmo HEAD, e
// guarda a tentativa reprovada (`fechar-regra.mjs`).
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { COMANDOS_DO_FECHAMENTO } from './placar-regra.mjs';
import { comLinha, oQueRefazer } from './fechar-regra.mjs';
import { FECHAMENTO, git } from './arquivos.mjs';

const refazer = process.argv.includes('--refazer');
const motivo = process.argv.includes('--motivo') ? process.argv[process.argv.indexOf('--motivo') + 1] ?? '' : '';
const agora = { commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short') === '', motivo };
if (!agora.arvoreLimpa) { console.error('a arvore nao esta limpa: o fechamento nao comeca'); process.exit(2); }

let registro = { commit: agora.commit, arvoreLimpa: true, inicio: new Date().toISOString(), comandos: [] };
let comandos = COMANDOS_DO_FECHAMENTO;
if (refazer) {
  const anterior = existsSync(FECHAMENTO) ? JSON.parse(readFileSync(FECHAMENTO, 'utf8')) : null;
  const dito = oQueRefazer(anterior, agora);
  if (dito.recusa !== undefined) { console.error(`fechamento nao refeito: ${dito.recusa}`); process.exit(2); }
  registro = anterior; comandos = dito.comandos;
  console.log(`refazendo ${comandos.length} de ${COMANDOS_DO_FECHAMENTO.length} comandos. Motivo: ${motivo}`);
}

/** O log da tentativa reprovada nao e sobrescrito: o da nova ganha um numero. */
function logDe(comando) {
  const base = `test-output/fechamento/${comando.replace(/^npm run /, '').replace(/[^\w]+/g, '-').slice(0, 40)}`;
  if (!refazer) return `${base}.log`;
  let n = 2;
  while (existsSync(`${base}-${n}.log`)) n += 1;
  return `${base}-${n}.log`;
}

mkdirSync('test-output/fechamento', { recursive: true });
for (const comando of comandos) {
  const log = logDe(comando);
  const fd = openSync(log, 'w');
  const antes = Date.now();
  const { status } = spawnSync(comando, { shell: true, stdio: ['ignore', fd, fd] });
  closeSync(fd);
  const linha = { comando, saida: status ?? 1, segundos: Math.round((Date.now() - antes) / 1000), log };
  const limpa = registro.arvoreLimpa && git('status', '--short') === '' && git('rev-parse', 'HEAD') === registro.commit;
  registro = { ...comLinha(registro, linha, motivo), arvoreLimpa: limpa };
  writeFileSync(FECHAMENTO, `${JSON.stringify(registro, null, 2)}\n`);
  console.log(`${comando} -> ${status} (${linha.segundos} s)`);
}
const reprovadas = registro.tentativas ?? [];
if (reprovadas.length > 0) console.log(`tentativas reprovadas neste HEAD: ${reprovadas.length} (${reprovadas.map((t) => `${t.comando} -> ${t.saida}`).join('; ')})`);
process.exit(registro.arvoreLimpa && COMANDOS_DO_FECHAMENTO.every((c) => registro.comandos.find((l) => l.comando === c)?.saida === 0) ? 0 : 1);
