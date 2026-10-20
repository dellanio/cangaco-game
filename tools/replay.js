#!/usr/bin/env node
'use strict';

// J-SAVE-GRAVACAO-E-HASH — reproduz uma gravacao sem tela e imprime os checkpoints (`tick hash`).
//   npm run replay -- <arquivo> [--ate N] [--cada N]
// Sem --ate, vai ate o ultimo tick com comando; sem --cada, usa data/multiplayer.json hashACadaTicks.
// Mesmo mecanismo do tools/sim.js: TypeScript via vite ssrLoadModule, zero dependencia nova.

const fs = require('node:fs');
const { createServer } = require('vite');

function argumento(args, nome) {
  const i = args.indexOf(nome);
  return i >= 0 ? Number(args[i + 1]) : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const arquivo = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
  if (!arquivo) {
    console.error('replay: uso: npm run replay -- <arquivo> [--ate N] [--cada N]');
    process.exit(1);
    return;
  }
  const gravacao = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent' });
  try {
    const { reproduzir } = await server.ssrLoadModule('/src/gravacao.ts');
    const cada = argumento(args, '--cada') ?? JSON.parse(fs.readFileSync('data/multiplayer.json', 'utf8')).hashACadaTicks;
    const ate = argumento(args, '--ate') ?? Math.max(0, ...gravacao.entradas.map((e) => e.tick));
    reproduzir(gravacao, { ateTick: ate, aCadaTicks: cada, aoCheckpoint: (tick, hash) => console.log(`${tick} ${hash}`) });
  } finally {
    await server.close();
  }
}

main().catch((erro) => {
  console.error(`replay: ${erro.message}`);
  process.exitCode = 1;
});
