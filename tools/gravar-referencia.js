#!/usr/bin/env node
'use strict';

// J-SAVE-GRAVACAO-E-HASH, tarefa 7 — a referencia do multiplayer (escaramuca de 3 000 ticks, checkpoints a cada 100, linhas `tick hash`):
//   tests/fixtures/gravacao-solo-referencia.json               a gravacao (o save inicial e da versao 4, de proposito: o M1 a usa de save v4)
//   tests/fixtures/gravacao-solo-referencia.hashes.json        a BASE da fase M0. Desde o M1 o estado tem campos novos (`ladosHumanos`,
//                                                              `donoDoTile`) e o hash da base e o do estado SEM eles: o teste do M1 compara contra ela
//   tests/fixtures/gravacao-solo-referencia.hashes-da-vila.json  o estado SEM a tropa e sem a nevoa, gravado com a simulacao de `5f53e92a`
//                                                              (antes das regras de batalha do B2 da Fase K). Nao se regrava daqui: e a prova de
//                                                              que so a tropa mudou. A gravacao passou a `versao: 2` sem mudar comando nenhum.
//                                                              Do 2500 em diante, a de K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA (PROGRESS, 2026-12-24)
//   tests/fixtures/gravacao-solo-referencia.hashes-atual.json  os hashes do estado de HOJE (o que `npm run replay` imprime)
// Sem argumento: reproduz a gravacao que ja esta no disco e regrava so o `-atual`. `--regravar-tudo`: grava a partida de novo
// (gravacao + base): so de proposito. A base e a prova de nao-regressao do M1 e do M2: hash que muda sem a sim ter mudado de
// proposito e bug.

const fs = require('node:fs');
const { createServer } = require('vite');

async function main() {
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom' });
  try {
    const { criarGravador, reproduzir } = await server.ssrLoadModule('/src/gravacao.ts');
    const { criarSessao } = await server.ssrLoadModule('/src/sessao.ts');
    const tudo = process.argv.includes('--regravar-tudo');
    const arquivo = 'tests/fixtures/gravacao-solo-referencia.json';
    let gravacao;
    if (tudo) {
      const roteiro = await server.ssrLoadModule('/tests/helpers/roteiro-de-gravacao.ts');
      const s0 = roteiro.escaramucaDoRoteiro();
      const mapa = roteiro.roteiroDaEscaramuca(s0);
      const gravador = criarGravador(s0);
      const sessao = criarSessao(s0, { gravador });
      for (let t = 1; t <= roteiro.TICKS_DO_ROTEIRO; t += 1) {
        for (const c of mapa.get(t) ?? []) sessao.enviar(c);
        sessao.passo();
      }
      gravacao = gravador.gravacao();
      fs.mkdirSync('tests/fixtures', { recursive: true });
      fs.writeFileSync(arquivo, JSON.stringify(gravacao));
    } else {
      gravacao = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    }
    const linhas = [];
    reproduzir(gravacao, { ateTick: 3000, aCadaTicks: 100, aoCheckpoint: (t, h) => linhas.push(`${t} ${h}`) });
    const destino = tudo ? 'hashes' : 'hashes-atual';
    fs.writeFileSync(`tests/fixtures/gravacao-solo-referencia.${destino}.json`, `${JSON.stringify(linhas, null, 2)}
`);
    console.log(`gravar-referencia: ${gravacao.entradas.length} entradas, ${linhas.length} checkpoints em ${destino}`);
  } finally {
    await server.close();
  }
}

main().catch((erro) => {
  console.error(`gravar-referencia: ${erro.message}`);
  process.exitCode = 1;
});
