// Icones dos predios e das mercadorias e retratos da gente, fotografados dos modelos do jogo.
// uso: node tools/sertao/retratos.mjs     grava em public/sertao-novo/{icones-predios,icones-mercadorias,retratos}/ e refaz o manifesto
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PASTA = path.join(RAIZ, 'public/sertao-novo');
const servidor = await createServer({ root: RAIZ, configFile: path.join(RAIZ, 'vite.sertao.config.mts'), logLevel: 'error', server: { port: 5441, strictPort: true, hmr: false }, cacheDir: path.join(RAIZ, 'node_modules/.vite-retratos') });
let navegador;
try {
  await servidor.listen();
  navegador = await chromium.launch({ args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const pagina = await navegador.newPage({ viewport: { width: 1000, height: 800 } });
  const recados = [];
  pagina.on('console', (m) => { if (m.type() === 'error') recados.push(m.text()); else if (m.text().startsWith('retratos')) console.log(m.text()); });
  await pagina.goto('http://localhost:5441/tools/sertao/retratos/index.html', { timeout: 180_000 });
  await pagina.waitForFunction(() => window.__retratos !== undefined, null, { timeout: 60_000 });
  const fotos = await pagina.evaluate(() => window.__retratos);
  if (fotos.erro !== undefined || recados.length > 0) throw new Error([fotos.erro, ...recados].filter(Boolean).join('\n'));
  for (const grupo of new Set(Object.keys(fotos).map((k) => k.split('/')[0]))) { rmSync(path.join(PASTA, grupo), { recursive: true, force: true }); mkdirSync(path.join(PASTA, grupo), { recursive: true }); }
  for (const [nome, url] of Object.entries(fotos)) writeFileSync(path.join(PASTA, `${nome}.webp`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  console.log(`retratos: ${Object.keys(fotos).length}`);
} finally {
  await navegador?.close();
  await servidor.close();
}
execFileSync(process.execPath, [path.join(RAIZ, 'tools/sertao/manifesto.mjs')], { stdio: 'inherit' });
