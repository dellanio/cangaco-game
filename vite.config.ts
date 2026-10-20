import { defineConfig } from "vite";

// Build estático (site) servido por nginx-alpine. `base: "./"` permite servir em subdomínio ou subpasta.
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: { manualChunks: { three: ["three"] } },
    },
  },
  server: { port: 5173, strictPort: true },
});
