// K-TELA-LOTE-UNICO (aceite 2) — a mesma cena no lote antigo e no lote unico, pixel a pixel: nas duas placas, com sombra, e no lote
// unico tambem sem a extensao de desenho multiplo. O relogio da pagina e de mentira e anda igual nas duas: vento, agua, fumaca e
// passada caem no mesmo instante, e o que sobrar de diferenca e do desenho.
//   node tools/sertao/lote.mjs --antes <arvore com o dist-sertao da versao antiga> [--saida docs/propostas/evidencias/mundo/lote] [--placas rtx,radeon]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const antiga = path.resolve(opcao('--antes', ''));
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mundo/lote'));
const placas = opcao('--placas', 'rtx,radeon').split(',');
const PASSOS = 250;
const VISTAS = [{ px: 80, gx: 36, gy: 34 }, { px: 44, gx: 38, gy: 35 }, { px: 22, gx: 40, gy: 36 }, { px: 80, gx: 37, gy: 39 }];
/** Um pixel conta como diferente acima disto, em niveis de 0 a 255. */
const NIVEIS = 8;

/** Antes de a pagina comecar: quadro so anda quando o roteiro manda, 1/60 de segundo por vez. */
const relogio = ({ semVarias }) => {
  let agora = 1000; let fila = new Map(); let id = 0;
  window.performance.now = () => agora;
  window.requestAnimationFrame = (f) => { id += 1; fila.set(id, f); return id; };
  window.cancelAnimationFrame = (n) => { fila.delete(n); };
  const virar = () => { const deAgora = fila; fila = new Map(); for (const f of deAgora.values()) f(agora); };
  // durante a abertura o quadro roda sem o tempo andar, para o carregamento nao esperar por ele
  const abertura = window.setInterval(virar, 16);
  window.__andar = (quadros) => { window.clearInterval(abertura); for (let i = 0; i < quadros; i += 1) { agora += 1000 / 60; virar(); } };
  if (semVarias) {
    const pedir = window.WebGL2RenderingContext.prototype.getExtension;
    window.WebGL2RenderingContext.prototype.getExtension = function getExtension(nome) { return nome === 'WEBGL_multi_draw' ? null : pedir.call(this, nome); };
    const listar = window.WebGL2RenderingContext.prototype.getSupportedExtensions;
    window.WebGL2RenderingContext.prototype.getSupportedExtensions = function getSupportedExtensions() { return listar.call(this).filter((e) => e !== 'WEBGL_multi_draw'); };
  }
};

async function fotografar(raiz, placa, semVarias) {
  const jogo = await abrirJogo({ raiz, placa });
  try {
    const perfil = await jogo.navegador.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await perfil.addInitScript(relogio, { semVarias });
    const aba = await jogo.abrir('?recorte&pausado&semente=1', { contexto: perfil });
    await aba.keyboard.press('Escape');
    const fotos = [];
    const hash = await aba.evaluate((ate) => {
      const j = window.__sertao;
      while (j.estado().tick < ate) { j.laco.avancar(1); window.__andar(6); }
      return j.hash();
    }, PASSOS);
    for (const v of VISTAS) for (const clima of [0, 1]) {
      const f = await aba.evaluate(({ vista, peso }) => {
        const { palco } = window.__sertao;
        palco.mundo.fixarClima(peso); palco.definirZoom(vista.px); palco.centrarEm(vista);
        window.__andar(4);
        // a leitura e no mesmo turno do desenho: depois dele o navegador limpa a imagem
        const tela = palco.desenhista.domElement; const gl = palco.desenhista.getContext();
        const crus = new Uint8Array(tela.width * tela.height * 4);
        gl.readPixels(0, 0, tela.width, tela.height, gl.RGBA, gl.UNSIGNED_BYTE, crus);
        const jpg = tela.toDataURL('image/jpeg', 0.86);
        let texto = ''; for (let i = 0; i < crus.length; i += 32768) texto += String.fromCharCode(...crus.subarray(i, i + 32768));
        return { largura: tela.width, altura: tela.height, crus: window.btoa(texto), jpg, chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos, varias: palco.desenhista.extensions.has('WEBGL_multi_draw') };
      }, { vista: v, peso: clima });
      fotos.push({ ...f, crus: Buffer.from(f.crus, 'base64'), jpg: Buffer.from(f.jpg.slice(f.jpg.indexOf(',') + 1), 'base64'), nome: `${clima === 1 ? 'chuva' : 'seca'}-${v.px}px-${v.gx}-${v.gy}` });
    }
    return { fotos, hash, gpu: await lerPlaca(aba), erros: [...jogo.erros] };
  } finally { await jogo.fechar(); }
}

