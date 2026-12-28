// Abre uma pagina do jogo, servida do build, num navegador com placa de verdade. Comum as medidas de tela e as pranchas.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { exigirBuildAtual } from './build-atual.mjs';
import { preview } from 'vite';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** Cada pagina com o build e a configuracao dela. */
const PAGINAS = {
  'sertao.html': { config: 'vite.sertao.config.mts', saida: 'dist-sertao', porta: 5443 },
  'three.html': { config: 'vite.three.config.mts', saida: 'dist-three', porta: 5444 },
};
/** `--force_high_performance_gpu` so expressa preferencia: quem diz a placa usada e o contexto WebGL, lido depois. */
const PLACA = { rtx: ['--force_high_performance_gpu'], radeon: [] };
/** O Windows desta maquina guarda uma preferencia por programa que manda o `chrome-headless-shell` sempre para a RTX. O Chromium completo do
 *  Playwright, da mesma versao, nao esta nela e fica com a placa do sistema: a Radeon. Nada do sistema e mudado. */
const PROGRAMA = { rtx: {}, radeon: { channel: 'chromium' } };
const NOME_DA_PLACA = { rtx: /NVIDIA.*RTX/i, radeon: /AMD.*Radeon/i };
/** Medida so vale na placa pedida: preferencia ignorada, placa desconhecida ou desenho por programa reprovam. */
export const placaCerta = (pedida, lida) => NOME_DA_PLACA[pedida]?.test(lida) === true;

/** Na nuvem (`CLAUDE.md` §13) nao ha Direct3D nem placa: o Chromium que ja esta la desenha por programa, e a placa lida diz isso. Prova de
 *  comportamento e foto valem; medida de placa nao, porque `placaCerta` recusa. */
export const NUVEM = process.env.CANGACO_CHROMIUM === undefined ? null : { executablePath: process.env.CANGACO_CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };

/** So o desenho do mundo le a densidade da janela: a moldura e o texto continuam com a da pagina, sem borda engrossada. */
export const comMenosPontos = (onde, pontos) => onde.addInitScript((n) => {
  window.__pontosDoRobo = n;
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => window.__pontosDoRobo });
}, pontos);

/** `raiz` e a arvore cujo build se quer servir (outra copia do projeto, para medir o antes). `pontos`: quantos pontos o MUNDO tem por ponto da
 *  pagina. Menos de 1 so serve a robo em maquina sem placa: a janela, a moldura e os cliques sao os mesmos, e a foto sai inteira (`fotoInteira`). */
export async function abrirJogo({ pagina = 'sertao.html', placa = 'rtx', largura = 1920, altura = 1080, raiz = RAIZ, semLimite = false, pontos = 1 } = {}) {
  const p = PAGINAS[pagina];
  if (!existsSync(path.join(raiz, p.saida, pagina))) throw new Error(`navegador: falta ${p.saida}/${pagina}; rode o build antes`);
  if (path.resolve(raiz) === RAIZ) exigirBuildAtual(p.saida);
  const servidor = await preview({ root: raiz, configFile: path.join(raiz, p.config), logLevel: 'error', preview: { port: p.porta, strictPort: true, open: false } });
  const navegador = await chromium.launch(NUVEM ?? { ...PROGRAMA[placa], args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', ...PLACA[placa], ...(semLimite ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] });
  const erros = [];
  return {
    navegador, erros, versao: navegador.version(),
    /** `filme`: pasta onde o navegador grava a tela enquanto a aba vive. `ate`: o seletor que diz que a pagina abriu, quando nao e a
     *  partida. `contexto`: outra aba do mesmo perfil, com os mesmos saves. `relogio`: o instante (ms) em que o relogio da pagina
     *  para depois de abrir; dai em diante so `aba.clock.runFor` anda, e duas abas desenham o mesmo quadro. */
    async abrir(busca, { filme, ate, contexto, relogio } = {}) {
      const aba = await (contexto ?? navegador).newPage(contexto !== undefined ? {} : { viewport: { width: largura, height: altura }, deviceScaleFactor: 1, ...(filme === undefined ? {} : { recordVideo: { dir: filme, size: { width: largura, height: altura } } }) });
      aba.on('pageerror', (e) => erros.push(String(e)));
      // o navegador diz "Failed to load resource" sem o endereco: sem ele nao se sabe se faltou arquivo do jogo ou coisa de fora
      aba.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().startsWith('Failed to load resource') ? `${m.text()} (${m.location().url})` : m.text()); });
      if (pontos < 1) await comMenosPontos(aba, pontos);
      if (relogio !== undefined) await aba.clock.install({ time: 0 });
      await aba.goto(`http://localhost:${p.porta}/${pagina}${busca}`, { timeout: 60_000 });
      const antes = erros.length;
      try {
        if (ate === undefined) await aba.waitForFunction(() => window.__cangaco?.pronto === true, null, { timeout: 90_000 });
        else await aba.waitForSelector(ate, { timeout: 90_000 });
      } catch (e) {
        // a pagina que nao abre continua reprovando; o erro so passa a contar em que ponto ela parou
        const estado = await Promise.race([
          aba.evaluate(() => ({ leitura: document.readyState, vista: document.visibilityState, pronto: window.__cangaco?.pronto ?? null, sertao: Object.keys(window.__sertao ?? {}), texto: document.body?.innerText.slice(0, 200), pedidos: performance.getEntriesByType('resource').slice(-4).map((r) => [r.name.slice(-70), Math.round(r.responseEnd)]) })).catch(String),
          new Promise((r) => { setTimeout(r, 10_000, 'a pagina nao respondeu em 10 s'); }),
        ]);
        throw new Error(`navegador: ${pagina}${busca} nao abriu. Estado: ${JSON.stringify(estado)}. Erros: ${JSON.stringify(erros.slice(antes))}`, { cause: e });
      }
      // a fonte do titulo chega depois da pagina (src/ui/fonte-do-titulo.ts): a foto espera um pouco por ela, e segue sem ela se nao vier
      await aba.waitForFunction(() => [...document.fonts].some((f) => /Alfa Slab One/.test(f.family) && f.status === 'loaded'), null, { timeout: 5_000 }).catch(() => undefined);
      if (relogio !== undefined) await aba.clock.pauseAt(relogio);
      return aba;
    },
    async fechar() { await navegador.close(); await servidor.close(); },
  };
}

export const lerPlaca = (aba) => aba.evaluate(() => {
  const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
  const e = g?.getExtension('WEBGL_debug_renderer_info');
  return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : 'desconhecida';
});

/** A foto com um ponto por ponto da pagina, mesmo quando o robo joga com menos: sobe a densidade do mundo, espera o quadro, fotografa e devolve. */
export async function fotoInteira(aba, opcoesDaFoto) {
  const usar = (quantos) => aba.evaluate(async (n) => {
    if (window.__pontosDoRobo === undefined || window.__sertao === undefined) return null;
    const antes = window.__pontosDoRobo;
    window.__pontosDoRobo = n;
    // a densidade se le de novo junto com o perfil; so enfeite, nada da partida
    window.__sertao.palco.usarPerfil('automatico');
    // o quadro so acabou quando um ponto dele se deixa ler: sem isso, o desenho inteiro ficava na fila e o proximo clique esperava por ele
    const g = window.__sertao.palco.desenhista.getContext();
    for (let i = 0; i < 2; i += 1) { await new Promise((r) => { window.requestAnimationFrame(r); }); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }
    return antes;
  }, quantos);
  const antes = await usar(1);
  try { return await aba.screenshot(opcoesDaFoto); } finally { if (antes !== null) await usar(antes); }
}
