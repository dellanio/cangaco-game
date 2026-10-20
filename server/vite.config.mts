import { defineConfig } from 'vite';

/**
 * J-ENTREGA-SERVIDOR-DE-SALA / J-SAVE-JUIZ-NO-SERVIDOR — empacota `src/principal.ts` e `src/juiz-worker.ts` (com
 * `../src/rede` e `../src/sim`, que viram arquivos de `dist/`). O `ws` fica de fora: vem do node_modules da maquina
 * (`npm ci` na raiz). O `juiz-worker.js` precisa ficar ao lado do `principal.js` (o servidor o abre numa worker_thread).
 */
export default defineConfig({
  build: {
    ssr: true,
    outDir: 'dist',
    emptyOutDir: true,
    target: 'node22',
    minify: false,
    rollupOptions: {
      input: { principal: 'src/principal.ts', 'juiz-worker': 'src/juiz-worker.ts' },
      output: { entryFileNames: '[name].js' },
    },
  },
});
