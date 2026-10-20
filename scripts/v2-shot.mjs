// Captura de diagnóstico V2: lab (fundo transparente) ou jogo. Uso: node scripts/v2-shot.mjs <saida.png> "<query>" [w] [h] [dpr] [pose:t]
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
const [out, query, w = "1280", h = "720", dpr = "1", pose = ""] = process.argv.slice(2);
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") console.log("console.error:", m.text()); });
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(`${base}/?${query}`);
await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
if (pose) { const [a, t] = pose.split(":"); await page.evaluate(([a, t]) => window.__lab?.pose(a, +t), [a, t]); }
await page.waitForTimeout(1200);
if (query.includes("lab=")) {
  await page.evaluate(() => window.__game.frame?.freeze?.());
  const data = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
  writeFileSync(out, Buffer.from(data.split(",")[1], "base64"));
} else await page.screenshot({ path: out });
await browser.close();
console.log("ok", out);
