// Comparação sprite × 3D no preset pianco34 (D-005): S e SE das duas unidades, alfa normalizado a 73 px de altura (escala uniforme),
// zoom 0,5/1/2 e tint RGB×0,8, sobre solo/areia/rocha reais da fonte. Uso: node scripts/compare-sprite-3d.mjs  (precisa do preview em :4173)
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const out = process.env.OUT ?? "../40-verificacao/evidencias/slice";
const SRC = "../10-discovery/fonte-pianco-a6aa891/assets/sprites/terrain/";
const REF = "../20-spec/design/sprite-reference/";
mkdirSync(out, { recursive: true });
const b64 = (p) => readFileSync(p).toString("base64");
const units = [
  { id: "axe_fighter", name: "Cabra de Gibão", frames: { s: "axe_fighter/parado/s/0000", se: "axe_fighter/parado/se/0000" } },
  { id: "rebel", name: "Retirante", frames: { s: "rebel/parado/s/0000", se: "rebel/parado/se/0000" } },
];
const only = process.env.ONLY ? process.env.ONLY.split(",") : null; // ONLY=axe_fighter → só a Cabra (V2-REF)
for (let i = units.length - 1; i >= 0; i--) if (only && !only.includes(units[i].id)) units.splice(i, 1);
const bgs = { solo: SRC + "solo-pixel/solo-padrao.png", areia: SRC + "areia.png", rocha: SRC + "rocha-v3.png" };

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const grab = {};
for (const u of units) for (const d of ["s", "se"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  await page.goto(`${base}/?lab=${u.id}&dir=${d}&mute&target=desktop`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__game.frame.freeze());
  grab[`${u.id}-${d}`] = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
  await ctx.close();
}
const comp = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await comp.newPage();
await page.goto("about:blank");
const files = [];
for (const u of units) {
  const data = {
    unit: u,
    refs: Object.fromEntries(["s", "se"].map((d) => [d, "data:image/png;base64," + b64(`${REF}${u.id}-parado-${d}-0000.png`)])),
    shots: { s: grab[`${u.id}-s`], se: grab[`${u.id}-se`] },
    bgs: Object.fromEntries(Object.entries(bgs).map(([k, v]) => [k, "data:image/png;base64," + b64(v)])),
  };
  const sheets = await page.evaluate(async (data) => {
    const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const crop = (img) => { // bbox por alfa >= 128
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] >= 128) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
    const draw = (ctx, cr, H, ox, oy, smooth, tint) => { // altura de alfa = H, escala uniforme; (ox, oy) = pé central
      const k = H / cr.h, w = cr.w * k;
      const t = document.createElement("canvas"); t.width = Math.ceil(w); t.height = H; const tx = t.getContext("2d"); tx.imageSmoothingEnabled = smooth; tx.imageSmoothingQuality = "high";
      tx.drawImage(cr.c, cr.x0, cr.y0, cr.w, cr.h, 0, 0, w, H);
      if (tint !== 1) { const id = tx.getImageData(0, 0, t.width, t.height); for (let i = 0; i < id.data.length; i += 4) { id.data[i] *= tint; id.data[i + 1] *= tint; id.data[i + 2] *= tint; } tx.putImageData(id, 0, 0); }
      ctx.drawImage(t, Math.round(ox - w / 2), Math.round(oy - H));
      return w;
    };
    const imgs = { refs: {}, shots: {}, bgs: {} };
    for (const d of ["s", "se"]) { imgs.refs[d] = crop(await load(data.refs[d])); imgs.shots[d] = crop(await load(data.shots[d])); }
    for (const k of Object.keys(data.bgs)) imgs.bgs[k] = await load(data.bgs[k]);
    const tile = (ctx, img, x, y, w, h) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.imageSmoothingEnabled = false; const s = 2; for (let yy = y; yy < y + h; yy += img.height * s) for (let xx = x; xx < x + w; xx += img.width * s) ctx.drawImage(img, xx, yy, img.width * s, img.height * s); ctx.restore(); };
    const caption = (ctx, text, x, y, size = 14) => { ctx.fillStyle = "#30251F"; ctx.font = `${size}px Georgia, serif`; ctx.fillText(text, x, y); };
    const result = {};
    // folha 1: zooms × tints sobre solo (S e SE)
    {
      const zooms = [0.5, 1, 2], tints = [1, 0.8];
      const cellW = 330, rowH = 80 * 2 + 70;
      const cv = document.createElement("canvas"); cv.width = 20 + cellW * 6 * 1; cv.height = 70 + rowH * 2;
      const ctx = cv.getContext("2d"); ctx.fillStyle = "#EDE3D0"; ctx.fillRect(0, 0, cv.width, cv.height);
      caption(ctx, `${data.unit.name} (${data.unit.id}) — preset pianco34 (azimute 10°, elevação 59,5051°), alfa normalizado a 73 px · esquerda = recorte original do atlas, direita = 3D`, 12, 24, 16);
      let ri = 0;
      for (const d of ["s", "se"]) {
        let ci = 0;
        for (const tint of tints) for (const z of zooms) {
          const H = Math.round(73 * z), bx = 10 + ci * (cellW), by = 40 + ri * rowH, bw = cellW - 10, bh = rowH - 16;
          ctx.save(); tile(ctx, imgs.bgs.solo, bx, by, bw, bh);
          draw(ctx, imgs.refs[d], H, bx + bw * 0.27, by + bh - 8, false, tint);
          draw(ctx, imgs.shots[d], H, bx + bw * 0.73, by + bh - 8, true, tint);
          ctx.restore();
          caption(ctx, `${d.toUpperCase()} · ${z}× · tint ${tint}`, bx + 4, by + 14, 12);
          ci++;
        }
        ri++;
      }
      caption(ctx, `Frames de origem: ${data.unit.frames.s} e ${data.unit.frames.se}. Corte alfa ≥ 128; 3D renderizado em 3× e reduzido. Sem aro/UI/VFX; pose parada sem respiração.`, 12, cv.height - 10, 12);
      result.zoom = cv.toDataURL("image/png");
    }
    // folha 2: S/SE 1× sobre solo, areia e rocha
    {
      const cellW = 220, rowH = 190;
      const cv = document.createElement("canvas"); cv.width = 20 + cellW * 3 * 1; cv.height = 50 + rowH * 2;
      const ctx = cv.getContext("2d"); ctx.fillStyle = "#EDE3D0"; ctx.fillRect(0, 0, cv.width, cv.height);
      caption(ctx, `${data.unit.name} — solo / areia / rocha reais da fonte, 73 px, pianco34`, 12, 24, 16);
      let ri = 0;
      for (const d of ["s", "se"]) {
        let ci = 0;
        for (const k of ["solo", "areia", "rocha"]) {
          const bx = 10 + ci * cellW, by = 36 + ri * rowH, bw = cellW - 10, bh = rowH - 12;
          tile(ctx, imgs.bgs[k], bx, by, bw, bh);
          draw(ctx, imgs.refs[d], 146, bx + bw * 0.27, by + bh - 10, false, 1);
          draw(ctx, imgs.shots[d], 146, bx + bw * 0.73, by + bh - 10, true, 1);
          caption(ctx, `${d.toUpperCase()} · ${k} · 2×`, bx + 4, by + 14, 12);
          ci++;
        }
        ri++;
      }
      result.bg = cv.toDataURL("image/png");
    }
    // folha 3: S e SE a 73 px × 3 (leitura grande; a altura normalizada segue sendo uniforme)
    {
      const cv = document.createElement("canvas"); cv.width = 1040; cv.height = 360;
      const ctx = cv.getContext("2d"); ctx.fillStyle = "#EDE3D0"; ctx.fillRect(0, 0, cv.width, cv.height);
      caption(ctx, `${data.unit.name} · alfa 73 px normalizado (exibido 3×) · esquerda: sprite original · direita: 3D`, 12, 22, 16);
      let ci = 0;
      for (const d of ["s", "se"]) { const bx = 10 + ci * 515; tile(ctx, imgs.bgs.solo, bx, 34, 505, 316); draw(ctx, imgs.refs[d], 219, bx + 130, 340, false, 1); draw(ctx, imgs.shots[d], 219, bx + 370, 340, true, 1); caption(ctx, d.toUpperCase(), bx + 6, 52, 14); ci++; }
      result.pair = cv.toDataURL("image/png");
    }
    return result;
  }, data);
  for (const [k, v] of Object.entries(sheets)) { const f = `${out}/sprite-x-3d-${u.id}-${k}.png`; writeFileSync(f, Buffer.from(v.split(",")[1], "base64")); files.push(f); }
}
await browser.close();
console.log(files.join("\n"));
