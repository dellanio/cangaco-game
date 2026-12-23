'use strict';

// J-TERRENO-MAPAS-PARA-QUATRO (M6, aceite 2) — o saguao de 4 vagas e a partida num mapa para quatro: o A cria a sala, escolhe o mapa
// `quatro-cantos` (o saguao passa a ter 4 vagas), poe as vagas 2 e 3 como IA media e os times (A: vagas 0 e 1; B: vagas 2 e 3); o B
// entra pelo link; os dois ficam prontos e o A comeca. Os dois canvases mostram a partida e, depois de 20 s, os hashes batem
// tick a tick. A captura do MAPA INTEIRO e a prancha dos mapas de sala (`pranchaDasSalas`, sem a nevoa, com as vilas nas cores dos bandos); o minimapa do A (com a nevoa e a vista dividida do time) vai ao lado.
// Os apertos de botao usam mouse.down / 150 ms / mouse.up; o jogo roda despausado (CLAUDE.md §8).

const fs = require('node:fs');
const { Buffer } = require('node:buffer');
const { subirServidorDeSalas, apertar, ambiente, esperarPasso, compararHistorias } = require('./_sala');

async function roteiro({ page, afirmar }) {
  const origem = new (require('node:url').URL)(page.url()).origin;
  const { porta, filho } = await subirServidorDeSalas();
  const servidor = `127.0.0.1:${porta}`;
  const amb = ambiente({ page, prefixo: 'J-TERRENO-MAPAS-PARA-QUATRO' });
  try {
    const A = await amb.nova();
    await A.goto(`${origem}/?menu&servidor=${servidor}`);
    await A.waitForSelector('#menu-inicial [data-acao="amigos"]');
    await apertar(A, '#menu-inicial [data-acao="amigos"]');
    await A.waitForSelector('#saguao-nome');
    await A.fill('#saguao-nome', 'Ana');
    await apertar(A, '[data-acao="criar-sala"]');
    await A.waitForSelector('#saguao-link');
    const link = (await A.locator('#saguao-link').textContent()) ?? '';
    const codigo = link.slice(-4);

    // o saguao de 4 vagas: o mapa para quatro, o tipo e o time de cada vaga
    afirmar((await A.locator('.saguao-vaga').count()) === 2, 'o sertao tem 2 vagas no saguao');
    const opcoesDoMapa = await A.locator('[data-campo="mapa"] option').evaluateAll((os) => os.map((o) => o.value));
    afirmar(opcoesDoMapa.includes('quatro-cantos') && opcoesDoMapa.includes('triangulo'), `o seletor deveria oferecer os mapas de 3 e 4 vagas: ${opcoesDoMapa.join(',')}`);
    await A.selectOption('[data-campo="mapa"]', 'quatro-cantos');
    await A.waitForFunction(() => window.document.querySelectorAll('.saguao-vaga').length === 4);
    afirmar((await A.locator('.saguao-vaga').count()) === 4, 'o mapa quatro-cantos deveria dar 4 vagas');

    const B = await amb.nova();
    await B.goto(`${origem}/sala/${codigo}?servidor=${servidor}`);
    await B.waitForSelector('#saguao-nome');
    await B.fill('#saguao-nome', 'Bia');
    await apertar(B, '[data-acao="entrar-na-sala"]');
    await B.waitForSelector('#saguao-link');
    await A.waitForFunction(() => window.document.querySelectorAll('.saguao-vaga[data-tipo="humano"]').length === 2);
    await A.selectOption('[data-vaga-tipo="2"]', 'ia-medio');
    await A.selectOption('[data-vaga-tipo="3"]', 'ia-medio');
    for (const [indice, time] of [[0, '0'], [1, '0'], [2, '1'], [3, '1']]) await A.selectOption(`[data-vaga-time="${indice}"]`, time);
    await A.waitForFunction(() => ['2', '3'].every((i) => window.document.querySelector(`.saguao-vaga[data-vaga="${i}"]`)?.getAttribute('data-tipo') === 'ia-medio'));
    await apertar(B, '[data-acao="pronto"]');
    await A.waitForFunction(() => window.document.querySelector('.saguao-vaga[data-vaga="1"]')?.getAttribute('data-pronto') === 'true');
    await apertar(A, '[data-acao="pronto"]');
    await A.waitForFunction(() => window.document.querySelector('[data-acao="comecar"]')?.getAttribute('aria-disabled') === 'false');
    const marcas = await A.locator('.saguao-vaga .marca').allTextContents();
    afirmar(marcas.filter((m) => m.includes('Time A')).length === 2 && marcas.filter((m) => m.includes('Time B')).length === 2, `as quatro vagas deveriam mostrar o time: ${marcas.join(' | ')}`);
    const saguao = await amb.captura(A, 'saguao-de-4-vagas');
    await apertar(A, '[data-acao="comecar"]');
    for (const p of [A, B]) {
      try {
        await p.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__cangaco.registrarHashesPorTick), null, { timeout: 60_000 });
      } catch (causa) {
        throw new Error(`a partida nao ficou pronta; erros de console: ${amb.erros.join(' | ')}`, { cause: causa });
      }
      await p.evaluate(() => window.__cangaco.registrarHashesPorTick());
    }
    const esperas = [await esperarPasso(A, 200), await esperarPasso(B, 200)];

    const partidaDoA = await amb.captura(A, 'partida-a');
    const partidaDoB = await amb.captura(B, 'partida-b');
    // o MAPA INTEIRO: o minimapa do A ampliado 4x, sem suavizar
    const dataUrl = await A.evaluate(() => {
      const origemDoDesenho = window.document.querySelector('canvas[data-campo="minimapa"]');
      const grande = window.document.createElement('canvas');
      grande.width = origemDoDesenho.width * 4;
      grande.height = origemDoDesenho.height * 4;
      const ctx = grande.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(origemDoDesenho, 0, 0, grande.width, grande.height);
      return grande.toDataURL('image/png');
    });
    fs.mkdirSync('screenshots', { recursive: true });
    const minimapa = 'screenshots/J-TERRENO-MAPAS-PARA-QUATRO-minimapa-do-a.png';
    fs.writeFileSync(minimapa, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));

    // o MAPA INTEIRO sem a nevoa: a prancha dos dois mapas de sala (terreno, recursos e as vilas nas cores dos bandos)
    const { pranchaDasSalas } = await import('../gerar-mapas-de-sala.mjs');
    const { encodePng } = await import('../../skills/pianco-sprite-tools/scripts/png-rgba.mjs');
    const mapaInteiro = 'screenshots/J-TERRENO-MAPAS-PARA-QUATRO-mapa-inteiro.png';
    fs.writeFileSync(mapaInteiro, encodePng(pranchaDasSalas()));

    const { comuns, diferentes, ultimoA, ultimoB } = await compararHistorias(A, B);
    afirmar(ultimoA > 100 && ultimoB > 100, `as duas paginas deveriam andar: A no ${ultimoA}, B no ${ultimoB}`);
    afirmar(comuns.length >= 60, `as duas paginas deveriam ter visto 60 ticks em comum, viram ${comuns.length}`);
    afirmar(diferentes.length === 0, `hashes diferentes no mesmo tick: ${diferentes.slice(0, 5).join(',')}`);
    afirmar(amb.erros.length === 0, `erros de console: ${amb.erros.join(' | ')}`);
    fs.mkdirSync('test-output', { recursive: true });
    fs.writeFileSync('test-output/J-TERRENO-MAPAS-PARA-QUATRO-shot.json', JSON.stringify({ codigo, ticksEmComum: comuns.length, ticksDiferentes: diferentes.length, ultimoA, ultimoB, esperas, capturas: [saguao, partidaDoA, partidaDoB, minimapa, mapaInteiro] }, null, 2));
  } finally {
    await amb.fechar();
    filho.kill();
  }
}

module.exports = { roteiro };
