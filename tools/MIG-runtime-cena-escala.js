/** WP-009 — evidencia visual da escala: renderiza as cenas de `src/three/medir-cena-escala.ts`
 *  e grava os prints. Nao e o jogo: nenhuma partida e carregada.
 *  Uso: node tools/MIG-runtime-cena-escala.js
 */
const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const RAIZ = path.resolve(__dirname, '..');
const SAIDA = path.join(RAIZ, '..', '40-verificacao', 'migracao', 'escala');
const PORTA = Number(process.env.MIG_CENA_PORTA ?? 5205);
const ORIGEM = `http://127.0.0.1:${PORTA}`;

const CENAS = [
  { nome: 'unidades', arquivo: 'cena-unidades-armazem.png' },
  { nome: 'armazem', arquivo: 'armazem-footprint.png' },
  { nome: 'quartel', arquivo: 'quartel-footprint.png' },
];

async function esperarServidor(url, timeoutMs) {
  const inicio = Date.now();
  for (;;) {
    try { if ((await globalThis.fetch(url)).ok) return true; } catch { /* ainda subindo */ }
    if (Date.now() - inicio > timeoutMs) return false;
    await delay(200);
  }
}

(async () => {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'pipe' });
  let browser;
  const registro = [];
  try {
    if (!await esperarServidor(`${ORIGEM}/tools/MIG-cena-escala.html`, 30000)) throw new Error('vite nao respondeu');
    browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
    fs.mkdirSync(SAIDA, { recursive: true });
    for (const cena of CENAS) {
      const context = await browser.newContext({ viewport: { width: 1200, height: 920 } });
      const page = await context.newPage();
      const erros = [];
      page.on('pageerror', erro => erros.push(String(erro)));
      page.on('console', msg => { if (msg.type() === 'error') erros.push(msg.text()); });
      await page.goto(`${ORIGEM}/tools/MIG-cena-escala.html?cena=${cena.nome}`);
      await page.waitForFunction(() => globalThis.window.__migCena, null, { timeout: 180000 });
      const estado = await page.evaluate(() => globalThis.window.__migCena);
      if (estado.erro) throw new Error(`${cena.nome}: ${estado.erro}`);
      if (erros.length) throw new Error(`${cena.nome}: erro de console: ${erros.join(' | ')}`);
      const arquivo = path.join(SAIDA, cena.arquivo);
      await page.locator('canvas').screenshot({ path: arquivo });
      await context.close();
      registro.push({ cena: cena.nome, arquivo, itens: estado.itens, errosDeConsole: erros.length });
      console.log(`${cena.nome.padEnd(10)} -> ${cena.arquivo} (${estado.itens} itens)`);
    }
    fs.writeFileSync(path.join(SAIDA, 'CENAS-ESCALA.json'), JSON.stringify({
      _doc: 'WP-009: prints de evidencia da escala relativa. Camera do runtime (cameraDoGrid, elevacao 59,036, azimute 0), uma DirectionalLight como em game.ts:54, grade do footprint de data/buildings.json sobreposta.',
      canvas: { largura: 1180, altura: 900 },
      renderizador: 'Chromium headless do Playwright com SwiftShader — diagnostico visual, nao prova de desempenho de GPU.',
      cenas: registro,
    }, null, 2) + '\n');
    console.log(`\nPrints em: ${SAIDA}`);
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
