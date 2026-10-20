// Gate de PERFORMANCE: mede no navegador (desktop e proxy mobile) e compara com golden-scene/performance-budget.json.
// Uso: pnpm perf   (sobe o preview sozinho se BASE_URL não estiver definido)
// Honestidade: em sandbox sem GPU o Chromium usa SwiftShader (render por CPU) → fps/frame time são PESSIMISTAS e viram AVISO;
// draw calls, triângulos, texturas, carga e bundle são confiáveis e BLOQUEIAM. Prova real de fps: ?perf=1 num aparelho.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const budget = JSON.parse(readFileSync("golden-scene/performance-budget.json", "utf8"));
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const sampleS = Number(process.env.PERF_SECONDS ?? 15);
let server = null;

async function up(url) { for (let i = 0; i < 120; i++) { try { const r = await fetch(url); if (r.ok) return; } catch {} await new Promise((r) => setTimeout(r, 1000)); } throw new Error("preview não subiu"); }
if (!process.env.BASE_URL) { server = spawn("pnpm", ["preview"], { stdio: "ignore", shell: process.platform === "win32" }); await up(base); }

function bundleGzipKb() {
  let total = 0;
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(js|css|html)$/.test(f)) total += gzipSync(readFileSync(p)).length; } };
  try { walk("dist"); } catch { return null; }
  return Math.round(total / 1024);
}

const profiles = [
  { name: "desktop", b: budget.desktop, ctx: { viewport: { width: 1440, height: 900 } }, cpu: 1 },
  { name: "mobileProxy", b: budget.mobileProxy, ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, cpu: 4 },
];
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report = { budget: "golden-scene/performance-budget.json", sampleSeconds: sampleS, bundleGzipKb: bundleGzipKb(), profiles: {}, fails: [], warns: [] };
if (report.bundleGzipKb !== null && report.bundleGzipKb > budget.bundleGzipMaxKb) report.fails.push(`bundle ${report.bundleGzipKb} KB gzip > ${budget.bundleGzipMaxKb}`);
for (const p of profiles) {
  const ctx = await browser.newContext(p.ctx);
  const page = await ctx.newPage();
  if (p.cpu > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu }); }
  await page.goto(`${base}/?perf=1&mute&seed=1&autoplay=${process.env.PERF_POLICY ?? "greedy"}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.__game.perf.reset());
  await page.waitForTimeout(sampleS * 1000);
  const m = (await page.evaluate(() => window.__game.getMetrics())).perf;
  await page.screenshot({ path: `reports/perf-${p.name}.png` });
  report.profiles[p.name] = m;
  const fpsList = m.softwareRenderer ? report.warns : report.fails;
  if (m.fpsP50 < p.b.fpsP50Min) fpsList.push(`${p.name}: fps p50 ${m.fpsP50} < ${p.b.fpsP50Min}${m.softwareRenderer ? " (render por CPU: só aviso)" : ""}`);
  if (m.frameTimeP95Ms > p.b.frameTimeP95MaxMs) fpsList.push(`${p.name}: frame time p95 ${m.frameTimeP95Ms} ms > ${p.b.frameTimeP95MaxMs}`);
  if (m.frameTimeP99Ms > p.b.frameTimeP99MaxMs) fpsList.push(`${p.name}: frame time p99 ${m.frameTimeP99Ms} ms > ${p.b.frameTimeP99MaxMs}`);
  if (m.drawCalls > p.b.drawCallsMax) report.fails.push(`${p.name}: draw calls ${m.drawCalls} > ${p.b.drawCallsMax}`);
  if (m.triangles > p.b.trianglesMax) report.fails.push(`${p.name}: triângulos ${m.triangles} > ${p.b.trianglesMax}`);
  if (m.textures > p.b.texturesMax) report.fails.push(`${p.name}: texturas ${m.textures} > ${p.b.texturesMax}`);
  if (m.loadTimeMs !== null && m.loadTimeMs > p.b.loadTimeMaxMs) report.fails.push(`${p.name}: carga ${m.loadTimeMs} ms > ${p.b.loadTimeMaxMs}`);
  await ctx.close();
}
await browser.close();
server?.kill();
mkdirSync("reports", { recursive: true });
writeFileSync("reports/perf.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.fails.length ? 1 : 0);
