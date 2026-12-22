// K-ARTE-PILOTO-RECORTE — as 12 vistas da rodada: 3 zooms x 2 climas x cor e cinza, a mesma cena e a mesma camera.
//   node tools/sertao/vistas.mjs --rodada 1 [--ate <tick>] [--pasta docs/propostas/evidencias/piloto]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pasta = path.join(RAIZ, opcao('--pasta', 'docs/propostas/evidencias/piloto'), `rodada-${opcao('--rodada', '1')}`);
const ate = Number(opcao('--ate', '120'));
/** O enquadramento de cada zoom: de perto a oficina e a tropa, de longe a vila inteira. */
const VISTAS = [{ px: 80, gx: 36, gy: 34 }, { px: 44, gx: 38, gy: 35 }, { px: 22, gx: 40, gy: 36 }];

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado');
  await aba.keyboard.press('Escape');
  await aba.evaluate((n) => {
    window.__sertao.laco.avancar(n);
    // so o mundo: a moldura da interface e julgada nos percursos
    for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; }
  }, ate);
  const lista = [];
  for (const [clima, peso] of [['seca', 0], ['chuva', 1]]) {
    for (const v of VISTAS) {
      await aba.evaluate(({ peso: p, vista }) => {
        const { palco } = window.__sertao;
        palco.mundo.fixarClima(p); palco.definirZoom(vista.px); palco.centrarEm(vista);
      }, { peso, vista: v });
      await aba.waitForTimeout(700);
      const real = await aba.evaluate(() => ({ px: window.__sertao.palco.vista.pxPorCelula, chamadas: window.__sertao.palco.medidas.chamadas, triangulos: window.__sertao.palco.medidas.triangulos }));
      const area = await aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      for (const leitura of ['cor', 'cinza']) {
        await aba.evaluate((l) => { document.querySelector('#jogo canvas').style.filter = l === 'cinza' ? 'grayscale(1)' : ''; }, leitura);
        const nome = `${clima}-${v.px}px-${leitura}.jpg`;
        const foto = await aba.screenshot({ path: path.join(pasta, nome), clip: area, type: 'jpeg', quality: 88 });
        lista.push({ arquivo: nome, clima, leitura, pxPorCelula: real.px, centro: [v.gx, v.gy], chamadas: real.chamadas, triangulos: real.triangulos, sha256: createHash('sha256').update(foto).digest('hex') });
      }
    }
  }
  const cena = await aba.evaluate(() => ({ tick: window.__sertao.estado().tick, hash: window.__sertao.hash(), lado: window.__sertao.lado, mapa: window.__sertao.mapa() }));
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim();
  const limpa = execFileSync('git', ['status', '--short', '--', 'src', 'data', 'public'], { cwd: RAIZ, encoding: 'utf8' }).trim() === '';
  writeFileSync(path.join(pasta, 'vistas.json'), `${JSON.stringify({ commit, arvoreLimpa: limpa, navegador: jogo.versao, placa: await lerPlaca(aba), janela: [1920, 1080], cena, vistas: lista, erros: jogo.erros }, null, 2)}\n`);
  console.log(`vistas: ${lista.length} em ${path.relative(RAIZ, pasta)}; erros ${jogo.erros.length}`);
  if (jogo.erros.length > 0) { console.log(jogo.erros.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally {
  await jogo.fechar();
}
