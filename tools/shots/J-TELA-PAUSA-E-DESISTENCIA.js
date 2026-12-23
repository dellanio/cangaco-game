'use strict';

// J-TELA-PAUSA-E-DESISTENCIA (M5, aceite 3) — numa sala de verdade: o A aperta P e as DUAS paginas param no mesmo tick (com o
// aviso "<nome> pausou a partida"); o A aperta P de novo e as duas voltam a andar; depois o B desiste pelo menu (aba Opcoes,
// "Desistir da partida", confirmacao) e a pagina do A mostra a tela de vitoria, a do B a de derrota. Apertos com
// mouse.down / 150 ms / mouse.up; o jogo roda despausado (CLAUDE.md §8).

const { subirServidorDeSalas, apertar, ambiente, salaIniciada, esperarPasso } = require('./_sala');
const fs = require('node:fs');

const tickDe = (p) => p.evaluate(() => window.__cangaco.tickEHash().tick);

async function roteiro({ page, afirmar }) {
  const origem = new (require('node:url').URL)(page.url()).origin;
  const { porta, filho } = await subirServidorDeSalas();
  const servidor = `127.0.0.1:${porta}`;
  const amb = ambiente({ page, prefixo: 'J-TELA-PAUSA-E-DESISTENCIA' });
  try {
    const { A, B } = await salaIniciada({ origem, servidor, nova: amb.nova });
    const antes = await esperarPasso(A, 30);
    afirmar((await tickDe(A)) > 20, 'a partida deveria estar andando antes da pausa');

    // ---- pausa: o A aperta P, as duas paginas param no MESMO tick ----
    await A.keyboard.press('p');
    await A.waitForFunction(() => /pausou/.test(window.document.querySelector('#aviso-de-espera')?.textContent ?? ''), null, { timeout: 10_000 });
    await B.waitForFunction(() => /pausou/.test(window.document.querySelector('#aviso-de-espera')?.textContent ?? ''), null, { timeout: 10_000 });
    await A.waitForTimeout(1200);
    const [a1, b1] = [await tickDe(A), await tickDe(B)];
    await A.waitForTimeout(1500);
    const [a2, b2] = [await tickDe(A), await tickDe(B)];
    afirmar(a1 === b1, `as duas paginas deveriam parar no mesmo tick: A ${a1}, B ${b1}`);
    afirmar(a2 === a1 && b2 === b1, `parada de verdade: A ${a1}->${a2}, B ${b1}->${b2}`);
    const textoDaPausa = (await B.locator('#aviso-de-espera').textContent()) ?? '';
    afirmar(textoDaPausa.includes('Ana'), `o aviso do B deveria dizer quem pausou (Ana): '${textoDaPausa}'`);
    const pausada = await amb.captura(B, 'pausada-b');

    // ---- despausa: o A aperta P e as duas voltam a andar ----
    await A.keyboard.press('p');
    const depois = [await esperarPasso(A, a2 + 20), await esperarPasso(B, b2 + 20)];
    const [a3, b3] = [await tickDe(A), await tickDe(B)];
    afirmar(a3 > a2 + 10 && b3 > b2 + 10, `as duas deveriam voltar a andar: A ${a2}->${a3}, B ${b2}->${b3}`);

    // ---- o B desiste pelo menu (aba Opcoes) e o A ve a vitoria ----
    await apertar(B, '#abas [data-aba="opcoes"]');
    await B.waitForSelector('#opcoes [data-acao="desistir"]', { state: 'visible' });
    await apertar(B, '#opcoes [data-acao="desistir"]');
    await B.waitForSelector('#opcoes [data-acao="desistir-sim"]', { state: 'visible' });
    const confirmacao = await amb.captura(B, 'desistir-confirma');
    await apertar(B, '#opcoes [data-acao="desistir-sim"]');
    await A.waitForFunction(() => window.document.querySelector('#fim-de-partida')?.getAttribute('data-fim') === 'vitoria', null, { timeout: 20_000 });
    await B.waitForFunction(() => window.document.querySelector('#fim-de-partida')?.getAttribute('data-fim') === 'derrota', null, { timeout: 20_000 });
    const vitoria = await amb.captura(A, 'vitoria-a');
    const derrota = await amb.captura(B, 'derrota-b');
    afirmar(amb.erros.length === 0, `erros de console: ${amb.erros.join(' | ')}`);
    fs.mkdirSync('test-output', { recursive: true });
    fs.writeFileSync('test-output/J-TELA-PAUSA-E-DESISTENCIA.json', JSON.stringify({ tickDaPausa: a1, ticksDepoisDeDespausar: [a3, b3], esperas: { antes, depois }, capturas: [pausada, confirmacao, vitoria, derrota] }, null, 2));
  } finally {
    await amb.fechar();
    filho.kill();
  }
}

module.exports = { roteiro };
