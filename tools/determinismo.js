#!/usr/bin/env node
'use strict';

// J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES (R6) — roda UMA gravacao no Node e nos navegadores do Playwright
// (chromium, firefox, webkit) e compara os checkpoints. Sai 0 so se todas as listas forem iguais.
//   npm run determinismo -- <gravacao> [--cada N] [--ate N] [--navegadores chromium,firefox,webkit]
//                                      [--sabotar-no-node]
// `--sabotar-no-node` altera um comando SO na copia do Node (aceite 4: prova que o harness enxerga divergencia).
// Evidencia: test-output/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.json (checkpoints, tempo por motor, primeiro tick
// divergente). `CANGACO_DETERMINISMO_SAIDA` troca o arquivo (o teste do harness nao escreve por cima da evidencia real).
// Os navegadores: `npx playwright install firefox webkit` uma vez na maquina local (CLAUDE.md §13 para a nuvem).

const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { createServer } = require('vite');
const playwright = require('@playwright/test');

const TODOS = ['chromium', 'firefox', 'webkit'];
const COM_VALOR = new Set(['--cada', '--ate', '--navegadores']);

function opcao(args, nome) {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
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

/** O primeiro checkpoint em que as duas listas diferem, ou null. */
function primeiraDivergencia(a, b) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    if (!a[i] || !b[i] || a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) {
      return { posicao: i, tick: (a[i] || b[i])[0], a: a[i] || null, b: b[i] || null };
    }
  }
  return null;
}

/** Aceite 4: troca o destino do primeiro MoveUnits. So a copia do Node usa isto. */
function sabotada(gravacao) {
  const copia = JSON.parse(JSON.stringify(gravacao));
  for (const e of copia.entradas) {
    const c = e.comandos.find((x) => x.type === 'MoveUnits');
    if (c) {
      c.destino.gx += 3;
      return copia;
    }
  }
  throw new Error('--sabotar-no-node: a gravacao nao tem MoveUnits para alterar');
}

async function main() {
  const args = process.argv.slice(2);
  const arquivo = args.find((a, i) => !a.startsWith('--') && !(i > 0 && COM_VALOR.has(args[i - 1])));
  if (!arquivo) {
    console.error('determinismo: uso: npm run determinismo -- <gravacao> [--cada N] [--ate N] [--navegadores a,b] [--sabotar-no-node]');
    process.exit(2);
    return;
  }
  const cada = Number(opcao(args, '--cada') ?? 500);
  const navegadores = (opcao(args, '--navegadores') ?? TODOS.join(',')).split(',');
  const gravacao = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const ate = Number(opcao(args, '--ate') ?? Math.max(0, ...gravacao.entradas.map((e) => e.tick)));
  const relativo = `/${path.relative(process.cwd(), path.resolve(arquivo)).split(path.sep).join('/')}`;

  const porta = await portaLivre();
  const server = await createServer({
    logLevel: 'silent',
    server: { port: porta, strictPort: true, host: '127.0.0.1', watch: null, hmr: false },
  });
  await server.listen();
  const resultados = {};
  try {
    // Node: o mesmo `reproduzir`, pelo mesmo Vite
    const { reproduzir } = await server.ssrLoadModule('/src/gravacao.ts');
    const doNode = args.includes('--sabotar-no-node') ? sabotada(gravacao) : gravacao;
    const pontosDoNode = [];
    const t0 = Date.now();
    reproduzir(doNode, { ateTick: ate, aCadaTicks: cada, aoCheckpoint: (t, h) => pontosDoNode.push([t, h]) });
    resultados.node = { checkpoints: pontosDoNode, ms: Date.now() - t0 };

    for (const nome of navegadores) {
      const motor = playwright[nome];
      if (!motor) throw new Error(`navegador desconhecido: '${nome}' (use ${TODOS.join(', ')})`);
      const browser = await motor.launch();
      try {
        const page = await browser.newPage();
        const erros = [];
        page.on('pageerror', (e) => erros.push(String(e)));
        await page.goto(`http://127.0.0.1:${porta}/tools/determinismo/pagina.html?g=${encodeURIComponent(relativo)}&cada=${cada}&ate=${ate}`);
        await page.waitForFunction(() => window.__resultado !== undefined, null, { timeout: 600_000 });
        const r = await page.evaluate(() => window.__resultado);
        if (!r.ok) throw new Error(`${nome}: ${r.erro}${erros.length ? ` | ${erros.join(' | ')}` : ''}`);
        resultados[nome] = { checkpoints: r.checkpoints, ms: r.ms, motor: r.motor };
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server.close();
  }

  const divergencias = [];
  for (const nome of Object.keys(resultados)) {
    if (nome === 'node') continue;
    const d = primeiraDivergencia(resultados.node.checkpoints, resultados[nome].checkpoints);
    if (d) divergencias.push({ motor: nome, ...d });
  }
  const saida = process.env.CANGACO_DETERMINISMO_SAIDA ?? 'test-output/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.json';
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, JSON.stringify({
    gravacao: arquivo,
    ate,
    aCadaTicks: cada,
    iguais: divergencias.length === 0,
    primeiroTickDivergente: divergencias.length ? Math.min(...divergencias.map((d) => d.tick)) : null,
    divergencias,
    tempoMsPorMotor: Object.fromEntries(Object.entries(resultados).map(([n, r]) => [n, r.ms])),
    motores: Object.fromEntries(Object.entries(resultados).filter(([n]) => n !== 'node').map(([n, r]) => [n, r.motor])),
    checkpoints: resultados.node.checkpoints,
  }, null, 2));

  if (divergencias.length === 0) {
    console.log(`determinismo: ${Object.keys(resultados).join(', ')} iguais em ${resultados.node.checkpoints.length} checkpoints (a cada ${cada} ticks, ate ${ate}).`);
    return;
  }
  for (const d of divergencias) {
    console.error(`determinismo: ${d.motor} diverge do node no checkpoint do tick ${d.tick} (node ${d.a && d.a[1]}, ${d.motor} ${d.b && d.b[1]}).`);
  }
  process.exitCode = 1;
}

main().catch((erro) => {
  console.error(`determinismo: ${erro.message}`);
  process.exitCode = 2;
});
