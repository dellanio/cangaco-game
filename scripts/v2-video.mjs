// WebM curto marcha → ataque → queda (V2-REF, C06). Uso: node scripts/v2-video.mjs <pasta> [seed] [alvo]  (preview em :4173)
// Semente em que a Cabra perde (1978/1987 com a política march-contact) → queda e assentamento reais, sem encenação; amostras de estado por tempo de PAREDE e da sim.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, renameSync, readdirSync } from "node:fs";

const OUT = process.argv[2] ?? "../40-verificacao/evidencias/v2-ref/video";
const seed = process.argv[3] ?? "1978";
const target = process.argv[4] ?? "desktop";
const size = target === "mobile" ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: `${OUT}/tmp-${target}`, size }, hasTouch: target === "mobile", isMobile: target === "mobile" });
const page = await ctx.newPage();
await page.goto(`${base}/?seed=${seed}&mute&autoplay=march-contact`);
await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
const t0 = Date.now();
const samples = [];
let settledAt = null;
for (let i = 0; i < 600; i++) {
  const s = await page.evaluate(() => {
    const g = window.__game, ents = g.getEntities();
    return { sim: g.getState?.().time ?? null, status: g.player.hud().status, ents: ents.map((e) => ({ k: e.kind, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), hp: e.hp, anim: g.anim?.(e.id) ?? "" })), pres: g.presentation?.().views.map((v) => ({ k: v.kind, dead: v.dead, deadT: v.deadT, anim: v.anim, settled: v.settled })) };
  });
  samples.push({ wallMs: Date.now() - t0, ...s });
  if (s.pres?.some((v) => v.k === "axe_fighter" && v.settled) && settledAt === null) settledAt = i;
  if (settledAt !== null && i > settledAt + 12) break;
  await page.waitForTimeout(150);
}
const fps = await page.evaluate(() => window.__game.getMetrics().perf);
await ctx.close();
const vdir = `${OUT}/tmp-${target}`;
const f = readdirSync(vdir).find((n) => n.endsWith(".webm"));
renameSync(`${vdir}/${f}`, `${OUT}/${target}-marcha-ataque-queda-seed${seed}.webm`);
writeFileSync(`${OUT}/${target}-marcha-ataque-queda-seed${seed}.json`, JSON.stringify({ seed, target, perf: fps, amostras: samples.length, durMs: Date.now() - t0, samples }, null, 1));
await browser.close();
console.log("ok", samples.length, "amostras", `${Date.now() - t0} ms`, "fpsP50", fps.fpsP50, fps.softwareRenderer ? "(SwiftShader)" : "");
