'use strict';
// Offline comparison, explicitly NOT an in-game capture. Same world pixel scale,
// common ground line, one-second cycle; legacy8frames held twice vs cutout16.
const fs = require('node:fs');
const path = require('node:path');
const { Buffer } = require('node:buffer');
const { chromium } = require('@playwright/test');
const { spawnSync } = require('node:child_process');
async function compare(folder) {
  const legacy = JSON.parse(fs.readFileSync('assets/sprites/units/stonemason/stonemason.json', 'utf8'));
  const current = JSON.parse(fs.readFileSync(path.join(folder, 'stonemason-cutout.json'), 'utf8'));
  const urls = ['assets/sprites/units/stonemason/stonemason.png', path.join(folder, 'stonemason-cutout.png')]
    .map((p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64'));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const sheets = await page.evaluate(async ({ urls, legacy, current }) => {
      const { document, Image } = globalThis;
      const imgs = await Promise.all(urls.map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }));
      const output = {};
      for (const view of ['s', 'se', 'l']) {
        const c = document.createElement('canvas'); c.width = 288 * 16; c.height = 152;
        const g = c.getContext('2d'); g.fillStyle = '#26342f'; g.fillRect(0, 0, c.width, c.height);
        for (let f = 0; f < 16; f++) {
          const dx = f * 288;
          g.fillStyle = '#ffffff'; g.font = '12px sans-serif'; g.fillText('Atual 8q', dx + 30, 18); g.fillText('Cutout 16q', dx + 174, 18);
          g.font = '10px sans-serif'; g.fillText(view.toUpperCase() + ' | estudo offline | mesma escala', dx + 20, 146);
          g.strokeStyle = '#efc475'; g.beginPath(); g.moveTo(dx, 126); g.lineTo(dx + 288, 126); g.stroke();
          for (let side = 0; side < 2; side++) {
            const atlas = side ? current : legacy, n = side ? f : Math.floor(f / 2);
            const r = atlas.frames['stonemason/andar/' + view + '/' + String(n).padStart(4, '0')].frame;
            // Legacy ground is90in96; experimental baseline104in112.
            const ground = side ? 104 : 90;
            g.drawImage(imgs[side], r.x, r.y, r.w, r.h, dx + (side ? 216 : 72) - r.w / 2, 126 - ground, r.w, r.h);
          }
        }
        output[view] = c.toDataURL();
      }
      return output;
    }, { urls, legacy, current });
    for (const [view, data] of Object.entries(sheets)) {
      const png = path.join(folder, 'comparacao-' + view + '.png'), gif = path.join(folder, 'comparacao-' + view + '.gif');
      fs.writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-loop', '1', '-framerate', '16', '-t', '1', '-i', png,
        '-filter_complex', 'crop=288:152:mod(n\\,16)*288:0,scale=864:456:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse',
        '-frames:v', '16', '-loop', '0', gif], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(r.stderr);
      console.log(gif);
    }
  } finally { await browser.close(); }
}
if (require.main === module) compare(process.argv[2]).catch((e) => { console.error(e); process.exitCode = 1; });
module.exports = { compare };
