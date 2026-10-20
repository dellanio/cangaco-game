// Captura de prova em runtime da demo Meshy (Playwright, navegador real). Uso: node scripts/meshy-capture.mjs [outDir]
// Render por software (SwiftShader) no sandbox: as métricas de fps NÃO representam GPU real.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const OUT = process.argv[2] ?? "../80-assets-meshy/serf/20-demo";
const URL = process.env.DEMO_URL ?? "http://127.0.0.1:5199/meshy-demo.html";
fs.mkdirSync(OUT, { recursive: true });
const args = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ args });
const consoleLog = [];
const hook = (p, tag) => { p.on("console", (m) => consoleLog.push(`[${tag}] ${m.type()}: ${m.text()}`)); p.on("pageerror", (e) => consoleLog.push(`[${tag}] pageerror: ${e}`)); p.on("requestfailed", (r) => consoleLog.push(`[${tag}] requestfailed: ${r.url()}`)); };
const open = async (ctx, tag, query = "") => {
  const p = await ctx.newPage(); hook(p, tag);
  await p.goto(`${URL}${query}`);
  await p.waitForFunction(() => window.__demo?.ready?.(), null, { timeout: 120000 });
  return p;
};
const D = (p, fn, arg) => p.evaluate(fn, arg);
const runtime = { generatedAt: new Date().toISOString(), renderer: "SwiftShader (software) via Chromium headless — fps/p95 NÃO são de GPU real" };

// ---------- desktop 1920x1080 ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const p = await open(ctx, "desktop");
  runtime.model = await D(p, () => window.__demo.model());
  runtime.clipsInfo = await D(p, () => window.__demo.clips());
  runtime.initialClips = await D(p, () => window.__demo.current());
  // métrica com o loop rodando (câmera do jogo)
  await D(p, () => window.__demo.resetFrames());
  await p.waitForTimeout(20000);
  runtime.fpsDesktop = await D(p, () => window.__demo.fps());
  runtime.statsGameCamera = await D(p, () => window.__demo.info());
  runtime.circlePositionsAfterRun = await D(p, () => [0, 1, 2, 3].map((i) => window.__demo.serfPos(i)));
  // prints (loop pausado, render sob demanda)
  await D(p, () => { window.__demo.pause(true); window.__demo.select(4); });
  const shot = async (name, prep, arg) => { await D(p, prep, arg); await p.waitForTimeout(150); await D(p, () => window.__demo.renderOnce()); await p.screenshot({ path: path.join(OUT, name), timeout: 180000 }); };
  await shot("desktop-1920x1080-camera-jogo.png", () => { window.__demo.setView("game"); window.__demo.seek(0.35); });
  runtime.statsDesktopFrame = await D(p, () => window.__demo.info());
  await shot("desktop-close.png", () => { window.__demo.setView("close"); window.__demo.seek(0.35); });
  runtime.bboxSerfClose = await D(p, () => window.__demo.serfBox(4));
  runtime.bboxSerfsAll = await D(p, () => [0, 1, 2, 3, 4].map((i) => window.__demo.serfBox(i)));
  // clips tocados
  const played = {};
  for (const m of ["idle", "walk", "run", "bind", "mixed"]) { await D(p, (m) => window.__demo.setClipMode(m), m); played[m] = await D(p, () => window.__demo.current()); }
  runtime.clipsPlayed = played;
  // tone mapping x luz (mesma câmera do jogo), para escolha do padrão
  await D(p, () => { window.__demo.setClipMode("mixed"); window.__demo.setView("close"); });
  for (const t of ["none", "aces", "neutral"]) await shot(`tone-${t}-close.png`, (t) => { window.__demo.applyTone(t); window.__demo.seek(0.35); }, t);
  await D(p, () => window.__demo.applyTone("none"));
  // rig: esqueleto + deformação do clip de andar
  await D(p, () => { window.__demo.setClipMode("walk"); window.__demo.setSkeleton(true); window.__demo.setView("close"); });
  await shot("rig-prova.png", () => window.__demo.seek(0.2));
  const frames = [];
  for (const [name, t] of [["rig-andar-t0.png", 0.0], ["rig-andar-t1.png", 0.27], ["rig-andar-t2.png", 0.53]]) {
    await shot(name, (t) => window.__demo.seek(t), t);
    frames.push({ file: name, t, LeftHand: await D(p, () => window.__demo.boneY(4, "LeftHand")), RightHand: await D(p, () => window.__demo.boneY(4, "RightHand")), LeftFoot: await D(p, () => window.__demo.boneY(4, "LeftFoot")), RightFoot: await D(p, () => window.__demo.boneY(4, "RightFoot")), Head: await D(p, () => window.__demo.boneY(4, "Head")), box: await D(p, () => window.__demo.serfBox(4)) });
  }
  runtime.deformacao = frames;
  await D(p, () => window.__demo.setSkeleton(false));
  // comparação fonte x GLB (viewport 440x1030, mesmo enquadramento do crop da fonte)
  await p.setViewportSize({ width: 440, height: 1030 });
  await p.goto(`${URL}?bare`);
  await p.waitForFunction(() => window.__demo?.ready?.(), null, { timeout: 120000 });
  await D(p, () => { window.__demo.pause(true); window.__demo.setView("front"); });
  await p.waitForTimeout(300);
  for (const [name, mode] of [["_glb-frente-idle.png", "idle"], ["_glb-frente-tpose.png", "bind"]]) { await D(p, (m) => { window.__demo.setClipMode(m); window.__demo.seek(0); window.__demo.renderOnce(); }, mode); await p.screenshot({ path: path.join(OUT, name), timeout: 180000 }); }
  await ctx.close();
}

// ---------- mobile 390x844 ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await open(ctx, "mobile");
  await D(p, () => { window.__demo.pause(true); window.__demo.select(4); });
  const shot = async (name, prep, arg) => { await D(p, prep, arg); await p.waitForTimeout(150); await D(p, () => window.__demo.renderOnce()); await p.screenshot({ path: path.join(OUT, name), timeout: 180000 }); };
  await shot("mobile-390x844-camera-jogo.png", () => { window.__demo.setView("game"); window.__demo.seek(0.35); });
  runtime.statsMobileFrame = await D(p, () => window.__demo.info());
  await shot("mobile-close.png", () => { window.__demo.setView("close"); window.__demo.seek(0.35); });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, "runtime.json"), JSON.stringify(runtime, null, 2));
fs.writeFileSync(path.join(OUT, "console.log"), consoleLog.join("\n") + "\n");
console.log("ok", OUT, "console lines:", consoleLog.length, "errors:", consoleLog.filter((l) => /error|requestfailed/i.test(l)).length);
