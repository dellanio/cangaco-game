import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { decodePng, encodePng } from './png-rgba.mjs';

const empty = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function crop(image, rect) {
  const { x, y, w, h } = rect;
  if (![x, y, w, h].every(Number.isInteger) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > image.width || y + h > image.height)
    throw new Error('Retangulo fora do atlas ou invalido');
  const result = empty(w, h);
  for (let row = 0; row < h; row++) result.data.set(image.data.subarray(((y + row) * image.width + x) * 4, ((y + row) * image.width + x + w) * 4), row * w * 4);
  return result;
}
function silhouette(image) {
  let count = 0, sx = 0, sy = 0, x0 = image.width, y0 = image.height, x1 = -1, y1 = -1;
  for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) if (image.data[(y * image.width + x) * 4 + 3] >= 128) {
    count++; sx += x; sy += y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (!count) throw new Error('Quadro sem silhueta opaca');
  return { center: { x: sx / count, y: sy / count }, bounds: { x0, y0, x1, y1, width: x1 - x0 + 1, height: y1 - y0 + 1 }, opaquePixels: count, lowerEdge: y1 };
}
function point(point, size) {
  return point && Number.isFinite(point.x) && Number.isFinite(point.y) && point.x >= 0 && point.y >= 0 && point.x < size[0] && point.y < size[1];
}
function footSupported(frame, side) { return frame.support === side || frame.support === 'both'; }
function transition(a, b) {
  let changed = 0, union = 0, rgba = 0;
  for (let i = 0; i < a.image.data.length; i += 4) {
    const aa = a.image.data[i + 3] >= 128, bb = b.image.data[i + 3] >= 128;
    if (aa || bb) union++;
    if (aa !== bb) changed++;
    for (let c = 0; c < 4; c++) {
      const av = c === 3 ? a.image.data[i + c] : a.image.data[i + c] * a.image.data[i + 3] / 255;
      const bv = c === 3 ? b.image.data[i + c] : b.image.data[i + c] * b.image.data[i + 3] / 255;
      rgba += (av - bv) ** 2;
    }
  }
  const feet = {};
  for (const side of ['left', 'right']) {
    const key = side + 'Foot', p = a.meta.landmarks?.[key], q = b.meta.landmarks?.[key];
    feet[side] = footSupported(a.meta, side) && footSupported(b.meta, side) && p && q
      ? { status: 'annotated-support', displacementPx: Math.hypot(q.x - p.x, q.y - p.y) }
      : { status: 'not-evaluated', reason: 'Requer marco do pe e apoio declarado nos dois quadros' };
  }
  return { from: a.meta.sourceIndex, to: b.meta.sourceIndex, silhouetteChange: union ? changed / union : 0,
    centerDisplacementPx: Math.hypot(a.measure.center.x - b.measure.center.x, a.measure.center.y - b.measure.center.y),
    lowerEdgeDelta: b.measure.lowerEdge - a.measure.lowerEdge, premultipliedRms: Math.sqrt(rgba / a.image.data.length) / 255, feet };
}
export function analyzeMotion(spec, cwd = '.') {
  if (!(Number.isFinite(spec.cycleSeconds) && spec.cycleSeconds > 0)) throw new Error('Duracao do ciclo invalida');
  if (!Array.isArray(spec.frameSize) || spec.frameSize.length !== 2 || !spec.frameSize.every(n => Number.isInteger(n) && n > 0)) throw new Error('frameSize invalido');
  if (!Array.isArray(spec.clips) || !spec.clips.length) throw new Error('Nenhum ciclo informado');
  const ids = new Set(), clips = [];
  for (const clip of spec.clips) {
    if (typeof clip.id !== 'string' || !/^[a-z0-9-]+$/.test(clip.id) || ids.has(clip.id)) throw new Error('Id de ciclo invalido ou repetido');
    ids.add(clip.id);
    if (!Array.isArray(clip.frames) || clip.frames.length < 2) throw new Error('Ciclo precisa de pelo menos dois quadros');
    const bytes = fs.readFileSync(path.resolve(cwd, clip.atlas)), atlas = decodePng(bytes), seen = new Set();
    const frames = clip.frames.map(meta => {
      if (!Number.isInteger(meta.sourceIndex) || meta.sourceIndex < 0 || seen.has(meta.sourceIndex)) throw new Error('Indice de origem invalido ou repetido');
      seen.add(meta.sourceIndex);
      if (meta.support !== undefined && !['left', 'right', 'both', 'none'].includes(meta.support)) throw new Error('Apoio invalido');
      for (const landmark of Object.values(meta.landmarks ?? {})) if (!point(landmark, spec.frameSize)) throw new Error('Marco fora do quadro ou invalido');
      const image = crop(atlas, meta.rect);
      if (image.width !== spec.frameSize[0] || image.height !== spec.frameSize[1]) throw new Error('Quadro difere do frameSize');
      return { meta, image, measure: silhouette(image), hash: sha(image.data) };
    });
    const timings = frames.map(f => f.meta.durationMs);
    if (timings.some(t => t !== undefined) && (timings.some(t => !Number.isInteger(t) || t < 10 || t % 10 !== 0) || Math.abs(timings.reduce((a, b) => a + b, 0) - spec.cycleSeconds * 1000) > 0.001)) throw new Error('Duracoes por quadro devem ser multiplos de10ms e somar o ciclo');
    const transitions = frames.map((f, i) => ({ ...transition(f, frames[(i + 1) % frames.length]), loopBoundary: i === frames.length - 1 }));
    const duplicates = [];
    for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) if (frames[i].hash === frames[j].hash) duplicates.push([frames[i].meta.sourceIndex, frames[j].meta.sourceIndex]);
    clips.push({ id: clip.id, label: clip.label ?? clip.id, atlas: clip.atlas, atlasSha256: sha(bytes), fps: frames.length / spec.cycleSeconds,
      frameCount: frames.length, exactDuplicates: duplicates, frames: frames.map(f => ({ ...f.meta, ...f.measure, sha256: f.hash })), transitions, images: frames.map(f => f.image) });
  }
  return { id: spec.id, approved: false, naturalness: 'requires-human-review', centerMeaning: 'Centro geometrico da silhueta alfa>=128, inclui ferramenta; nao e centro de massa corporal',
    phaseMeaning: 'Fases sao anotacoes do autor, nao poses comprovadas automaticamente', cycleSeconds: spec.cycleSeconds, frameSize: spec.frameSize, clips };
}
function blend(dst, src, ox, oy, zoom = 1, opacity = 1, tint = null) {
  for (let y = 0; y < src.height * zoom; y++) for (let x = 0; x < src.width * zoom; x++) {
    const xx = ox + x, yy = oy + y;
    if (xx < 0 || yy < 0 || xx >= dst.width || yy >= dst.height) continue;
    const i = (Math.floor(y / zoom) * src.width + Math.floor(x / zoom)) * 4, j = (yy * dst.width + xx) * 4, a = src.data[i + 3] / 255 * opacity;
    for (let c = 0; c < 3; c++) dst.data[j + c] = Math.round((tint ? tint[c] : src.data[i + c]) * a + dst.data[j + c] * (1 - a));
    dst.data[j + 3] = 255;
  }
}
function dot(image, x, y, color, radius = 2) {
  for (let yy = Math.round(y) - radius; yy <= Math.round(y) + radius; yy++) for (let xx = Math.round(x) - radius; xx <= Math.round(x) + radius; xx++) {
    if (xx < 0 || yy < 0 || xx >= image.width || yy >= image.height) continue;
    const i = (yy * image.width + xx) * 4; image.data.set([...color, 255], i);
  }
}
const FONT = { ' ':'000000000000000', '-':'000000111000000', ':':'000010000010000', '/':'001001010100100', '?':'110001010000010',
  '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110',
  A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111' };
function text(image, value, x, y) {
  const plain = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, 43);
  for (const [n, char] of [...plain].entries()) {
    const glyph = FONT[char] ?? FONT['?'];
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) if (glyph[yy * 3 + xx] === '1') dot(image, x + n * 8 + xx * 2, y + yy * 2, [245, 232, 196], 0);
  }
}
// Altera apenas os atrasos GCE do GIF; nenhum pixel ou quadro e interpolado.
export function retimeGif(bytes, durationsMs) {
  const result = new Uint8Array(bytes);
  const read = (i) => result[i];
  let offset = 13 + ((read(10) & 128) ? 3 * (1 << ((read(10) & 7) + 1)) : 0), delays = 0, images = 0;
  const skipBlocks = () => { while (offset < result.length && read(offset)) offset += 1 + read(offset); offset++; };
  if (String.fromCharCode(...result.subarray(0, 3)) !== 'GIF') throw new Error('GIF invalido');
  while (offset < result.length) {
    const tag = read(offset++);
    if (tag === 0x3b) break;
    if (tag === 0x21) {
      const label = read(offset++);
      if (label === 0xf9) {
        if (read(offset) !== 4 || !Number.isInteger(durationsMs[delays]) || durationsMs[delays] < 10 || durationsMs[delays] % 10 !== 0) throw new Error('Temporizacao GIF invalida');
        const delay = durationsMs[delays++] / 10;
        if (delay > 65535) throw new Error('Atraso GIF excede16bits');
        result[offset + 2] = delay & 255; result[offset + 3] = delay >> 8;
      }
      skipBlocks();
    } else if (tag === 0x2c) {
      const packed = read(offset + 8); offset += 9;
      if (packed & 128) offset += 3 * (1 << ((packed & 7) + 1));
      offset++; skipBlocks(); images++;
    } else throw new Error('Bloco GIF desconhecido');
  }
  if (delays !== durationsMs.length || images !== durationsMs.length) throw new Error('GIF nao tem a contagem declarada de quadros');
  return result;
}
export function exportMotion(specPath, outputDir, options = {}) {
  const cwd = path.dirname(path.resolve(specPath)), spec = JSON.parse(fs.readFileSync(specPath, 'utf8')), report = analyzeMotion(spec, cwd);
  fs.mkdirSync(outputDir, { recursive: true });
  const terrain = spec.background ? decodePng(fs.readFileSync(path.resolve(cwd, spec.background))) : null;
  const view = spec.view ?? {}, width = view.width ?? 384, height = view.height ?? 320, zoom = view.zoom ?? 2, footline = view.footline ?? spec.frameSize[1] - 6;
  if (![width, height, zoom].every(n => Number.isInteger(n) && n > 0) || !Number.isFinite(footline) || footline < 0 || footline >= spec.frameSize[1]) throw new Error('Vista invalida');
  const ox = Math.round(width / 2 - spec.frameSize[0] * zoom / 2), oy = height - 24 - footline * zoom;
  const background = () => {
    const image = empty(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (terrain) { const j = ((y % terrain.height) * terrain.width + x % terrain.width) * 4; image.data.set(terrain.data.subarray(j, j + 4), i); }
      else image.data.set([111, 94, 64, 255], i);
    }
    return image;
  };
  for (const clip of report.clips) {
    const cleanDir = path.join(outputDir, clip.id + '-frames'), diagnosticDir = path.join(outputDir, clip.id + '-diagnostico');
    fs.mkdirSync(cleanDir, { recursive: true }); fs.mkdirSync(diagnosticDir, { recursive: true });
    for (const [index, image] of clip.images.entries()) {
      const clean = background(), diagnostic = background(), previous = clip.images[(index + clip.images.length - 1) % clip.images.length];
      blend(clean, image, ox, oy, zoom);
      blend(diagnostic, previous, ox, oy, zoom, 0.32, [60, 175, 255]); blend(diagnostic, image, ox, oy, zoom, 0.9);
      for (let x = 0; x < width; x += 6) dot(diagnostic, x, oy + footline * zoom, [255, 218, 62], 0);
      for (let n = 0; n < Math.min(6, clip.frames.length); n++) {
        const center = clip.frames[(index + clip.frames.length - n) % clip.frames.length].center;
        dot(diagnostic, ox + center.x * zoom, oy + center.y * zoom, [70, 225 - n * 20, 235], n ? 1 : 3);
      }
      const frame = clip.frames[index];
      for (const [key, color] of [['leftFoot', [255, 100, 180]], ['rightFoot', [110, 255, 100]], ['axeHead', [255, 185, 30]]]) {
        const marker = frame.landmarks?.[key]; if (marker) dot(diagnostic, ox + marker.x * zoom, oy + marker.y * zoom, color);
      }
      text(diagnostic, clip.label + ' ' + (index + 1) + '/' + clip.frameCount, 12, 10);
      text(diagnostic, 'FONTE ' + frame.sourceIndex + ' / ' + (frame.phase ?? 'SEM FASE ANOTADA'), 12, 26);
      text(diagnostic, 'CENTRO DA SILHUETA / NAO MASSA', 12, height - 13);
      const file = String(index).padStart(3, '0') + '.png';
      fs.writeFileSync(path.join(cleanDir, file), encodePng(clean)); fs.writeFileSync(path.join(diagnosticDir, file), encodePng(diagnostic));
    }
    for (const [dir, suffix] of [[cleanDir, ''], [diagnosticDir, '-diagnostico']]) {
      const output = path.resolve(outputDir, clip.id + suffix + '.gif');
      const args = ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(clip.fps), '-i', path.resolve(dir, '%03d.png'), '-vf', 'split[a][b];[a]palettegen[p];[b][p]paletteuse', '-loop', '0', output];
      const result = spawnSync(options.ffmpeg ?? 'ffmpeg', args, { encoding: 'utf8' });
      if (result.error || result.status !== 0) throw new Error('FFmpeg: ' + (result.error?.message ?? result.stderr));
      if (clip.frames.every(f => f.durationMs !== undefined)) fs.writeFileSync(output, retimeGif(fs.readFileSync(output), clip.frames.map(f => f.durationMs)));
    }
  }
  const serializable = { ...report, clips: report.clips.map(({ images, ...clip }) => ({ ...clip, exportedFrames: images.length })) };
  fs.writeFileSync(path.join(outputDir, 'movimento.json'), JSON.stringify(serializable, null, 2));
  return serializable;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    if (!process.argv[2] || !process.argv[3]) throw new Error('Uso: node analyze-motion.mjs <spec.json> <pasta-saida>');
    const report = exportMotion(process.argv[2], process.argv[3]);
    console.log(JSON.stringify({ id: report.id, approved: report.approved, clips: report.clips.map(c => ({ id: c.id, frames: c.frameCount, fps: c.fps })) }));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
