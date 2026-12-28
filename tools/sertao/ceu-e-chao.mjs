// K-ARTE-CEU-E-CHAO — mede no build o que a chuva faz com a luz e se o chao de longe repete no tamanho da celula.
//   node tools/trava-de-testes.js node tools/sertao/ceu-e-chao.mjs [--rotulo antes|depois] [--saida <pasta>]
// `antes.json` foi medido com o codigo de e514730d e fica versionado: `depois` se compara com ele e reprova se o aceite nao fecha.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { doCommit, fotografar, olhar, sossegar } from './foto.mjs';
import { abrirJogo } from './navegador.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const rotulo = arg('rotulo', 'depois');
const onde = arg('saida', 'docs/propostas/evidencias/ceu-e-chao');
mkdirSync(onde, { recursive: true });

/** Os pontos de chao livre e os corpos na tela, perguntados ao jogo: a conta nao adivinha o que e chao pela cor. */
const pontos = (aba) => aba.evaluate(() => {
  const { palco, estado } = window.__sertao; const s = estado(); const { mundo } = palco;
  const cheias = new Set();
  const marcar = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) cheias.add(`${x},${z}`); };
  for (const p of mundo.predios.naTela.values()) marcar(Math.floor(p.cx) - 3, Math.floor(p.cz) - 4, Math.floor(p.cx) + 3, Math.floor(p.cz) + 3);
  const corpos = [];
  for (const c of mundo.gente.vivos.values()) { const x = Math.floor(c.x1); const z = Math.floor(c.z1); marcar(x - 1, z - 2, x + 1, z + 1); corpos.push(palco.telaDaCelula({ gx: x, gy: z })); }
  const v = palco.vista; const chao = [];
  const [l, a] = [v.largura / v.pxPorCelula / 2, v.altura / v.pxPorCelula / 2];
  for (let z = Math.ceil(v.z - a); z < v.z + a; z += 1) for (let x = Math.ceil(v.x - l); x < v.x + l; x += 1) {
    if (cheias.has(`${x},${z}`)) continue;
    const t = palco.telaDaCelula({ gx: x, gy: z }); const e = document.elementFromPoint(t.x, t.y);
    if (e?.tagName === 'CANVAS' && e.dataset.palco === 'sertao') chao.push(t);
  }
  return { chao, corpos, px: v.pxPorCelula, tick: s.tick, chuva: mundo.ambiente.uChuva.value };
});

/** Le a foto em pontos, dentro da propria pagina: PNG, sem perda. */
const contar = (aba, png, p) => aba.evaluate(async ({ dados, p: q }) => {
  const foto = await window.createImageBitmap(await (await fetch(`data:image/png;base64,${dados}`)).blob());
  const tela = new window.OffscreenCanvas(foto.width, foto.height); const c = tela.getContext('2d'); c.drawImage(foto, 0, 0);
  const { data, width: W, height: H } = c.getImageData(0, 0, foto.width, foto.height);
  const media = (x, y, meio) => { const s = [0, 0, 0]; let n = 0; for (let j = Math.round(y - meio); j <= y + meio; j += 1) for (let i = Math.round(x - meio); i <= x + meio; i += 1) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const k = (j * W + i) * 4; s[0] += data[k]; s[1] += data[k + 1]; s[2] += data[k + 2]; n += 1; } return s.map((v) => v / Math.max(1, n)); };
  const luma = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // o que ninguem viu e papel escuro, e fica fora da conta
  const cores = q.chao.map((t) => media(t.x, t.y, q.px * 0.3)).filter((v) => luma(v) > 58);
  const de = (k) => cores.reduce((n, v) => n + v[k], 0) / cores.length;
  const contraste = q.corpos.map((t) => { const corpo = luma(media(t.x, t.y - q.px * 0.35, q.px * 0.16)); const lado = [-1, 1].map((k) => luma(media(t.x + k * q.px * 0.62, t.y - q.px * 0.2, q.px * 0.1))); const chao = (lado[0] + lado[1]) / 2; return Math.abs(corpo - chao) / chao; });
  return { celulas: cores.length, brilho: luma([de(0), de(1), de(2)]), azulPorVermelho: de(2) / de(0), contrasteDaGente: contraste.length === 0 ? null : contraste.reduce((a, b) => a + b, 0) / contraste.length };
}, { dados: png.toString('base64'), p });

/** Quanto o brilho varia em manchas de 1 a 3 celulas e em manchas de 8 ou mais, num retangulo de chao aberto. */
const manchas = (aba, png, clip, px) => aba.evaluate(async ({ dados, px: lado }) => {
  const foto = await window.createImageBitmap(await (await fetch(`data:image/png;base64,${dados}`)).blob());
  // cada ponto vira um quarto de celula: o grao da textura sai da conta
  const passo = lado / 4; const W = Math.floor(foto.width / passo); const H = Math.floor(foto.height / passo);
  const tela = new window.OffscreenCanvas(W, H); const c = tela.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(foto, 0, 0, W, H);
  const d = c.getImageData(0, 0, W, H).data; const l = new Float64Array(W * H);
  for (let i = 0; i < l.length; i += 1) l[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
  const borrar = (v, sigma) => { const r = Math.ceil(sigma * 2.5); const g = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))); const um = (a, dx, dy) => { const o = new Float64Array(a.length); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let s = 0; let n = 0; for (let k = -r; k <= r; k += 1) { const i = x + k * dx; const j = y + k * dy; if (i < 0 || j < 0 || i >= W || j >= H) continue; s += a[j * W + i] * g[k + r]; n += g[k + r]; } o[y * W + x] = s / n; } return o; }; return um(um(v, 1, 0), 0, 1); };
  const desvio = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
  // 1 celula = 4 pontos. A mancha de tamanho T tem sigma perto de T/4
  const miuda = borrar(l, 1); const media = borrar(l, 3); const grande = borrar(l, 8);
  return { miudas: desvio(miuda.map((v, i) => v - media[i])), grandes: desvio(grande), brilho: l.reduce((a, b) => a + b, 0) / l.length };
}, { dados: png.toString('base64'), px });

