// V2-REF C2 / C06: WebM marcha → ataque → queda → assentamento (HP-C). Uso: node scripts/v2c2-video.mjs <pasta> <normal|novfx|reduced> [seed] [desktop|mobile]
// O vídeo começa no instante em que o contexto é criado (t=0 do arquivo); cada amostra do JSON traz `videoMs` = ms desde esse instante (offset registrado),
// estado da sim (`sim`), relógio de apresentação (`pres.time`), animação por unidade e a morte. A captura termina 1,5 s depois de a Cabra assentar: o JSON cobre exatamente o vídeo.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, renameSync, readdirSync } from "node:fs";

const [OUT = "../40-verificacao/evidencias/v2-ref-c2/video", variant = "normal", seed = "1978", target = "desktop"] = process.argv.slice(2);
const size = target === "mobile" ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const tmp = `${OUT}/tmp-${target}-${variant}`;
const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: tmp, size }, hasTouch: target === "mobile", isMobile: target === "mobile", reducedMotion: variant === "reduced" ? "reduce" : "no-preference" });
const T0 = Date.now();            // ≈ início do vídeo (o contexto grava desde a criação da página)
const page = await ctx.newPage();
await page.goto(`${base}/?seed=${seed}&mute${variant === "novfx" ? "&vfx=0" : ""}`);
await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
// política march-contact SEM reinício automático: seleciona a Cabra e ordena o ataque (comandos reais da sim); o reinício do autoplay apagaria o cadáver antes de assentar
await page.waitForTimeout(800);
await page.evaluate(() => { const g = window.__game.simulation; g.dispatch({ type: "select", unit: "player-1", meaningful: false }); g.dispatch({ type: "attack", unit: "player-1", target: "enemy-1" }); });
const loadedAt = Date.now() - T0;
const samples = [];
let settledAt = null, settledSample = null;
for (let i = 0; i < 900; i++) {
  const s = await page.evaluate(() => {
    const g = window.__game, ents = g.getEntities(), p = g.presentation();
    return { sim: g.getState?.().time ?? null, status: g.player.hud().status, presT: p.time, reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      ents: ents.map((e) => ({ k: e.kind, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), hp: e.hp, anim: g.anim?.(e.id) ?? "" })),
      views: p.views.map((v) => ({ k: v.kind, anim: v.anim, dead: v.dead, deadT: v.deadT, settled: v.settled })), fx: p.fx };
  });
  samples.push({ videoMs: Date.now() - T0, ...s });
  if (s.views.some((v) => v.k === "axe_fighter" && v.settled) && settledAt === null) { settledAt = i; settledSample = samples.length - 1; }
  if (settledAt !== null && Date.now() - T0 - samples[settledSample].videoMs > 1500) break;
  await page.waitForTimeout(120);
}
const perf = await page.evaluate(() => window.__game.getMetrics().perf);
const sprites = await page.evaluate(() => window.__sprites);
await ctx.close();
const f = readdirSync(tmp).find((n) => n.endsWith(".webm"));
const name = `${target}-${variant}-seed${seed}`;
renameSync(`${tmp}/${f}`, `${OUT}/${name}.webm`);
const durMs = Date.now() - T0;
writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ seed, target, variant, politica: "march-contact manual (select + attack, sem autoplay/reinício)", durMsAproxVideo: durMs, loadedAtMs: loadedAt, amostras: samples.length, assentouNaAmostra: settledSample,
  nota: "videoMs = ms desde a criação do contexto (início do arquivo ±300 ms). Sim/apresentação medidas na página; SwiftShader (CPU) → fps baixo, sem certificar fluidez de aparelho.", perf, sprites, samples }, null, 1));
console.log("ok", name, samples.length, "amostras", `${durMs} ms`, "assentou", settledSample, "fpsP50", perf.fpsP50);
await browser.close();
