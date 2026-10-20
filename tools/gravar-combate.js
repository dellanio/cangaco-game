#!/usr/bin/env node
'use strict';

// J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES, tarefa 3 — grava `tests/fixtures/gravacao-combate-20min.json`: 12 000 ticks
// (20 min a 10 Hz) de escaramuca com combate, para o harness `npm run determinismo`. Imprime o que aconteceu (os
// eventos de combate), para quem grava conferir que a partida exercita o tiro, o arco e a distancia.

const fs = require('node:fs');
const { createServer } = require('vite');

async function main() {
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent' });
  try {
    const { gravarCombate } = await server.ssrLoadModule('/tests/helpers/roteiro-de-combate.ts');
    const r = gravarCombate();
    fs.mkdirSync('tests/fixtures', { recursive: true });
    fs.writeFileSync('tests/fixtures/gravacao-combate-20min.json', JSON.stringify(r.gravacao));
    console.log(`gravar-combate: ${r.gravacao.entradas.length} entradas`);
    console.log(`eventos: ${JSON.stringify(r.eventos)}`);
    console.log(`sobreviventes: ${JSON.stringify(r.sobreviventes)}`);
  } finally {
    await server.close();
  }
}

main().catch((erro) => {
  console.error(`gravar-combate: ${erro.message}`);
  process.exitCode = 1;
});
