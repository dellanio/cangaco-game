// Folha de diagnóstico V2 (lab, fundo transparente): várias câmeras/poses numa só sessão. Uso: node scripts/v2-sheet.mjs <pasta> <json de itens>
// item: { name, q (query), pose?: "anim:t" }  → <pasta>/<name>.png (RGBA, canvas inteiro)
import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
const [outDir, itemsJson, w = "800", h = "800", dpr = "2"] = process.argv.slice(2);
const items = JSON.parse(itemsJson);
mkdirSync(outDir, { recursive: true });
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const it of items) {
  const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(`${base}/?lab=axe_fighter&mute&${it.q}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  if (it.pose) { const [a, t] = it.pose.split(":"); await page.evaluate(([a, t]) => window.__lab.pose(a, +t), [a, t]); }
  await page.waitForTimeout(900);
  const data = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
  writeFileSync(`${outDir}/${it.name}.png`, Buffer.from(data.split(",")[1], "base64"));
  await ctx.close();
}
await browser.close();
console.log("ok", items.length);
