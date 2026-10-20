'use strict';
// Bake offline. Chromium Canvas handles premultiplied alpha and affine sampling;
// runtime receives only a PNG atlas, never these pieces or bones.
const fs = require('node:fs');
const path = require('node:path');
const { Buffer } = require('node:buffer');
const { chromium } = require('@playwright/test');
async function bake(rigFile, source, output) {
  const rig = JSON.parse(fs.readFileSync(rigFile, 'utf8').replace(/^\uFEFF/, ''));
  fs.mkdirSync(output, { recursive: true });
  const sources = Object.fromEntries(Object.entries(rig.views).map(([v, d]) =>
    [v, 'data:image/png;base64,' + fs.readFileSync(path.join(source, d.file)).toString('base64')]));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const result = await page.evaluate(async ({ rig, sources }) => {
      const { document, Image } = globalThis;
      const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const image = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
      const [fw, fh] = rig.frame, atlas = canvas(fw * rig.frames, fh * 3);
      const ac = atlas.getContext('2d'), frames = {}, contacts = {}, strips = {}, details = {};
      const bound = (c) => {
        const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
          if (data[(y * c.width + x) * 4 + 3] < 128) continue;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        if (x1 < x0) throw new Error('Empty piece');
        return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
      };
      const smooth = (a, b, c, d, t) =>
        .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      const poseAt = (phase) => {
        const t = phase * rig.poses.length, i = Math.floor(t), u = t - i;
        const p = [-1, 0, 1, 2].map((o) => rig.poses[(i + o + rig.poses.length) % rig.poses.length]);
        const keys = Object.keys(p[0].angles);
        return { rootY: smooth(...p.map((x) => x.rootY), u),
          angles: Object.fromEntries(keys.map((k) => [k, smooth(...p.map((x) => x.angles[k]), u)])) };
      };
      for (const [vi, [view, def]] of Object.entries(rig.views).entries()) {
        const sheet = await image(sources[view]), pieces = {}, cropLog = {};
        for (const [name, spec] of Object.entries(rig.pieces)) {
          const [col, row] = spec.cell, x = Math.round(col * sheet.width / 4);
          const y = Math.round(def.rows[row] * sheet.height);
          const h = Math.round((def.rows[row + 1] - def.rows[row]) * sheet.height);
          const cell = canvas(Math.round(sheet.width / 4), h);
          cell.getContext('2d').drawImage(sheet, x, y, cell.width, h, 0, 0, cell.width, h);
          if (name === 'head' && def.headCropBottom) {
            cell.getContext('2d').clearRect(0, Math.round(def.headCropBottom * sheet.height), cell.width, h);
          }
          const b = bound(cell), part = canvas(b[2], b[3]);
          part.getContext('2d').drawImage(cell, ...b, 0, 0, b[2], b[3]);
          pieces[name] = part;
          cropLog[name] = { source: [x + b[0], y + b[1], b[2], b[3]], uniformScale: spec.height / b[3] };
        }
        const draw = (phase, scale = 1, shift = [0, 0], neutral = false) => {
          const c = canvas(fw, fh), ctx = c.getContext('2d');
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          const pose = poseAt(phase), transforms = {};
          const solve = (name) => {
            if (transforms[name]) return transforms[name];
            const bone = rig.bones[name], offset = [...(def.offsets[name] ?? bone.offset)];
            let angle = (neutral ? 0 : pose.angles[name] ?? 0);
            let sy = 1;
            if (/^(thigh|shin|foot)/.test(name)) {
              angle *= def.legAngleFactor;
              if (def.front && !neutral) {
                const sign = name.endsWith('R') ? 1 : -1, s = Math.sin(phase * 2 * Math.PI) * sign;
                if (name.startsWith('thigh')) { offset[0] += s * 2.1; offset[1] += s * 1.1; }
                if (name.startsWith('shin')) { sy = 1 - Math.max(0, s) * .1; offset[1] -= Math.max(0, s) * 1.3; }
              }
            }
            if (name === 'root') {
              transforms[name] = { x: offset[0], y: offset[1] + (neutral ? 0 : pose.rootY), angle: 0 };
            } else {
              const parent = solve(bone.parent), a = parent.angle * Math.PI / 180;
              transforms[name] = { x: parent.x + offset[0] * Math.cos(a) - offset[1] * Math.sin(a),
                y: parent.y + offset[0] * Math.sin(a) + offset[1] * Math.cos(a), angle: parent.angle + angle, sy };
            }
            return transforms[name];
          };
          for (const name of def.layers) {
            const part = pieces[name], spec = rig.pieces[name], tr = solve(name);
            const size = spec.height / part.height, w = part.width * size, h = spec.height;
            ctx.save(); ctx.translate(shift[0] + tr.x * scale, shift[1] + tr.y * scale);
            ctx.rotate(tr.angle * Math.PI / 180); ctx.scale(scale, scale * tr.sy);
            ctx.drawImage(part, -w * spec.pivot[0], -h * spec.pivot[1], w, h);
            ctx.restore();
          }
          return c;
        };
        const bind = bound(draw(0, 1, [0, 0], true));
        const scale = def.height / bind[3];
        const shift = [fw / 2 - (bind[0] + bind[2] / 2) * scale, rig.baseline - (bind[1] + bind[3] - 1) * scale];
        details[view] = { source: def.file, cropLog, bind, uniformScale: scale, shift, targetBindHeight: def.height };
        const contact = canvas(fw * 8, (fh + 22) * 2), cc = contact.getContext('2d');
        cc.fillStyle = '#26342f'; cc.fillRect(0, 0, contact.width, contact.height);
        const strip = canvas(fw * rig.frames, fh);
        for (let f = 0; f < rig.frames; f++) {
          const frame = draw(f / rig.frames, scale, shift);
          ac.drawImage(frame, f * fw, vi * fh);
          strip.getContext('2d').drawImage(frame, f * fw, 0);
          const rect = { x: f * fw, y: vi * fh, w: fw, h: fh };
          frames['stonemason/andar/' + view + '/' + String(f).padStart(4, '0')] = { frame: rect };
          const x = f % 8 * fw, y = Math.floor(f / 8) * (fh + 22);
          cc.drawImage(frame, x, y);
          cc.strokeStyle = '#8bc9ec'; cc.beginPath(); cc.moveTo(x, y + rig.baseline - def.height + 1); cc.lineTo(x + fw, y + rig.baseline - def.height + 1); cc.stroke();
          cc.strokeStyle = '#efc475'; cc.beginPath(); cc.moveTo(x, y + rig.baseline); cc.lineTo(x + fw, y + rig.baseline); cc.stroke();
          cc.fillStyle = '#ffffff'; cc.font = '11px sans-serif'; cc.fillText(view + ' ' + String(f + 1).padStart(2, '0'), x + 4, y + fh + 14);
        }
        contacts[view] = contact.toDataURL(); strips[view] = strip.toDataURL();
      }
      return { png: atlas.toDataURL(), contacts, strips, details, atlas: { frames,
        meta: { image: 'stonemason-cutout.png', size: { w: atlas.width, h: atlas.height } },
        anchor: [.5, 1], experimental: true, cycleMs: rig.cycleMs } };
    }, { rig, sources });
    const save = (name, url) => fs.writeFileSync(path.join(output, name), Buffer.from(url.split(',')[1], 'base64'));
    save('stonemason-cutout.png', result.png);
    for (const [v, url] of Object.entries(result.contacts)) save('contato-' + v + '.png', url);
    for (const [v, url] of Object.entries(result.strips)) save('tira-' + v + '.png', url);
    fs.writeFileSync(path.join(output, 'stonemason-cutout.json'), JSON.stringify(result.atlas, null, 2));
    fs.writeFileSync(path.join(output, 'bake.json'), JSON.stringify(result.details, null, 2));
    return result.atlas;
  } finally { await browser.close(); }
}
module.exports = { bake };
if (require.main === module) {
  const [rig = 'tools/pedreiro-cutout-esqueleto.json', source, output] = process.argv.slice(2);
  if (!source || !output) throw new Error('Uso: node tools/assar-pedreiro-cutout.js rig.json fontes saida');
  bake(rig, source, output).then((a) => console.log('Bake:', Object.keys(a.frames).length, 'frames')).catch((e) => { console.error(e); process.exitCode = 1; });
}