/** A mesma camera com tudo apagado menos o terreno. A camada pode religar a malha no quadro seguinte: por isso ela sai pelo `layers`. */
async function soOChao(aba, foto) {
  const vestir = (nu) => aba.evaluate(async (so) => {
    const { desenhista } = window.__sertao.palco; const quadro = () => new Promise((r) => { window.requestAnimationFrame(r); });
    if (window.__cena === undefined) {
      const { render } = desenhista;
      desenhista.render = function guardar(c, camera) { window.__cena = c; desenhista.render = render; return render.call(desenhista, c, camera); };
      for (let i = 0; i < 4 && window.__cena === undefined; i += 1) await quadro();
    }
    const cena = window.__cena;
    let chao = 0;
    cena.traverse((o) => { if (o.isMesh !== true) return; const e = [o.material].flat().some((m) => m.customProgramCacheKey?.() === 'sertao-chao'); if (e) chao += 1; else if (so) o.layers.disable(0); else o.layers.enable(0); });
    if (chao !== 1) throw new Error(`ceu-e-chao: ${chao} malhas de chao`);
    for (let i = 0; i < 3; i += 1) await quadro();
  }, nu);
  await vestir(true); const png = await foto(); await vestir(false); return png;
}

const jogo = await abrirJogo({});
const saida = { rotulo, ...doCommit() };
try {
  const vila = await jogo.abrir('?recorte&pausado'); await sossegar(vila);
  await vila.evaluate(() => { window.__sertao.laco.avancar(100); });
  await olhar(vila, { gx: 33, gy: 33, px: 44 });
  for (const [nome, peso] of [['sem-chuva', 0.9], ['com-chuva', 1]]) {
    await vila.evaluate((p) => { window.__sertao.palco.mundo.fixarClima(p); }, peso);
    await fotografar(vila, path.join(onde, `${rotulo}-${nome}.jpg`), { cena: nome });
    const p = await pontos(vila);
    saida[nome] = { chuva: p.chuva, tick: p.tick, ...await contar(vila, await vila.screenshot({ type: 'png' }), p) };
  }
  await vila.close();
  const campo = await jogo.abrir('?campanha=fase-05-campina-grande&pausado'); await sossegar(campo);
  await campo.evaluate(() => { const j = window.__sertao; const { descoberto: _nevoa, ...aberto } = j.estado(); j.substituir(aberto); j.palco.mundo.fixarClima(0.9); });
  await campo.addStyleTag({ content: 'body > *:not(#jogo) { visibility: hidden !important; }' });
  for (const px of [22, 44, 80]) {
    await olhar(campo, { gx: 96, gy: 40, px });
    const clip = { x: 420, y: 90, width: 1320, height: 900 };
    await fotografar(campo, path.join(onde, `${rotulo}-campo-${px}.jpg`), { cena: `campo-${px}`, clip });
    // so o chao: arvore, bicho e capim balancam e nao sao mancha do terreno
    const png = await soOChao(campo, () => campo.screenshot({ type: 'png', clip }));
    saida.chao = { ...saida.chao, [px]: createHash('sha256').update(png).digest('hex') };
    if (px === 22) saida.campo = await manchas(campo, png, clip, px);
  }
  if (jogo.erros.length > 0) { console.error(jogo.erros[0]); process.exitCode = 1; }
} finally { await jogo.fechar(); }
writeFileSync(path.join(onde, `${rotulo}.json`), `${JSON.stringify(saida, null, 2)}\n`);
console.log(JSON.stringify(saida, null, 1));
if (rotulo === 'depois') {
  const antes = JSON.parse(readFileSync(path.join(onde, 'antes.json'), 'utf8'));
  const [seco, chove] = [saida['sem-chuva'], saida['com-chuva']];
  const afirmar = (vale, texto) => { console.log(`${vale ? 'ok' : 'FALHOU'} ${texto}`); if (!vale) process.exitCode = 1; };
  const mudou = (depois, de) => depois / de - 1; const pct = (v) => `${(100 * v).toFixed(1)}%`;
  const brilho = mudou(chove.brilho, seco.brilho); const frio = mudou(chove.azulPorVermelho, seco.azulPorVermelho); const gente = mudou(chove.contrasteDaGente, seco.contrasteDaGente);
  afirmar(seco.chuva === 0 && chove.chuva === 1 && seco.tick === chove.tick, 'a mesma vila, no mesmo passo, sem chuva e com chuva');
  afirmar(brilho <= -0.18, `o chao escurece ${pct(brilho)} na chuva`);
  afirmar(frio >= 0.06, `a cor esfria: azul por vermelho muda ${pct(frio)}`);
  afirmar(gente >= -0.15, `o contraste da gente com o chao muda ${pct(gente)}`);
  const miudas = mudou(saida.campo.miudas, antes.campo.miudas); const grandes = mudou(saida.campo.grandes, antes.campo.grandes);
  afirmar(miudas <= -0.35, `a 22 px a variacao em manchas de 1 a 3 celulas muda ${pct(miudas)}`);
  afirmar(grandes >= 0, `a 22 px a variacao em manchas de 8 celulas ou mais muda ${pct(grandes)}`);
  for (const px of [44, 80]) afirmar(saida.chao[px] === antes.chao[px], `a ${px} px o chao e o mesmo, ponto a ponto`);
}
