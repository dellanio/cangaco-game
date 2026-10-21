// I-ENTREGA-PLAYTEST — o unico ajuste do Vite: o commit do build entra no bundle, para o relato do
// playtest dizer que versao a pessoa jogou (`src/commit-do-build.ts`). Sem git (um zip do codigo),
// o valor e `desconhecido`. O resto e o padrao do Vite, como antes deste arquivo existir.
import { execSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

function commitDoBuild(): string {
  try {
    return execSync('git describe --always --dirty --abbrev=7', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'desconhecido';
  }
}

export default defineConfig({
  // O HTML autônomo contém masters nativos incorporados; já está pronto para servir.
  // Evita passar dezenas de MB de base64 pelo transformador HTML/JS do Vite.
  plugins: [{
    name: 'depuracao-unidades-estatica',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/test-output/depuracao-unidades.html') return next();
        const file = resolve(server.config.root, 'test-output/depuracao-unidades.html');
        if (!existsSync(file)) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Content-Length', statSync(file).size);
        res.setHeader('Cache-Control', 'no-store');
        createReadStream(file).on('error', (error) => res.destroy(error)).pipe(res);
      });
    },
  }],
  define: { __COMMIT_DO_BUILD__: JSON.stringify(commitDoBuild()) },
});
