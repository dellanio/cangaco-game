// I-ENTREGA-PLAYTEST — o unico ajuste do Vite: o commit do build entra no bundle, para o relato do
// playtest dizer que versao a pessoa jogou (`src/commit-do-build.ts`). Sem git (um zip do codigo),
// o valor e `desconhecido`. O resto e o padrao do Vite, como antes deste arquivo existir.
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { conexaoViva } from './tools/conexao-viva.mjs';
import { peleDoSertao } from './tools/sertao/pele.mjs';

function commitDoBuild(): string {
  try {
    return execSync('git describe --always --dirty --abbrev=7', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'desconhecido';
  }
}

export default defineConfig({
  // K-TELA-SERTAO-PAGINA: so age no pedido `estilo.css?sertao`, que so a sertao.html faz
  plugins: [peleDoSertao(), conexaoViva()],
  define: { __COMMIT_DO_BUILD__: JSON.stringify(commitDoBuild()) },
});
