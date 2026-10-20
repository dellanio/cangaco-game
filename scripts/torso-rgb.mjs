// R2-01 prova de superfície: RGB real (com luz e contorno) médio sobre os pixels que a máscara de identidade marca como torso (gibão/camisa/cinta).
// Mesma câmera/pose/orientação: render sem máscara e com máscara (?mask=1) do mesmo ator. Uso: OUT=<dir> LABEL=<rótulo> node scripts/torso-rgb.mjs  (preview em :4173)
import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const out = process.env.OUT ?? "../40-verificacao/evidencias/gate-slice-r3/preflight";
const label = process.env.LABEL ?? "atual";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const res = { label, note: "média RGB (0-255) do render final nos pixels de torso da máscara de identidade; luminância relativa Y=0.2126R+0.7152G+0.0722B", units: {} };
for (const u of ["axe_fighter", "rebel"]) for (const d of ["s", "se"]) {
  const grab = async (mask) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(`${base}/?lab=${u}&dir=${d}&mute&target=desktop${mask ? "&mask=1" : ""}`);
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.__game.frame.freeze());
    const url = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
    await ctx.close();
    return url;
  };
  const urls = [await grab(0), await grab(1)];
  const cmp = await browser.newContext(); const pg = await cmp.newPage(); await pg.goto("about:blank");
  const r0 = await pg.evaluate(async ([a, m]) => {
    const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const px = async (src) => { const i = await load(src); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    const A = await px(a), M = await px(m);
    let n = 0, r = 0, g = 0, b = 0, dark = 0;
    for (let i = 0; i < A.length; i += 4) {
      if (M[i + 3] < 128) continue;
      if (Math.hypot(M[i], M[i + 1] - 255, M[i + 2]) < 90) { n++; r += A[i]; g += A[i + 1]; b += A[i + 2]; const Y = 0.2126 * A[i] + 0.7152 * A[i + 1] + 0.0722 * A[i + 2]; if (Y < 45) dark++; }
    }
    return { n, r, g, b, dark };
  }, urls);
  await cmp.close();
  const { n, r, g, b, dark } = r0;
  res.units[`${u}/${d}`] = { torsoPixels: n, meanRGB: n ? [r / n, g / n, b / n].map((v) => +v.toFixed(1)) : null, fractionNearBlack: n ? +(dark / n).toFixed(3) : null };
}
await browser.close();
writeFileSync(`${out}/torso-rgb-${label}.json`, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res));