function comparar(a, b) {
  let diferentes = 0; let maior = 0; let soma = 0; let claros = 0;
  for (let i = 0; i < a.crus.length; i += 4) {
    const d = Math.max(Math.abs(a.crus[i] - b.crus[i]), Math.abs(a.crus[i + 1] - b.crus[i + 1]), Math.abs(a.crus[i + 2] - b.crus[i + 2]));
    if (d > NIVEIS) diferentes += 1;
    if (d > maior) maior = d;
    soma += d; if (a.crus[i] + a.crus[i + 1] + a.crus[i + 2] > 60) claros += 1;
  }
  const pixels = a.crus.length / 4;
  return { pixels, diferentes, fracao: Number((diferentes / pixels).toFixed(7)), maior, media: Number((soma / pixels).toFixed(5)), desenhados: Number((claros / pixels).toFixed(3)) };
}

mkdirSync(pasta, { recursive: true });
const git = (raiz, ...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8' }).trim();
const linhas = []; const falhas = [];
for (const placa of placas) {
  const antes = await fotografar(antiga, placa, false);
  // a mesma arvore duas vezes: o que ja muda sozinho de uma corrida para outra e o piso da comparacao
  const antesDeNovo = await fotografar(antiga, placa, false);
  const agora = await fotografar(RAIZ, placa, false);
  const semVarias = await fotografar(RAIZ, placa, true);
  for (const s of [antes, antesDeNovo, agora, semVarias]) for (const e of s.erros) falhas.push(`${placa}: erro no console ${e}`);
  if (new Set([antes, antesDeNovo, agora, semVarias].map((s) => s.hash)).size !== 1) falhas.push(`${placa}: as partidas nao estao no mesmo estado`);
  if (!agora.fotos[0].varias || semVarias.fotos[0].varias) falhas.push(`${placa}: a extensao devia estar numa corrida e faltar na outra`);
  antes.fotos.forEach((f, i) => {
    const linha = { placa, gpu: agora.gpu, vista: f.nome, piso: comparar(f, antesDeNovo.fotos[i]), unico: comparar(f, agora.fotos[i]), semExtensao: comparar(f, semVarias.fotos[i]), chamadas: { antes: f.chamadas, unico: agora.fotos[i].chamadas, semExtensao: semVarias.fotos[i].chamadas }, triangulos: { antes: f.triangulos, unico: agora.fotos[i].triangulos } };
    linhas.push(linha);
    if (!(linha.unico.desenhados > 0.5)) falhas.push(`${placa} ${f.nome}: a imagem lida veio vazia`);
    for (const qual of ['unico', 'semExtensao']) if (linha[qual].diferentes > linha.piso.diferentes) falhas.push(`${placa} ${f.nome}: ${qual} difere em ${linha[qual].diferentes} pixels (piso ${linha.piso.diferentes})`);
    if (placa === placas[0]) { writeFileSync(path.join(pasta, `${f.nome}-antes.jpg`), f.jpg); writeFileSync(path.join(pasta, `${f.nome}-unico.jpg`), agora.fotos[i].jpg); }
    console.log(`${placa} ${f.nome}: piso ${linha.piso.diferentes}, unico ${linha.unico.diferentes} (maior ${linha.unico.maior}), sem a extensao ${linha.semExtensao.diferentes}; chamadas ${f.chamadas} -> ${agora.fotos[i].chamadas}`);
  });
}
writeFileSync(path.join(pasta, 'lote.json'), `${JSON.stringify({ antes: git(antiga, 'rev-parse', 'HEAD'), commit: git(RAIZ, 'rev-parse', 'HEAD'), arvoreLimpa: git(RAIZ, 'status', '--short', '--', 'src', 'data', 'public') === '', passos: PASSOS, niveis: NIVEIS, passou: falhas.length === 0, falhas, linhas }, null, 2)}\n`);
if (falhas.length > 0) { console.log(falhas.join('\n')); process.exitCode = 1; }
