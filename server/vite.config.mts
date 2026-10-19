import { defineConfig } from 'vite';

/**
 * J-ENTREGA-SERVIDOR-DE-SALA — empacota `src/principal.ts` (com `../src/rede` e `../src/sim`, que viram um arquivo so)
 * em `dist/principal.js`. O `ws` fica de fora: vem do node_modules da maquina (`npm ci` na raiz).
 */
export default defineConfig({
  build: {
    ssr: 'src/principal.ts',
    outDir: 'dist',
    emptyOutDir: true,
    target: 'node22',
    minify: false,
  },
});
