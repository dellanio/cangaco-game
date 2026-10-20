// Somente recorte, reducao e registro de imagens existentes; nenhuma sintese de arte.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import console from 'node:console';
import { decodePng, encodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

const cfg = JSON.parse(readFileSync('data/civis-pintados-piloto.json', 'utf8'));
const real = JSON.parse(readFileSync('assets/manifest.json', 'utf8'));
const base = 'assets/base/units/pintados-piloto';
const destino = 'assets/depuracao/pintados';
const hash = (b) => createHash('sha256').update(b).digest('hex');
const vazio = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
function caixa(img, x0, y0, x1, y1) {
  let a = img.width, b = img.height, c = -1, d = -1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (img.data[(y * img.width + x) * 4 + 3] < cfg.alfaDoRecorte) continue;
    a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y);
  }
  if (c < a) throw new Error('Celula vazia');
  return { x: a, y: b, w: c - a + 1, h: d - b + 1 };
}
function colar(out, img, x, y) {
  if (x < 0 || y < 0 || x + img.width > out.width || y + img.height > out.height) throw new Error('Recorte fora do canvas');
  for (let r = 0; r < img.height; r++) out.data.set(img.data.subarray(r * img.width * 4, (r + 1) * img.width * 4), ((y + r) * out.width + x) * 4);
}
function recorte(img, q) {
  const out = vazio(q.w, q.h);
  for (let y = 0; y < q.h; y++) out.data.set(img.data.subarray(((y + q.y) * img.width + q.x) * 4, ((y + q.y) * img.width + q.x + q.w) * 4), y * q.w * 4);
  return out;
}
// Reducao bilinear com alfa premultiplicado, para nao contaminar a borda com RGB invisivel.
function reduzir(img, width, height) {
  const out = vazio(width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const fx = Math.max(0, (x + 0.5) * img.width / width - 0.5), fy = Math.max(0, (y + 0.5) * img.height / height - 0.5);
    const x0 = Math.floor(fx), y0 = Math.floor(fy), dx = fx - x0, dy = fy - y0;
    const sum = [0,0,0,0];
    for (const [sx, wx] of [[x0, 1-dx], [Math.min(x0+1,img.width-1), dx]]) for (const [sy, wy] of [[y0,1-dy],[Math.min(y0+1,img.height-1),dy]]) {
      const i = (sy * img.width + sx) * 4, a = img.data[i+3] / 255, weight = wx * wy;
      for (let k = 0; k < 3; k++) sum[k] += img.data[i+k] * a * weight;
      sum[3] += a * weight;
    }
    const i = (y * width + x) * 4;
    for (let k = 0; k < 3; k++) out.data[i+k] = sum[3] ? Math.round(sum[k] / sum[3]) : 0;
    out.data[i+3] = Math.round(sum[3] * 255);
  }
  return out;
}
mkdirSync(destino, { recursive: true });
const assets = [], registro = {};
for (const [id, dado] of Object.entries(cfg.unidades)) {
  const bytes = readFileSync(join(base, dado.arquivo));
  if (hash(bytes) !== dado.sha256) throw new Error(`${id}: original mudou`);
  const img = decodePng(bytes), [w,h] = dado.tamanho;
  const caixas = dado.linhas.map(([y0,y1]) => cfg.direcoes.map((_, c) => caixa(img, Math.floor(c*img.width/8), y0, Math.floor((c+1)*img.width/8)-1, y1)));
  const escala = dado.alturaEmPe / caixas[0][0].h;
  const poses = caixas.map((linha) => linha.map((q) => {
    const r = reduzir(recorte(img,q), Math.round(q.w*escala), Math.round(q.h*escala));
    const out = vazio(w,h);
    colar(out,r,Math.round((w-r.width)/2),cfg.pe-r.height+1);
    return out;
  }));
  const entrada = JSON.parse(JSON.stringify(real.assets.find((a) => a.tipo === 'unidade' && a.id === id)));
  const antigoJson = readFileSync(`assets/${entrada.atlas}`), antigo = JSON.parse(antigoJson);
  const antigoPng = readFileSync(join(`assets/${entrada.atlas}`,'..',antigo.meta.image));
  const antigoImg = decodePng(antigoPng), quadros = [];
  // Morte/gestos nao cobertos continuam iguais aos de producao, sem inventar novos frames.
  for (const [nome,q] of Object.entries(antigo.frames)) {
    if (dado.poses[nome.split('/')[1]]) continue;
    const out = vazio(w,h), r = recorte(antigoImg,q.frame);
    colar(out,r,Math.round((w-r.width)/2),h-r.height);
    quadros.push({ nome, img: out });
  }
  for (const [anim, linhas] of Object.entries(dado.poses)) for (const [c,dir] of cfg.direcoes.entries()) for (const [i,r] of linhas.entries()) {
    quadros.push({ nome: `${id}/${anim}/${dir}/${String(i).padStart(4,'0')}`, img: poses[r][c] });
  }
  const atlas = vazio(w*cfg.porLinha, h*Math.ceil(quadros.length/cfg.porLinha)), frames = {};
  quadros.forEach((q,i) => {
    const x = i%cfg.porLinha*w, y = Math.floor(i/cfg.porLinha)*h;
    colar(atlas,q.img,x,y);
    frames[q.nome] = { frame: { x,y,w,h }, rotated:false, trimmed:false, spriteSourceSize:{x:0,y:0,w,h}, sourceSize:{w,h} };
  });
  writeFileSync(`${destino}/${id}.png`,encodePng(atlas));
  writeFileSync(`${destino}/${id}.json`,JSON.stringify({frames,meta:{image:`${id}.png`,size:{w:atlas.width,h:atlas.height},scale:'1'}},null,2)+'\n');
  entrada.tamanho = [w,h];
  entrada.atlas = `depuracao/pintados/${id}.json`;
  entrada.estados = {};
  entrada.licenca = 'Arte original gerada pela ferramenta nativa OpenAI a pedido do operador; piloto visual nao homologado';
  entrada.origem = {base:`base/units/pintados-piloto/${dado.arquivo}`,semente:dado.geracao,nota:'Piloto opt-in. Poses-chave limitadas; passos sem carga estaticos; morte do atlas anterior. Nao e animacao completa.'};
  assets.push(entrada);
  registro[id] = { originalSha256: hash(bytes), atlasAnteriorSha256: hash(antigoPng), jsonAnteriorSha256: hash(antigoJson), escala, caixas, quadros:quadros.length, atlas:[atlas.width,atlas.height] };
  console.log(`${id}: ${quadros.length} quadros/aliases, ${atlas.width}x${atlas.height}`);
}
writeFileSync(`${destino}/manifesto.json`,JSON.stringify({assets},null,2)+'\n');
writeFileSync(`${base}/derivacao.json`,JSON.stringify(registro,null,2)+'\n');
