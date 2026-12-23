'use strict';

// Os pedacos que os roteiros da sala dividem (J-TELA-SALA-POR-LINK, J-SAVE-VOLTAR-PARA-A-PARTIDA,
// J-TELA-PAUSA-E-DESISTENCIA): compilar e subir o servidor de salas local, abrir paginas em contextos separados e levar dois
// jogadores da sala ate a partida. Nao e um roteiro (o `shot.js` so carrega shots/<nome>.js por nome; `shot:todos` pula o `_`).

const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');

const RAIZ = path.join(__dirname, '..', '..');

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

/** Compila o servidor (`vite build --config server/vite.config.mts`) e o sobe numa porta livre. */
async function subirServidorDeSalas() {
  execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', 'vite.config.mts'], {
    cwd: path.join(RAIZ, 'server'), stdio: 'ignore',
  });
  const porta = await portaLivre();
  const filho = spawn(process.execPath, [path.join(RAIZ, 'server', 'dist', 'principal.js')], {
    cwd: RAIZ, env: { ...process.env, PORTA: String(porta) }, stdio: 'ignore',
  });
  for (let n = 0; n < 50; n += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${porta}/saude`);
      if ((await r.text()) === 'ok') return { porta, filho };
    } catch {
      // ainda subindo
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  filho.kill();
  throw new Error('o servidor de salas nao respondeu em /saude');
}

/** Aperta como o jogador: mouse.down / 150 ms / mouse.up no centro do elemento. */
async function apertar(page, seletor) {
  await page.locator(seletor).first().scrollIntoViewIfNeeded();
  const caixa = await page.locator(seletor).first().boundingBox();
  if (caixa === null) throw new Error(`sem caixa para ${seletor}`);
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
}

/** O ambiente de um roteiro: as paginas em contextos separados, os erros de console e a captura de tela. */
function ambiente({ page, prefixo }) {
  const browser = page.context().browser();
  const erros = [];
  const contextos = [];
  const nova = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    contextos.push(ctx);
    const p = await ctx.newPage();
    if (process.env.CANGACO_SHOT_NUVEM === '1') {
      await p.route((alvo) => alvo.hostname !== 'localhost' && alvo.hostname !== '127.0.0.1' || alvo.pathname === '/favicon.ico',
        (rota) => rota.fulfill({ status: 204, body: '' }));
    }
    p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    p.on('pageerror', (e) => { erros.push(String(e)); });
    return p;
  };
  const captura = async (p, nome) => {
    fs.mkdirSync('screenshots', { recursive: true });
    const arquivo = `screenshots/${prefixo}-${nome}.png`;
    await p.screenshot({ path: arquivo });
    return arquivo;
  };
  const fechar = async () => { for (const ctx of contextos) await ctx.close().catch(() => undefined); };
  return { nova, captura, fechar, erros };
}

/**
 * Leva dois jogadores (Ana, dona; Bia, convidada pelo link) da sala ate a partida: os dois ficam prontos, A comeca e as
 * duas paginas ficam com a partida rodando. Devolve as paginas, o codigo e o link.
 */
async function salaIniciada({ origem, servidor, nova }) {
  const A = await nova();
  await A.goto(`${origem}/?menu&servidor=${servidor}`);
  await A.waitForSelector('#menu-inicial [data-acao="amigos"]');
  await apertar(A, '#menu-inicial [data-acao="amigos"]');
  await A.waitForSelector('#saguao-nome');
  await A.fill('#saguao-nome', 'Ana');
  await apertar(A, '[data-acao="criar-sala"]');
  await A.waitForSelector('#saguao-link');
  const link = (await A.locator('#saguao-link').textContent()) ?? '';
  const codigo = link.slice(-4);
  const B = await nova();
  await B.goto(`${origem}/sala/${codigo}?servidor=${servidor}`);
  await B.waitForSelector('#saguao-nome');
  await B.fill('#saguao-nome', 'Bia');
  await apertar(B, '[data-acao="entrar-na-sala"]');
  await B.waitForSelector('#saguao-link');
  await apertar(B, '[data-acao="pronto"]');
  await A.waitForFunction(() => window.document.querySelector('.saguao-vaga[data-vaga="1"]')?.getAttribute('data-pronto') === 'true');
  await apertar(A, '[data-acao="pronto"]');
  await A.waitForFunction(() => window.document.querySelector('[data-acao="comecar"]')?.getAttribute('aria-disabled') === 'false');
  await apertar(A, '[data-acao="comecar"]');
  for (const p of [A, B]) {
    await p.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__cangaco.registrarHashesPorTick), null, { timeout: ESPERA_DA_PAGINA });
  }
  return { A, B, codigo, link };
}

/** Quanto se espera a pagina ficar pronta antes de dizer que travou. Medido em 2026-12-22: depois do F5, com a outra pagina
 *  jogando ao lado (sem placa de video), a 2D leva ~28 s para montar as texturas; com 30 s o roteiro falhava com a volta certa. */
const ESPERA_DA_PAGINA = 90_000;

/**
 * Espera a pagina chegar ao passo `passo` do jogo (K-ENTREGA-ESPERA-PELO-PASSO). Sem placa de video, duas paginas andam a uns 6
 * passos por segundo, e menos com a maquina ocupada: esperar segundos fixos media a maquina, e nao o jogo. O `limite` so existe
 * para acusar pagina travada. Devolve o passo visto e quanto levou, que vao para a evidencia e nunca para uma exigencia.
 */
async function esperarPasso(page, passo, { limite = ESPERA_DA_PAGINA, intervalo = 250 } = {}) {
  const inicio = Date.now();
  for (;;) {
    const visto = await page.evaluate(() => window.__cangaco.tickEHash().tick);
    const ms = Date.now() - inicio;
    if (visto >= passo) return { passo: visto, segundos: Math.round(ms / 100) / 10 };
    if (ms >= limite) throw new Error(`a pagina parou no passo ${visto}: esperava o ${passo} em ate ${limite / 1000} s`);
    await new Promise((r) => setTimeout(r, intervalo));
  }
}

/** Os ticks que as duas paginas viram em comum e os que tem hash diferente (ponte `__cangaco.hashesPorTick()`). */
async function compararHistorias(A, B) {
  const [hA, hB] = await Promise.all([A, B].map((p) => p.evaluate(() => window.__cangaco.hashesPorTick())));
  const comuns = Object.keys(hA).filter((t) => hB[t] !== undefined);
  return { comuns, diferentes: comuns.filter((t) => hA[t] !== hB[t]), ultimoA: Math.max(0, ...Object.keys(hA).map(Number)), ultimoB: Math.max(0, ...Object.keys(hB).map(Number)) };
}

module.exports = { RAIZ, ESPERA_DA_PAGINA, subirServidorDeSalas, apertar, ambiente, salaIniciada, esperarPasso, compararHistorias };
