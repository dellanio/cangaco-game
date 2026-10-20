'use strict';

// J-TELA-SALA-POR-LINK (M4, aceite 4) — dois navegadores (dois contextos) numa sala de verdade, contra o servidor local
// (`server/dist/principal.js`, compilado aqui mesmo). O contexto A cria a sala e le o link do saguao; o B abre o link,
// poe o nome e fica pronto; A fica pronto e comeca (o mapa do sertao tem 2 vagas: a parte da "IA media na vaga 3" fica
// de fora, e o roteiro diz isso no relatorio); os dois canvases mostram a partida; depois de 30 s de jogo, as duas
// paginas tem o MESMO hash em todos os ticks que as duas viram (ponte `__cangaco.hashesPorTick()`); `/sala/ZZZZ` mostra
// "Esta sala nao existe mais". Os apertos usam mouse.down / 150 ms / mouse.up e o jogo roda despausado (CLAUDE.md §8).

const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');
const { retanguloDoCanvas } = require('./_canvas');
const economia = require('../../data/economy.json');
const terreno = require('../../data/terrain.json');
const { predios } = require('../../data/buildings.json');

const RAIZ = path.join(__dirname, '..', '..');
const SEGUNDOS_DE_JOGO = 30;
const defDe = (id) => predios.find((p) => p.id === id);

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
  const caixa = await page.locator(seletor).first().boundingBox();
  if (caixa === null) throw new Error(`sem caixa para ${seletor}`);
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
}

