// K-TELA-SERTAO-PAGINA — o build do sertao novo. Sai em dist-sertao/, com `public/` limitado a `sertao-novo/`: o Vite copia
// a pasta publica inteira, e a dos modelos antigos nao pode ir junto.
import { cpSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { conexaoViva } from './tools/conexao-viva.mjs';
import { peleDoSertao } from './tools/sertao/pele.mjs';

const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
export default defineConfig({
  define: { __COMMIT_DO_BUILD__: JSON.stringify(commit) },
  plugins: [peleDoSertao(), conexaoViva(), {
    name: 'so-a-arte-nova',
    apply: 'build',
    writeBundle() {
      rmSync('dist-sertao/sertao-novo', { recursive: true, force: true });
      cpSync('public/sertao-novo', 'dist-sertao/sertao-novo', { recursive: true });
    },
  }],
  build: { outDir: 'dist-sertao', copyPublicDir: false, manifest: true, chunkSizeWarningLimit: 1500, rolldownOptions: { input: 'sertao.html' } },
  preview: { open: false },
});
