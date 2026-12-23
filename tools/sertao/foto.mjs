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

/** O que o jogo diz de si neste quadro. */
export const observar = (aba) => aba.evaluate(() => {
  const j = window.__sertao; const { palco } = j; const s = j.estado(); const verde = palco.mundo.ambiente.uVerde.value;
  return {
    camera: { pxPorCelula: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z] }, lado: j.lado, semente: s.rng.seed, tick: s.tick, hash: j.hash(),
    clima: verde > 0.9 ? 'chuva' : verde < 0.2 ? 'seca' : 'passagem', resolucao: [window.innerWidth * window.devicePixelRatio, window.innerHeight * window.devicePixelRatio],
    perfil: palco.perfil, placa: palco.gpu, semModelo: [...palco.mundo.gente.semModelo, ...palco.mundo.predios.semModelo],
  };
});

/** A foto e, ao lado, o estado observado: nada do que se pediu entra aqui sem ser lido do jogo. */
export async function fotografar(aba, arquivo, { clip, cinza = false, ...resto } = {}) {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  await aba.evaluate(async (c) => {
    document.querySelector('#jogo canvas').style.filter = c ? 'grayscale(1)' : '';
    for (let i = 0; i < 2; i += 1) await new Promise((r) => { window.requestAnimationFrame(r); });
  }, cinza);
  const visto = await observar(aba);
  const foto = await aba.screenshot({ path: arquivo, ...(clip === undefined ? {} : { clip }), type: 'jpeg', quality: 88 });
  const estado = { ...visto, leitura: cinza ? 'cinza' : 'cor', ...resto, sha256: createHash('sha256').update(foto).digest('hex') };
  writeFileSync(`${arquivo}.json`, `${JSON.stringify(estado, null, 2)}\n`);
  if (cinza) await aba.evaluate(() => { document.querySelector('#jogo canvas').style.filter = ''; });
  return { arquivo: path.basename(arquivo), ...estado };
}

/** Os nomes, numa folha por cima da pagina: `rotulos` em pontos da tela, `lado` numa coluna. Sem argumento, a folha sai. */
export const nomear = (aba, rotulos = [], lado = null) => aba.evaluate(({ lista, coluna }) => {
  document.querySelector('#folha-de-nomes')?.remove();
  if (lista.length === 0 && coluna === null) return;
  const folha = document.createElement('div');
  folha.id = 'folha-de-nomes';
  folha.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;font:600 12px/1.1 system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000';
  for (const r of lista) {
    const e = document.createElement('span');
    if (r.imagem !== undefined) { const i = document.createElement('img'); i.src = r.imagem; i.style.cssText = 'height:34px;display:block;margin:0 auto 2px'; e.append(i); }
    e.append(r.texto);
    e.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;translate:-50% 0;white-space:${r.largo === undefined ? 'nowrap' : `normal;width:${r.largo}px`};text-align:center`;
    folha.append(e);
  }
  if (coluna !== null) {
    const e = document.createElement('div');
    e.style.cssText = `position:absolute;left:${coluna.x}px;top:${coluna.y}px;width:${coluna.w}px;columns:2;background:#2a221be6;padding:8px;font-size:11px;line-height:1.35;box-sizing:border-box`;
    e.innerText = coluna.linhas.join('\n');
    folha.append(e);
  }
  document.body.append(folha);
}, { lista: rotulos, coluna: lado });

/** So as casas, em preto sobre branco: sem luz, sem ceu e sem as outras malhas. `false` devolve tudo. */
export const contorno = (aba, ligado) => aba.evaluate(async (sim) => {
  const { desenhista } = window.__sertao.palco;
  const quadro = () => new Promise((r) => { window.requestAnimationFrame(r); });
  if (window.__cena === undefined) {
    const { render } = desenhista;
    desenhista.render = function guardar(cena, camera) { window.__cena = cena; desenhista.render = render; return render.call(desenhista, cena, camera); };
    for (let i = 0; i < 4 && window.__cena === undefined; i += 1) await quadro();
  }
  const cena = window.__cena;
  if (sim) {
    window.__antes = { fundo: cena.background, ceu: cena.environment, camadas: [] };
    cena.traverse((o) => { if (o !== cena && o.name !== 'casas') { window.__antes.camadas.push([o, o.layers.mask]); o.layers.disableAll(); } });
    cena.background = cena.background.clone().set('#ffffff'); cena.environment = null;
  } else {
    cena.background = window.__antes.fundo; cena.environment = window.__antes.ceu;
    for (const [o, mascara] of window.__antes.camadas) o.layers.mask = mascara;
  }
  for (let i = 0; i < 2; i += 1) await quadro();
}, ligado);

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