async function roteiro({ page, afirmar }) {
  const origem = new (require('node:url').URL)(page.url()).origin;
  const browser = page.context().browser();
  const { porta, filho } = await subirServidorDeSalas();
  const servidor = `127.0.0.1:${porta}`;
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
    const arquivo = `screenshots/J-TELA-SALA-POR-LINK-${nome}.png`;
    await p.screenshot({ path: arquivo });
    return arquivo;
  };

  try {
    // ---- A cria a sala pelo menu ----
    const A = await nova();
    await A.goto(`${origem}/?menu&servidor=${servidor}`);
    await A.waitForSelector('#menu-inicial [data-acao="amigos"]');
    await apertar(A, '#menu-inicial [data-acao="amigos"]');
    await A.waitForSelector('#saguao-nome');
    await A.fill('#saguao-nome', 'Ana');
    await apertar(A, '[data-acao="criar-sala"]');
    await A.waitForSelector('#saguao-link');
    const link = (await A.locator('#saguao-link').textContent()) ?? '';
    afirmar(/\/sala\/[A-HJ-NP-Z2-9]{4}$/.test(link), `o link do saguao deveria ser .../sala/<4 letras>, veio '${link}'`);
    const codigo = link.slice(-4);
    afirmar(await A.locator('[data-acao="comecar"]').getAttribute('aria-disabled') === 'true', 'sozinho, o Comecar deveria estar desabilitado');
    const motivoSozinho = (await A.locator('[data-motivo="comecar"]').textContent()) ?? '';
    afirmar(motivoSozinho.includes('falta'), `o Comecar desabilitado deveria dizer o motivo, disse '${motivoSozinho}'`);

    // ---- B abre o link, poe o nome e fica pronto ----
    const B = await nova();
    await B.goto(`${origem}/sala/${codigo}?servidor=${servidor}`);
    await B.waitForSelector('#saguao-nome');
    await B.fill('#saguao-nome', 'Bia');
    await apertar(B, '[data-acao="entrar-na-sala"]');
    await B.waitForSelector('#saguao-link');
    await apertar(B, '[data-acao="pronto"]');
    await A.waitForFunction(() => window.document.querySelectorAll('.saguao-vaga[data-tipo="humano"]').length === 2);
    await A.waitForFunction(() => window.document.querySelector('.saguao-vaga[data-vaga="1"]')?.getAttribute('data-pronto') === 'true');
    // so uma vez ao outro: A ainda nao esta pronto
    afirmar(await A.locator('[data-acao="comecar"]').getAttribute('aria-disabled') === 'true', 'com o dono nao pronto, o Comecar deveria seguir desabilitado');
    await apertar(A, '[data-acao="pronto"]');
    await A.waitForFunction(() => window.document.querySelector('[data-acao="comecar"]')?.getAttribute('aria-disabled') === 'false');
    const saguaoDoA = await captura(A, 'saguao');

    // o mapa de hoje tem 2 vagas: a "IA media na vaga 3" nao existe aqui
    const vagas = await A.locator('.saguao-vaga').count();
    const parteDaIa = vagas >= 3 ? 'feita' : 'pulada (o mapa tem 2 vagas)';

    // ---- A comeca; os dois carregam a partida ----
    await apertar(A, '[data-acao="comecar"]');
    for (const p of [A, B]) {
      await p.waitForFunction(() => Boolean(window.__cangaco && window.__cangaco.pronto && window.__cangaco.registrarHashesPorTick), null, { timeout: 30_000 });
    }
    // o historico (tick -> hash) de TODO passo de cada pagina, pela ponte
    for (const p of [A, B]) await p.evaluate(() => window.__cangaco.registrarHashesPorTick());

    // ---- um comando de verdade pela UI do A: uma rua de tres tiles abaixo da porta do armazem ----
    const canvas = await retanguloDoCanvas(A);
    const px = terreno.tile_px;
    const armazem = economia.estadoInicial.predios.find((p) => p.id === 'storehouse');
    const [larg, alt] = defDe('storehouse').tamanho;
    const camera = (await A.evaluate(() => window.__cangaco)).camera;
    const de = {
      x: canvas.left + (armazem.gx + Math.floor(larg / 2)) * px + px / 2 - camera.scrollX,
      y: canvas.top + (armazem.gy + alt + 1) * px + px / 2 - camera.scrollY,
    };
    await A.click('[data-ferramenta="estrada"]');
    await A.waitForTimeout(200);
    await A.mouse.move(de.x, de.y);
    await A.mouse.down();
    await A.mouse.move(de.x + 2 * px, de.y, { steps: 6 });
    await A.waitForTimeout(150);
    await A.mouse.up();
    await A.keyboard.press('Escape');

    // ---- 30 s de jogo ----
    await A.waitForTimeout(SEGUNDOS_DE_JOGO * 1000);
    const partidaDoA = await captura(A, 'partida-a');
    const partidaDoB = await captura(B, 'partida-b');

    const lerHistoria = async (p) => p.evaluate(() => window.__cangaco.hashesPorTick());
    const [hA, hB] = [await lerHistoria(A), await lerHistoria(B)];
    const comuns = Object.keys(hA).filter((t) => hB[t] !== undefined);
    const diferentes = comuns.filter((t) => hA[t] !== hB[t]);
    const tickFinalA = Math.max(...Object.keys(hA).map(Number));
    afirmar(tickFinalA >= SEGUNDOS_DE_JOGO * 10 * 0.8, `a partida do A deveria ter chegado perto do tick ${SEGUNDOS_DE_JOGO * 10}, parou no ${tickFinalA}`);
    afirmar(comuns.length >= 100, `as duas paginas deveriam ter visto ao menos 100 ticks em comum, viram ${comuns.length} (A viu ${Object.keys(hA).length} ticks ate o ${tickFinalA}, B viu ${Object.keys(hB).length} ate o ${Math.max(...Object.keys(hB).map(Number))})`);
    afirmar(diferentes.length === 0, `hashes diferentes no mesmo tick: ${diferentes.slice(0, 5).join(',')} (de ${comuns.length} ticks em comum)`);
    const desyncs = await Promise.all([A, B].map((p) => p.locator('#aviso-de-espera').textContent().catch(() => '')));
    afirmar(desyncs.every((t) => !String(t).includes('deixaram de bater')), 'nenhuma pagina pode ter parado por desync');

    // ---- a sala que nao existe ----
    const C = await nova();
    await C.goto(`${origem}/sala/ZZZZ?servidor=${servidor}`);
    await C.waitForSelector('#saguao-nome');
    await C.fill('#saguao-nome', 'Cris');
    await apertar(C, '[data-acao="entrar-na-sala"]');
    await C.waitForSelector('[data-tela="sem-sala"]:not([hidden])');
    const textoSemSala = (await C.locator('[data-tela="sem-sala"] h2').textContent()) ?? '';
    afirmar(textoSemSala.includes('Esta sala não existe mais'), `deveria dizer que a sala nao existe, disse '${textoSemSala}'`);
    afirmar((await C.locator('[data-acao="criar-outra"]').count()) === 1, 'deveria oferecer "Criar outra sala"');
    const semSala = await captura(C, 'sem-sala');

    afirmar(erros.length === 0, `erros de console nas paginas das salas: ${erros.join(' | ')}`);
    fs.mkdirSync('test-output', { recursive: true });
    fs.writeFileSync('test-output/J-TELA-SALA-POR-LINK.json', JSON.stringify({
      codigo, tickFinalA, ticksEmComum: comuns.length, ticksDiferentes: diferentes.length, parteDaIa, vagasNoSaguao: vagas,
      capturas: [saguaoDoA, partidaDoA, partidaDoB, semSala],
    }, null, 2));
  } finally {
    for (const ctx of contextos) await ctx.close().catch(() => undefined);
    filho.kill();
  }
}

module.exports = { roteiro };
