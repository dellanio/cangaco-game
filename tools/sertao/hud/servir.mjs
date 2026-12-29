// node tools/sertao/hud/servir.mjs: serve o dist-sertao em http://localhost:5499 para as medidas da HUD. Antes: npm run build:sertao. Ctrl+C encerra.
import { preview } from 'vite';
await preview({ configFile: 'vite.sertao.config.mts', logLevel: 'error', preview: { port: 5499, strictPort: true, open: false } });
