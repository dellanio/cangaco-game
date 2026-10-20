#!/usr/bin/env node
'use strict';

// J-COMBATE-TIMES-E-QUATRO-LADOS (M6, tarefa 1) — o tempo de tick de uma escaramuca com TODAS as vilas de um mapa de sala
// jogadas pela IA, no Node e no Chromium (e, se pedir, no Firefox e no WebKit). Grava a media, o p95 e o p99 em
// test-output/J-COMBATE-TIMES-E-QUATRO-LADOS-medida.json (EVIDENCIA da maquina onde rodou, nunca asserção — CLAUDE.md §8).
//
//   node tools/medir-tick.js [--mapa quatro-cantos] [--ticks 18000] [--navegadores chromium]
//
// A regra da spec: se o p95 passar de 50 ms (metade do tick de 100 ms), a fase para e a decisao e do operador.

const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const { createServer } = require('vite');
const playwright = require('@playwright/test');

const LIMITE_DO_P95_MS = 50;

function opcao(args, nome, padrao) {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : padrao;
}

function portaLivre() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const mapa = opcao(args, '--mapa', 'quatro-cantos');
  const ticks = Number(opcao(args, '--ticks', 18000));
  const navegadores = (opcao(args, '--navegadores', 'chromium') || '').split(',').filter(Boolean);
  const porta = await portaLivre();
  const server = await createServer({ logLevel: 'silent', server: { port: porta, strictPort: true, host: '127.0.0.1', watch: null, hmr: false } });
  await server.listen();
  const medidas = {};
  try {
    const { medirTicks } = await server.ssrLoadModule('/tools/medida/medir.ts');
    medidas.node = { motor: `node ${process.version}`, medida: medirTicks(mapa, ticks) };
    medidas['node-sem-paz'] = { motor: `node ${process.version}`, medida: medirTicks(mapa, ticks, 7, true) };
    for (const nome of navegadores) {
      const motor = playwright[nome];
      if (!motor) throw new Error(`navegador desconhecido: '${nome}'`);
      const browser = await motor.launch();
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${porta}/tools/medida/pagina.html?mapa=${encodeURIComponent(mapa)}&ticks=${ticks}`);
        await page.waitForFunction(() => window.__resultado !== undefined, null, { timeout: 1_800_000 });
        const r = await page.evaluate(() => window.__resultado);
        if (!r.ok) throw new Error(`${nome}: ${r.erro}`);
        medidas[nome] = { motor: r.motor, medida: r.medida };
        await page.goto(`http://127.0.0.1:${porta}/tools/medida/pagina.html?mapa=${encodeURIComponent(mapa)}&ticks=${ticks}&semPaz=1`);
        await page.waitForFunction(() => window.__resultado !== undefined && window.__resultado.medida && window.__resultado.medida.semPaz, null, { timeout: 1_800_000 });
        const rs = await page.evaluate(() => window.__resultado);
        if (!rs.ok) throw new Error(`${nome} sem paz: ${rs.erro}`);
        medidas[`${nome}-sem-paz`] = { motor: rs.motor, medida: rs.medida };
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server.close();
  }
  const acima = Object.entries(medidas).filter(([, m]) => m.medida.p95Ms > LIMITE_DO_P95_MS).map(([n]) => n);
  const maquina = { cpu: os.cpus()[0]?.model ?? 'desconhecida', nucleos: os.cpus().length, memoriaGB: Math.round(os.totalmem() / 1e9), so: `${os.platform()} ${os.release()}` };
  const saida = process.env.CANGACO_MEDIDA_SAIDA ?? 'test-output/J-COMBATE-TIMES-E-QUATRO-LADOS-medida.json';
  fs.mkdirSync('test-output', { recursive: true });
  fs.writeFileSync(saida, JSON.stringify({ mapa, ticks, limiteDoP95Ms: LIMITE_DO_P95_MS, p95PassouDoLimiteEm: acima, maquina, motores: medidas }, null, 2));
  for (const [nome, m] of Object.entries(medidas)) {
    const x = m.medida;
    console.log(`medir-tick: ${nome}: media ${x.mediaMs.toFixed(2)} ms, p95 ${x.p95Ms.toFixed(2)} ms, p99 ${x.p99Ms.toFixed(2)} ms, max ${x.maxMs.toFixed(1)} ms (${x.ticks} ticks, ${x.lados} vilas, ${x.semPaz ? 'sem paz' : 'com a paz do cenario'}; no fim ${x.unidadesNoFim} unidades e ${x.prediosNoFim} predios)`);
  }
  if (acima.length > 0) {
    console.error(`medir-tick: o p95 passou de ${LIMITE_DO_P95_MS} ms em ${acima.join(', ')}: PARE e escreva a decisao no PROGRESS (M6, tarefa 1).`);
    process.exitCode = 3;
  }
}

main().catch((e) => {
  console.error(`medir-tick: ${e.stack ?? e.message}`);
  process.exitCode = 2;
});
