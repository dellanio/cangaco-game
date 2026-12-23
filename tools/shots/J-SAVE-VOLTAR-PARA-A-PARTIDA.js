'use strict';

// J-SAVE-VOLTAR-PARA-A-PARTIDA (M5, aceite 3) — a pagina do B recarrega (F5) no meio da partida e volta para a MESMA partida:
// o link `/sala/<CODIGO>` leva ao saguao, o token (localStorage) e o nome ja estao la, o servidor manda o `retomar` (save do
// juiz + turnos pendentes), a pagina roda o que faltava sem desenhar e entra no ritmo. Depois, os hashes das duas paginas
// batem tick a tick. O servidor do roteiro e o bundle compilado (o juiz roda numa `worker_thread` de verdade).

const { ESPERA_DA_PAGINA, subirServidorDeSalas, ambiente, salaIniciada, esperarPasso, compararHistorias } = require('./_sala');
const fs = require('node:fs');

async function roteiro({ page, afirmar }) {
  const origem = new (require('node:url').URL)(page.url()).origin;
  const { porta, filho } = await subirServidorDeSalas();
  const servidor = `127.0.0.1:${porta}`;
  const amb = ambiente({ page, prefixo: 'J-SAVE-VOLTAR-PARA-A-PARTIDA' });
  try {
    const { A, B, codigo } = await salaIniciada({ origem, servidor, nova: amb.nova });
    await A.evaluate(() => window.__cangaco.registrarHashesPorTick());
    await B.evaluate(() => window.__cangaco.registrarHashesPorTick());
    const antes = await esperarPasso(B, 80);
    const tickAntes = (await B.evaluate(() => window.__cangaco.tickEHash())).tick;
    afirmar(tickAntes > 40, `a partida deveria estar andando antes do F5, o B estava no tick ${tickAntes}`);

    // F5 no B, no meio da partida
    await B.reload();
    await B.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__cangaco.registrarHashesPorTick), null, { timeout: ESPERA_DA_PAGINA });
    await B.evaluate(() => window.__cangaco.registrarHashesPorTick());
    const voltou = (await B.evaluate(() => window.__cangaco.tickEHash())).tick;
    afirmar(voltou >= tickAntes, `o B deveria voltar para a mesma partida (tick ${tickAntes} ou mais), voltou no ${voltou}`);
    afirmar(await B.locator('#jogo canvas').count() === 1, 'a pagina do B deveria ter o canvas do jogo depois do F5');
    afirmar(await B.locator('[data-tela="sem-sala"]').count() === 0, 'o B nao deveria cair na tela de sala inexistente');

    // os dois jogam mais 70 passos, e os hashes
    const depois = [await esperarPasso(B, voltou + 70), await esperarPasso(A, voltou + 70)];
    const partidaB = await amb.captura(B, 'partida-b-depois-do-f5');
    const { comuns, diferentes, ultimoA, ultimoB } = await compararHistorias(A, B);
    afirmar(ultimoB > voltou + 60, `o B deveria seguir andando depois do F5 (do ${voltou} ao ${ultimoB})`);
    afirmar(Math.abs(ultimoA - ultimoB) < 40, `as duas paginas deveriam estar perto uma da outra: A no ${ultimoA}, B no ${ultimoB}`);
    afirmar(comuns.length >= 60, `as duas paginas deveriam ter visto 60 ticks em comum depois do F5, viram ${comuns.length}`);
    afirmar(diferentes.length === 0, `hashes diferentes no mesmo tick depois do F5: ${diferentes.slice(0, 5).join(',')}`);
    afirmar(amb.erros.length === 0, `erros de console: ${amb.erros.join(' | ')}`);
    fs.mkdirSync('test-output', { recursive: true });
    fs.writeFileSync('test-output/J-SAVE-VOLTAR-PARA-A-PARTIDA.json', JSON.stringify({ codigo, tickAntesDoF5: tickAntes, tickAoVoltar: voltou, ticksEmComum: comuns.length, ticksDiferentes: diferentes.length, ultimoA, ultimoB, esperas: { antes, depois }, captura: partidaB }, null, 2));
  } finally {
    await amb.fechar();
    filho.kill();
  }
}

module.exports = { roteiro };
