// Abre uma pagina do jogo, servida do build, num navegador com placa de verdade. Comum as medidas de tela e as pranchas.
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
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

/** `raiz` e a arvore cujo build se quer servir (outra copia do projeto, para medir o antes). `pontos`: quantos pontos o jogo desenha por ponto da
 *  pagina. Menos de 1 so serve a robo em maquina sem placa: a janela, a moldura e os cliques sao os mesmos, e a foto sai inteira (`fotoInteira`). */
export async function abrirJogo({ pagina = 'sertao.html', placa = 'rtx', largura = 1920, altura = 1080, raiz = RAIZ, semLimite = false, pontos = 1 } = {}) {
  const p = PAGINAS[pagina];
  if (!existsSync(path.join(raiz, p.saida, pagina))) throw new Error(`navegador: falta ${p.saida}/${pagina}; rode o build antes`);
  const servidor = await preview({ root: raiz, configFile: path.join(raiz, p.config), logLevel: 'error', preview: { port: p.porta, strictPort: true, open: false } });
  const navegador = await chromium.launch(NUVEM ?? { ...PROGRAMA[placa], args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', ...PLACA[placa], ...(semLimite ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] });
  const erros = [];
  return {
    navegador, erros, versao: navegador.version(),
    /** `filme`: pasta onde o navegador grava a tela enquanto a aba vive. `ate`: o seletor que diz que a pagina abriu, quando nao e a
     *  partida. `contexto`: outra aba do mesmo perfil, com os mesmos saves. `relogio`: o instante (ms) em que o relogio da pagina
     *  para depois de abrir; dai em diante so `aba.clock.runFor` anda, e duas abas desenham o mesmo quadro. */
    async abrir(busca, { filme, ate, contexto, relogio } = {}) {
      const aba = await (contexto ?? navegador).newPage(contexto !== undefined ? {} : { viewport: { width: largura, height: altura }, deviceScaleFactor: pontos, ...(filme === undefined ? {} : { recordVideo: { dir: filme, size: { width: largura, height: altura } } }) });
      aba.on('pageerror', (e) => erros.push(String(e)));
      aba.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
      if (relogio !== undefined) await aba.clock.install({ time: 0 });
      await aba.goto(`http://localhost:${p.porta}/${pagina}${busca}`, { timeout: 60_000 });
      if (ate === undefined) await aba.waitForFunction(() => window.__cangaco?.pronto === true, null, { timeout: 90_000 });
      else await aba.waitForSelector(ate, { timeout: 90_000 });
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

/** Uma sessao por aba, aberta ate o fim: fechada, o navegador esquece a densidade pedida, e o robo passaria a jogar com o desenho inteiro. */
const sessoes = new WeakMap();

/** A foto com um ponto por ponto da pagina, mesmo quando o robo joga com menos: sobe a densidade, espera o quadro, fotografa e devolve. */
export async function fotoInteira(aba, opcoesDaFoto) {
  const pontos = await aba.evaluate(() => window.devicePixelRatio);
  if (pontos >= 1) return aba.screenshot(opcoesDaFoto);
  const { width, height } = aba.viewportSize();
  if (!sessoes.has(aba)) sessoes.set(aba, await aba.context().newCDPSession(aba));
  const cdp = sessoes.get(aba);
  const usar = async (deviceScaleFactor) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
    // a densidade do desenho se le de novo junto com o perfil; so enfeite, nada da partida
    await aba.evaluate(async () => {
      window.__sertao?.palco.usarPerfil('automatico');
      for (let i = 0; i < 2; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
    });
  };
  try {
    await usar(1);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: opcoesDaFoto.quality ?? 84 });
    const foto = Buffer.from(data, 'base64');
    if (opcoesDaFoto.path !== undefined) writeFileSync(opcoesDaFoto.path, foto);
    // largura e altura do JPEG (marca SOF): miniatura nao passa por foto
    const sof = foto.findIndex((b, i) => b === 0xff && [0xc0, 0xc2].includes(foto[i + 1]));
    if (foto.readUInt16BE(sof + 5) !== height || foto.readUInt16BE(sof + 7) !== width) throw new Error(`foto: saiu ${foto.readUInt16BE(sof + 7)} x ${foto.readUInt16BE(sof + 5)}, e a pagina tem ${width} x ${height}`);
    return foto;
  } finally { await usar(pontos); }
}
