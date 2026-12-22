// O que os roteiros de prova do sertao dividem: a simulacao aberta no Node, a foto com o estado que o jogo mostrava e o andar passo a passo.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { RAIZ } from './navegador.mjs';

/** Os modulos da simulacao, dos testes e da tela sem navegador, lidos do fonte. */
export async function abrirSim() {
  const s = await createServer({
    root: RAIZ, configFile: false, cacheDir: path.join(tmpdir(), 'pianco-foto'), appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false }, optimizeDeps: { noDiscovery: true, include: [] },
  });
  return { carregar: (m) => s.ssrLoadModule(m), fechar: () => s.close() };
}

/** A ajuda e a dica cobririam o mundo. */
export async function sossegar(aba) {
  await aba.keyboard.press('Escape');
  await aba.evaluate(() => { for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; } });
}

export const olhar = (aba, { gx, gy, px }) => aba.evaluate(async (v) => {
  const { palco } = window.__sertao;
  palco.definirZoom(v.px); palco.centrarEm(v);
  for (let i = 0; i < 3; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
}, { gx, gy, px });

/** Anda `n` passos com um quadro por passo e o tempo de jogo de um passo: poeira, lasca e fumaca nascem como na partida. */
export const andar = (aba, n) => aba.evaluate(async (k) => {
  const { laco, palco } = window.__sertao;
  for (let i = 0; i < k; i += 1) {
    laco.avancar(1);
    palco.tempoDeFoto(100);
    await new Promise((r) => { window.requestAnimationFrame(r); });
  }
}, n);

/** A foto e, ao lado, o estado observado: nada do que se pediu entra aqui sem ser lido do jogo. */
export async function fotografar(aba, arquivo, { clip, cinza = false, ...resto } = {}) {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  await aba.evaluate(async (c) => {
    document.querySelector('#jogo canvas').style.filter = c ? 'grayscale(1)' : '';
    for (let i = 0; i < 2; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
  }, cinza);
  const visto = await aba.evaluate(() => {
    const j = window.__sertao; const { palco } = j; const s = j.estado(); const verde = palco.mundo.ambiente.uVerde.value;
    return {
      camera: { pxPorCelula: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z] }, lado: j.lado, semente: s.rng.seed, tick: s.tick, hash: j.hash(),
      clima: verde > 0.9 ? 'chuva' : verde < 0.1 ? 'seca' : 'passagem', resolucao: [window.innerWidth * window.devicePixelRatio, window.innerHeight * window.devicePixelRatio],
      perfil: palco.perfil, placa: palco.gpu, semModelo: [...palco.mundo.gente.semModelo],
    };
  });
  const foto = await aba.screenshot({ path: arquivo, ...(clip === undefined ? {} : { clip }), type: 'jpeg', quality: 88 });
  const estado = { ...visto, leitura: cinza ? 'cinza' : 'cor', ...resto, sha256: createHash('sha256').update(foto).digest('hex') };
  writeFileSync(`${arquivo}.json`, `${JSON.stringify(estado, null, 2)}\n`);
  if (cinza) await aba.evaluate(() => { document.querySelector('#jogo canvas').style.filter = ''; });
  return { arquivo: path.basename(arquivo), ...estado };
}

export const doCommit = () => ({
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim(),
  arvoreLimpa: execFileSync('git', ['status', '--short', '--', 'src', 'data', 'public'], { cwd: RAIZ, encoding: 'utf8' }).trim() === '',
});
export const opcoes = () => { const args = process.argv.slice(2); return { tem: (n) => args.includes(n), opcao: (n, padrao) => { const i = args.indexOf(n); return i < 0 ? padrao : args[i + 1]; } }; };
/** O que se afirma aparece na saida, e o que falhou derruba o codigo dela. */
export function caderno() {
  const falhas = [];
  return { falhas, afirmar(certo, texto) { if (!certo) falhas.push(texto); console.log(`${certo ? 'ok  ' : 'NAO '} ${texto}`); return certo; } };
}
