// K-ENTREGA-PAGINAS-ANTIGAS — os tres builds na mesma origem, e neles o mesmo roteiro que compara as tres paginas no servidor de desenvolvimento
// (`tools/shots/K-TELA-SERTAO-PAGINA.js`): o mesmo mouse, os mesmos comandos, o mesmo hash a cada passo. E a pagina nova com todos os paineis
// abertos, sem pedir nada da arte antiga; e com uma peca que nao chega, dizendo qual.
//   node tools/sertao/paginas.mjs [--saida docs/propostas/evidencias/paginas] [--placa rtx] [--so hud]
// Precisa dos tres builds, npm run build, build:three e build:sertao.
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium } from 'playwright';
import { argumentosDaConexao } from '../_conexao-local.js';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { violacoesDasRequisicoes } from './isolamento.mjs';
import { lerPlaca, NUVEM, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/paginas'));
/** `hud`: so a pagina nova, que nao depende das texturas da pagina antiga. */
const so = opcao('--so', null);
const PORTA = 5446;
const BUILDS = ['dist', 'dist-three', 'dist-sertao'];
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const { falhas, afirmar } = caderno();
const { roteiro } = createRequire(import.meta.url)('../shots/K-TELA-SERTAO-PAGINA.js');
for (const [b, pagina] of [['dist', 'index.html'], ['dist-three', 'three.html'], ['dist-sertao', 'sertao.html']]) if (!existsSync(path.join(RAIZ, b, pagina))) throw new Error(`paginas: falta ${b}/${pagina}; rode o build antes`);

/** Cada pagina do build dela; o arquivo com hash no nome so existe em um. */
const servidor = createServer((pedido, resposta) => {
  const caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
  const nome = caminho === '/' ? 'index.html' : caminho.slice(1);
  const arquivo = BUILDS.map((b) => path.resolve(RAIZ, b, nome)).find((f, i) => f.startsWith(path.join(RAIZ, BUILDS[i]) + path.sep) && existsSync(f) && statSync(f).isFile());
  if (arquivo === undefined) { resposta.writeHead(404).end(); return; }
  resposta.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' }); createReadStream(arquivo).pipe(resposta);
});
await new Promise((r) => { servidor.listen(PORTA, '127.0.0.1', r); });
const navegador = await chromium.launch(NUVEM ?? { args: [...argumentosDaConexao(), '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', ...(opcao('--placa', 'rtx') === 'rtx' ? ['--force_high_performance_gpu'] : [])] });
let placa; const erros = []; const base = `http://127.0.0.1:${PORTA}`; let comparadas; let recusa; let pedidas = [];
const abrirAba = async () => {
  const aba = await navegador.newPage({ viewport: { width: 1280, height: 720 } });
  // na nuvem, a fonte de fora e o favicon viram erro alheio ao jogo: o mesmo trato de `tools/shot.js` (CLAUDE.md §13)
  if (NUVEM !== null) await aba.route((alvo) => alvo.hostname !== '127.0.0.1' || alvo.pathname === '/favicon.ico', (rota) => rota.fulfill({ status: 204, body: '' }));
  aba.on('response', (r) => { if (r.status() === 404) erros.push(`404 em ${new URL(r.url()).pathname}`); });
  aba.on('pageerror', (e) => erros.push(String(e))); aba.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  return aba;
};
try {
  mkdirSync(pasta, { recursive: true });
  if (so !== 'hud') {
    const aba = await abrirAba();
    await aba.goto(`${base}/`);
    afirmar(await aba.evaluate(() => document.querySelector('script[src*="sertao"]') === null), 'a pagina padrao nao e a nova');
    await roteiro({ page: aba, capturar: (nome) => aba.screenshot({ path: path.join(pasta, `sertao-${nome}.jpg`), type: 'jpeg', quality: 84 }), afirmar });
    placa = await lerPlaca(aba);
    comparadas = JSON.parse(readFileSync(path.join(RAIZ, 'test-output/K-TELA-SERTAO-PAGINA.json'), 'utf8'));
    await aba.close();
  }

  // todos os paineis da pagina nova, e nenhum pedido ao que e antigo
  const hud = await abrirAba();
  hud.on('request', (r) => { pedidas.push(r.url()); });
  await hud.goto(`${base}/sertao.html?menu`); await hud.waitForSelector('#menu-inicial button[data-acao]');
  for (const a of ['opcoes', 'ajuda']) { await hud.click(`#menu-inicial button[data-acao="${a}"]`); await hud.keyboard.press('Escape'); }
  await hud.goto(`${base}/sertao.html?recorte&pausado`); await hud.waitForFunction(() => window.__cangaco?.pronto === true, null, { timeout: 90_000 });
  await hud.keyboard.press('Escape');
  for (const a of ['construir', 'distribuicao', 'estatisticas', 'opcoes']) { await hud.click(`#abas [data-aba="${a}"]`); await hud.waitForTimeout(200); }
  for (const a of ['salvar', 'carregar']) { await hud.click(`#opcoes [data-acao="abrir-${a}"]`); await hud.waitForTimeout(200); await hud.keyboard.press('Escape'); }
  await hud.click('#abas [data-aba="construir"]');
  for (const id of await hud.evaluate(() => { const s = window.__sertao.estado(); return s.predios.ordem.filter((p) => s.predios.porId[p].lado === 0); })) {
    const p = await hud.evaluate((qual) => { const { palco, estado } = window.__sertao; const c = estado().predios.porId[qual]; palco.centrarEm({ gx: c.gx + 1, gy: c.gy + 1 }); return new Promise((r) => { window.requestAnimationFrame(() => { const t = palco.telaDaCelula({ gx: c.gx + 1, gy: c.gy }); const q = document.querySelector('#jogo canvas').getBoundingClientRect(); r({ x: q.left + t.x, y: q.top + t.y }); }); }); }, id);
    await hud.mouse.click(p.x, p.y); await hud.waitForTimeout(120); await hud.keyboard.press('Escape');
  }
  await hud.evaluate(() => { const j = window.__sertao; const s = j.estado(); j.substituir({ ...s, partida: { fim: 'vitoria', tick: s.tick } }); });
  await hud.waitForSelector('#fim-de-partida:visible');
  const antigas = violacoesDasRequisicoes(pedidas);
  // e o que o CSS manda desenhar, ainda que o navegador nao tenha pedido: a pele inteira
  const imagens = await hud.evaluate(() => [...document.querySelectorAll('*')].flatMap((e) => ['', '::before', '::after'].map((q) => window.getComputedStyle(e, q === '' ? undefined : q).backgroundImage)).filter((b) => b.includes('url(')).map((b) => b.slice(0, 200)));
  const naPele = violacoesDasRequisicoes(imagens.flatMap((b) => [...b.matchAll(/url\("?([^")]+)/g)].map((m) => m[1])).filter((u) => !u.startsWith('data:')));
  afirmar(antigas.length === 0 && naPele.length === 0, `pagina nova: ${pedidas.length} pedidos, ${antigas.length} da arte antiga, ${naPele.length} na pele ${JSON.stringify([...antigas, ...naPele].slice(0, 3))}`);
  await hud.close();
  const semErro = erros.length;
  afirmar(semErro === 0, `${semErro} erros no console ${[...new Set(erros)].slice(0, 6).join(' | ')}`);

  // a peca que nao chega: a pagina para e diz o nome dela
  const quebrada = await navegador.newPage({ viewport: { width: 1280, height: 720 } });
  await quebrada.route('**/predios/mill.glb', (r) => r.abort());
  await quebrada.goto(`${base}/sertao.html?pausado`);
  recusa = await quebrada.waitForFunction(() => { const t = document.querySelector('#carregamento .texto')?.textContent ?? ''; return t.startsWith('Não foi possível') ? t : null; }, null, { timeout: 60_000 }).then((h) => h.jsonValue(), () => null);
  afirmar(recusa !== null && recusa.includes('mill') && await quebrada.evaluate(() => window.__cangaco?.pronto !== true), `sem o moinho a partida nao abre: ${recusa}`);
  await quebrada.screenshot({ path: path.join(pasta, 'peca-que-faltou.jpg'), type: 'jpeg', quality: 84 });
  await quebrada.close();
} finally { await navegador.close(); await new Promise((r) => { servidor.close(r); }); }
writeFileSync(path.join(pasta, so === 'hud' ? 'hud.json' : 'paginas.json'), `${JSON.stringify({ ...doCommit(), so, placa, comparadas, pedidos: pedidas.length, recusa, falhas, erros }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
