// Prova objetiva de que poeira de passo e flash de golpe aparecem em pixels (B12): captura um frame DENTRO do efeito e outro logo depois
// (efeito expirado, mesma pose/posição por timeScale 0) e mede a diferença de pixels na região do efeito. Sem julgamento "de olho".
// Uso: OUT=../40-verificacao/evidencias/gate-slice-r2/vfx node scripts/verify-vfx-frames.mjs   (preview em :4173)
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const out = process.env.OUT ?? "../40-verificacao/evidencias/gate-slice-r2/vfx";
mkdirSync(out, { recursive: true });
const T = { desktop: { width: 1280, height: 720, mobile: false }, mobile: { width: 390, height: 844, mobile: true } };
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const cmp = await (await browser.newContext()).newPage();
await cmp.goto("about:blank");
const diff = (a, b, rect) => cmp.evaluate(async ({ a, b, rect }) => {
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
  const [A, B] = [await load(a), await load(b)];
  const c = document.createElement("canvas"); c.width = A.width; c.height = A.height; const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, A.width, A.height).data; x.clearRect(0, 0, c.width, c.height); x.drawImage(B, 0, 0); const db = x.getImageData(0, 0, A.width, A.height).data;
  const k = A.width / rect.vw; let n = 0, sum = 0, max = 0, total = 0;
  for (let y = Math.max(0, Math.floor(rect.y * k)); y < Math.min(A.height, Math.ceil((rect.y + rect.h) * k)); y++) for (let xx = Math.max(0, Math.floor(rect.x * k)); xx < Math.min(A.width, Math.ceil((rect.x + rect.w) * k)); xx++) {
    const o = (y * A.width + xx) * 4; const d = Math.abs(da[o] - db[o]) + Math.abs(da[o + 1] - db[o + 1]) + Math.abs(da[o + 2] - db[o + 2]); total++;
    if (d > 12) { n++; sum += d; max = Math.max(max, d); }
  }
  return { changedPixels: n, regionPixels: total, meanChange: n ? +(sum / n / 3).toFixed(1) : 0, maxChange: max };
}, { a: a.toString("base64"), b: b.toString("base64"), rect });

const report = { note: "frame dentro do efeito vs frame com o efeito expirado; mesma cena congelada (timeScale 0); limiar de mudança de pixel: soma RGB > 12", cases: [] };
for (const [target, c] of Object.entries(T)) {
  const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: 1, isMobile: c.mobile, hasTouch: c.mobile });
  const page = await ctx.newPage();
  await page.goto(`${base}/?seed=1&mute&target=${target}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  const box = (kind, w, h, yOff) => page.evaluate(([k, w, h, yOff]) => { const e = window.__game.getEntities().find((q) => q.kind === k); const p = window.__game.player.worldToScreen(e.pos.x, 0, e.pos.z); return { x: p.x - w / 2, y: p.y - yOff, w, h, vw: innerWidth }; }, [kind, w, h, yOff]);

  // --- poeira: ordem de marcha real, congela no primeiro frame com poeira ativa
  await page.evaluate(() => window.__game.simulation.dispatch({ type: "move", unit: "player-1", tile: [8, 3], meaningful: false }));
  await page.waitForFunction(() => window.__game.presentation().fx.dustActive > 0, null, { polling: "raf", timeout: 30_000 });
  await page.evaluate(() => { window.__game.simulation.setTimeScale(0); return window.__game.frame.freeze(); });
  const dustPres = await page.evaluate(() => window.__game.presentation().fx);
  const dustRect = await box("axe_fighter", 150, 22, -4); // faixa de chão logo abaixo dos pés (±0,5 tile); a poeira nasce ±0,25 tile do pé
  const withDust = await page.screenshot({ timeout: 120_000 });
  // expira: retoma só a apresentação (sim parada) até a poeira acabar, congela de novo
  await page.evaluate(() => window.__game.frame.resume());
  await page.waitForFunction(() => window.__game.presentation().fx.dustActive === 0, null, { polling: "raf", timeout: 30_000 });
  await page.evaluate(() => window.__game.frame.freeze());
  const noDust = await page.screenshot({ timeout: 120_000 });
  writeFileSync(`${out}/${target}-poeira-com.png`, withDust); writeFileSync(`${out}/${target}-poeira-sem.png`, noDust);
  report.cases.push({ target, effect: "poeira", state: dustPres, region: dustRect, ...(await diff(withDust, noDust, dustRect)) });

  // --- flash: avança a sim até o primeiro acerto, renderiza um frame (flash visível) e outro depois que expira
  await page.evaluate(() => window.__game.frame.resume());
  const hit = await page.evaluate(async () => {
    const g = window.__game; g.simulation.dispatch({ type: "restart", meaningful: false }); g.simulation.dispatch({ type: "attack", unit: "player-1", target: "enemy-1", meaningful: false });
    await g.frame.freeze(); // consome reset/spawn/order antes do acerto (a apresentação é recriada no reset)
    for (let i = 0; i < 6000; i++) {
      g.simulation.advance(1 / 60);
      const h = g.events(300).filter((e) => e.type === "hit");
      if (h.length) { await g.frame.freeze(); return { ticks: i + 1, simT: g.getState().time, target: h[h.length - 1].id }; } // freeze no mesmo turno: o frame renderizado consome o hit
    }
    return null;
  });
  // o evento "hit" ainda não foi consumido pela apresentação se o freeze vier no MESMO turno do advance; por isso o hit é achado e o freeze é pedido já em seguida (flash dura ≥ 1 frame)
  if (!hit) throw new Error("sem acerto");
  const flashPres = await page.evaluate(() => window.__game.presentation());
  const who = flashPres.views.find((v) => v.flashVisible);
  const kind = who?.kind ?? "rebel";
  const flashRect = await box(kind, 90, 110, 120);
  const withFlash = await page.screenshot({ timeout: 120_000 });
  await page.evaluate(() => window.__game.frame.resume());
  await page.waitForFunction(() => window.__game.presentation().views.every((v) => !v.flashVisible), null, { polling: "raf", timeout: 30_000 });
  await page.evaluate(() => window.__game.frame.freeze());
  const noFlash = await page.screenshot({ timeout: 120_000 });
  writeFileSync(`${out}/${target}-flash-com.png`, withFlash); writeFileSync(`${out}/${target}-flash-sem.png`, noFlash);
  report.cases.push({ target, effect: "flash", hit, flashedView: who?.instance ?? null, region: flashRect, ...(await diff(withFlash, noFlash, flashRect)) });
  await ctx.close();
}
await browser.close();
writeFileSync(`${out}/vfx-pixels.json`, JSON.stringify(report, null, 2));
console.log(report.cases.map((c) => `${c.target}/${c.effect}: ${c.changedPixels}/${c.regionPixels} px mudaram (média ${c.meanChange}, máx ${c.maxChange})`).join("\n"));
