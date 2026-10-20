// Orçamento de cena (draw calls e triângulos de um frame completo, incluindo passe de sombra) por alvo. Uso: node scripts/budget.mjs (preview em :4173)
import { chromium } from "@playwright/test";
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const out = {};
for (const [t, c, lim] of [["desktop", { width: 1280, height: 720 }, { draws: 80, tris: 40000 }], ["mobile", { width: 390, height: 844 }, { draws: 55, tris: 25000 }]]) {
  const ctx = await browser.newContext({ viewport: c, deviceScaleFactor: t === "mobile" ? 2 : 1, isMobile: t === "mobile", hasTouch: t === "mobile" });
  const page = await ctx.newPage();
  await page.goto(`${base}/?seed=1&mute&target=${t}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  const m = await page.evaluate(() => window.__game.getMetrics().perf);
  out[t] = { limits: lim, perf: m };
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 1));
