// Captura de vídeo R2 (T3): o vídeo roda SOZINHO, sem screenshot síncrono interrompendo a captura.
// Cenário por input real (mouse no desktop, toque no mobile): seleciona → ataca → duelo em tempo real → morte → resultado → reinício → seleciona e ataca de novo.
// Linha do tempo real: um trace em requestAnimationFrame dentro da página (estado de cada frame renderizado, sem tocar o canvas) + marcas de parede do Node.
// Depois do vídeo pronto, o ffmpeg extrai frames curtos em torno de hit / poeira / resultado / reinício a partir dos timestamps reais do trace.
// Uso: OUT=../40-verificacao/evidencias/gate-slice-r2/video node scripts/capture-r2.mjs   (preview em :4173)
// SwiftShader (CPU) não certifica fluidez em GPU final.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, writeFileSync, rmSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const out = process.env.OUT ?? "../40-verificacao/evidencias/gate-slice-r2/video";
const seed = Number(process.env.SEED ?? 7);
mkdirSync(out, { recursive: true });
const targets = (process.env.VIDEO_TARGETS ?? "desktop,mobile").split(",");
const cfg = { desktop: { width: 1280, height: 720, mobile: false }, mobile: { width: 390, height: 844, mobile: true } };

const initTrace = () => {
  const trace = [];
  window.__trace = trace;
  const tick = (t) => {
    const g = window.__game;
    if (g?.presentation) {
      const p = g.presentation();
      trace.push({ t: Math.round(t * 10) / 10, wall: Math.round(performance.timeOrigin + t), epoch: p.epoch, status: g.getState().status, simT: g.getState().time, ptime: p.time,
        views: p.views.map((v) => ({ i: v.instance, dead: v.dead, deadT: v.deadT, settled: v.settled, flash: v.flashVisible, anim: v.anim, ring: v.ringVisible, pick: v.pickable })), dust: p.fx.dustActive, marker: p.fx.markersActive, dustSpawned: p.fx.dustSpawned, flashes: p.fx.flashesStarted });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report = { base, seed, note: "Tempos de vídeo = (wall do frame − wall de criação da página); incerteza ≈ ±0,3 s (início da gravação do Playwright). SwiftShader/CPU.", targets: {} };

for (const t of targets) {
  const c = cfg[t];
  const dir = `${out}/_raw-${t}`;
  rmSync(dir, { recursive: true, force: true });
  const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: c.mobile ? 2 : 1, isMobile: c.mobile, hasTouch: c.mobile, recordVideo: { dir, size: { width: c.width, height: c.height } } });
  const page = await ctx.newPage();
  const tPage = Date.now();
  await page.addInitScript(initTrace);
  const marks = [];
  const mark = (name, extra = {}) => marks.push({ name, wall: Date.now(), sinceStartS: +((Date.now() - tPage) / 1000).toFixed(2), ...extra });
  await page.goto(`${base}/?seed=${seed}&mute&target=${t}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.waitForTimeout(1200); mark("pronto");
  const chest = (kind) => page.evaluate((k) => { const e = window.__game.getEntities().find((q) => q.kind === k); const p = window.__game.player.worldToScreen(e.pos.x, 1.0, e.pos.z); return { x: p.x, y: p.y }; }, kind);
  const act = async (kind, button) => { const p = await chest(kind); if (c.mobile) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y, { button }); };
  const over = () => page.evaluate(() => /won|lost/.test(window.__game.getState().status));
  const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };

  for (let ciclo = 1; ciclo <= 2; ciclo++) {
    await act("axe_fighter", "left"); mark(`ciclo${ciclo}:seleciona`);
    await page.waitForTimeout(700);
    await act("rebel", "right"); mark(`ciclo${ciclo}:ordem-de-ataque`);
    if (ciclo === 1) {
      const done = await waitFor(over, 60_000); mark(`ciclo1:${done ? "duelo-terminou" : "TIMEOUT-duelo"}`);
      await waitFor(() => page.evaluate(() => window.__game.presentation().views.some((v) => v.settled)), 10_000); mark("ciclo1:queda-assentada");
      await page.waitForTimeout(1500); mark("ciclo1:resultado-visivel");
      if (c.mobile) await page.getByTestId("btn-restart").tap(); else await page.getByTestId("btn-restart").click();
      mark("ciclo1:reinicio");
      await waitFor(() => page.evaluate(() => window.__game.presentation().views.every((v) => !v.dead && v.pickable)), 10_000); mark("ciclo1:apresentacao-recriada");
      await page.waitForTimeout(1000);
    } else {
      await page.waitForTimeout(3000); mark("ciclo2:duelo-em-curso");
    }
  }
  const trace = await page.evaluate(() => window.__trace);
  await ctx.close(); // fecha o vídeo
  const f = readdirSync(dir).find((n) => n.endsWith(".webm"));
  const video = `${out}/${t}-duelo-reinicio.webm`;
  renameSync(`${dir}/${f}`, video);
  rmSync(dir, { recursive: true, force: true });
  const dur = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).toString().trim();

  // linhas do tempo reais a partir do trace (tempo de vídeo = wall do frame − wall da página)
  const vt = (fr) => +((fr.wall - tPage) / 1000).toFixed(2);
  const firstWhere = (fn) => trace.find(fn);
  const flashFrames = trace.filter((fr) => fr.views.some((v) => v.flash));
  const dustFrames = trace.filter((fr) => fr.dust > 0);
  const hitFrame = flashFrames[0], dustFrame = dustFrames[0];
  const deadFrame = firstWhere((fr) => fr.views.some((v) => v.dead));
  const settledFrame = firstWhere((fr) => fr.views.some((v) => v.settled));
  const restartFrame = trace.find((fr, i) => i > 0 && fr.epoch > trace[i - 1].epoch && trace.slice(0, i).some((q) => q.views.some((v) => v.dead)));
  const markerFrame = firstWhere((fr) => fr.marker > 0);
  const fps = trace.length > 1 ? +(((trace.length - 1) * 1000) / (trace[trace.length - 1].t - trace[0].t)).toFixed(1) : 0;
  const frames = [];
  const grab = (label, fr, spanS = 0.4) => {
    if (!fr) { frames.push({ label, error: "evento não observado no trace" }); return; }
    const t0 = Math.max(0, vt(fr) - 0.12);
    const dirF = `${out}/frames-${t}-${label}`;
    rmSync(dirF, { recursive: true, force: true }); mkdirSync(dirF, { recursive: true });
    // 12 fps de extração dentro da janela [t0, t0+span] + folha de contato
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(t0), "-t", String(spanS), "-i", video, "-vf", "fps=25", `${dirF}/f%02d.png`]);
    const files = readdirSync(dirF).filter((n) => n.endsWith(".png"));
    if (files.length) execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "25", "-i", `${dirF}/f%02d.png`, "-vf", `tile=${Math.min(files.length, 5)}x${Math.ceil(files.length / 5)}`, "-frames:v", "1", `${out}/sheet-${t}-${label}.png`]);
    frames.push({ label, eventVideoTimeS: vt(fr), extractedWindowS: [+t0.toFixed(2), +(t0 + spanS).toFixed(2)], frames: files.length, sheet: `sheet-${t}-${label}.png`, traceFrame: fr });
  };
  grab("flash-de-golpe", hitFrame, 0.36);
  grab("poeira-de-passo", dustFrame, 0.4);
  grab("marcador-de-destino", markerFrame, 0.4);
  grab("queda", deadFrame, 0.8);
  grab("resultado-assentado", settledFrame, 0.3);
  grab("reinicio", restartFrame, 0.5);
  report.targets[t] = {
    video, durationS: +dur.toFixed(2), renderedFramesTraced: trace.length, rafFps: fps,
    marks: marks.map((m) => ({ ...m, wall: undefined })), eventsVideoTimeS: {
      firstDust: dustFrame && vt(dustFrame), firstMarker: markerFrame && vt(markerFrame), firstFlash: hitFrame && vt(hitFrame), flashFrameCount: flashFrames.length,
      firstDead: deadFrame && vt(deadFrame), settled: settledFrame && vt(settledFrame), restart: restartFrame && vt(restartFrame),
    },
    frames,
  };
  writeFileSync(`${out}/trace-${t}.json`, JSON.stringify(trace));
  console.log(t, "duração", dur.toFixed(1), "s · rAF", fps, "fps ·", JSON.stringify(report.targets[t].eventsVideoTimeS));
}
await browser.close();
writeFileSync(`${out}/capture-report.json`, JSON.stringify(report, null, 2));
