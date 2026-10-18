#!/usr/bin/env node
'use strict';

// J-SAVE-GRAVACAO-E-HASH, tarefa 7 — regrava a dupla de referencia do multiplayer:
//   tests/fixtures/gravacao-solo-referencia.json         (a gravacao: escaramuca de 3 000 ticks com comandos)
//   tests/fixtures/gravacao-solo-referencia.hashes.json  (os checkpoints a cada 100 ticks, linhas `tick hash`)
// So se regrava de proposito (mudanca de sim, ex.: hypot -> sqrt no M2). O M1 e o M2 usam a dupla como
// prova de nao-regressao: hash que muda sem a sim ter mudado de proposito e bug.

const fs = require('node:fs');
const { createServer } = require('vite');

async function main() {
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom' });
  try {
    const { criarGravador, reproduzir } = await server.ssrLoadModule('/src/gravacao.ts');
    const { criarSessao } = await server.ssrLoadModule('/src/sessao.ts');
    const roteiro = await server.ssrLoadModule('/tests/helpers/roteiro-de-gravacao.ts');
    const s0 = roteiro.escaramucaDoRoteiro();
    const mapa = roteiro.roteiroDaEscaramuca(s0);
    const gravador = criarGravador(s0);
    const sessao = criarSessao(s0, { gravador });
    for (let t = 1; t <= roteiro.TICKS_DO_ROTEIRO; t += 1) {
      for (const c of mapa.get(t) ?? []) sessao.enviar(c);
      sessao.passo();
    }
    const gravacao = gravador.gravacao();
    const linhas = [];
    reproduzir(gravacao, { ateTick: roteiro.TICKS_DO_ROTEIRO, aCadaTicks: 100, aoCheckpoint: (t, h) => linhas.push(`${t} ${h}`) });
    fs.mkdirSync('tests/fixtures', { recursive: true });
    fs.writeFileSync('tests/fixtures/gravacao-solo-referencia.json', JSON.stringify(gravacao));
    fs.writeFileSync('tests/fixtures/gravacao-solo-referencia.hashes.json', `${JSON.stringify(linhas, null, 2)}\n`);
    console.log(`gravar-referencia: ${gravacao.entradas.length} entradas, ${linhas.length} checkpoints`);
  } finally {
    await server.close();
  }
}

main().catch((erro) => {
  console.error(`gravar-referencia: ${erro.message}`);
  process.exitCode = 1;
});
