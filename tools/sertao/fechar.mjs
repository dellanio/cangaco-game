// K-ENTREGA-PLACAR — `node tools/sertao/fechar.mjs`: roda, em serie e no mesmo HEAD limpo, os comandos do fechamento, com a
// `test:longo` por ultimo. Guarda so em test-output/ (fora do git): o placar nao pode conter o hash do proprio commit.
import { spawnSync } from 'node:child_process';
import { mkdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { COMANDOS_DO_FECHAMENTO } from './placar-regra.mjs';
import { FECHAMENTO, git } from './arquivos.mjs';

mkdirSync('test-output/fechamento', { recursive: true });
const registro = { commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short') === '', inicio: new Date().toISOString(), comandos: [] };
if (!registro.arvoreLimpa) { console.error('a arvore nao esta limpa: o fechamento nao comeca'); process.exit(2); }
for (const comando of COMANDOS_DO_FECHAMENTO) {
  const log = `test-output/fechamento/${comando.replace(/^npm run /, '').replace(/[^\w]+/g, '-').slice(0, 40)}.log`;
  const fd = openSync(log, 'w');
  const antes = Date.now();
  const { status } = spawnSync(comando, { shell: true, stdio: ['ignore', fd, fd] });
  closeSync(fd);
  registro.comandos.push({ comando, saida: status ?? 1, segundos: Math.round((Date.now() - antes) / 1000), log });
  registro.arvoreLimpa = registro.arvoreLimpa && git('status', '--short') === '' && git('rev-parse', 'HEAD') === registro.commit;
  writeFileSync(FECHAMENTO, `${JSON.stringify(registro, null, 2)}\n`);
  console.log(`${comando} -> ${status} (${registro.comandos.at(-1).segundos} s)`);
}
process.exit(registro.arvoreLimpa && registro.comandos.every((c) => c.saida === 0) ? 0 : 1);
