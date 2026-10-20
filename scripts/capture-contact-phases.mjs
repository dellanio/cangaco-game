// Três fases reais do golpe no contato (R1-12 / contrato §3.5): antecipação, impacto e recuperação, nos dois alvos, presets iso e pianco34.
// A simulação é conduzida por `advance` com timeScale 0 (o loop não anda sozinho), então cada print é um estado lógico exato:
// atacar → avançar até o primeiro "swing" → avançar até actT alvo → renderizar UM frame e fotografar. Registra estado real e timestamps de parede.
// Uso: OUT=../40-verificacao/evidencias/gate-slice-r2/contato node scripts/capture-contact-phases.mjs   (preview em :4173)
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const out = process.env.OUT ?? "../40-verificacao/evidencias/gate-slice-r2/contato";
mkdirSync(out, { recursive: true });
// cadência 0,3 s: antecipação 0–20% (0–60 ms), golpe 20–45%, retorno 45–100%
const PHASES = [["antecipacao", 0.03], ["impacto", 0.09], ["recuperacao", 0.21]];
const T = { desktop: { width: 1280, height: 720, mobile: false }, mobile: { width: 390, height: 844, mobile: true } };
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report = { note: "estado lógico controlado por advance(); sem sleeps; wall = relógio real do Node", shots: [] };
for (const [target, c] of Object.entries(T)) for (const preset of ["iso", "pianco34"]) {
  const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: c.mobile ? 2 : 1, isMobile: c.mobile, hasTouch: c.mobile });
  const page = await ctx.newPage();
  await page.goto(`${base}/?seed=1&mute&target=${target}&cam=${preset === "pianco34" ? "34" : "iso"}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.evaluate(() => { window.__game.simulation.setTimeScale(0); });
  // ordem de ataque e marcha até o primeiro golpe (passos de 1/60 s, sem tempo nominal)
  const reached = await page.evaluate(() => {
    const g = window.__game;
    g.simulation.dispatch({ type: "restart", meaningful: false });
    g.simulation.dispatch({ type: "attack", unit: "player-1", target: "enemy-1", meaningful: false });
    for (let i = 0; i < 3000; i++) { g.simulation.advance(1 / 60); if (g.events(200).some((e) => e.type === "swing")) return { ticks: i + 1, simT: g.getState().time }; }
    return null;
  });
  if (!reached) throw new Error("nenhum swing");
  let elapsed = 0; // tempo de simulação desde o swing
  for (const [name, actT] of PHASES) {
    const steps = Math.round((actT - elapsed) * 60);
    const st = await page.evaluate(async (n) => {
      const g = window.__game;
      for (let i = 0; i < n; i++) g.simulation.advance(1 / 60);
      await g.frame.freeze(); // renderiza um frame com o estado exato e congela
      const p = g.presentation();
      const swings = g.events(200).filter((e) => e.type === "swing").map((e) => ({ id: e.id, t: Math.round(e.t * 1000) / 1000 }));
      return { simTime: g.getState().time, anims: p.views.map((v) => [v.instance, v.anim]), swings: swings.slice(-3) };
    }, steps);
    elapsed += steps / 60;
    const file = `${out}/${target}-${preset}-${name}.png`;
    const wall0 = Date.now();
    await page.screenshot({ path: file, timeout: 120_000 });
    report.shots.push({ target, preset, phase: name, actTSinceSwingS: +elapsed.toFixed(3), wallShotMs: Date.now() - wall0, state: st, file });
    await page.evaluate(() => { window.__game.frame.resume(); window.__game.simulation.setTimeScale(0); });
  }
  await ctx.close();
}
await browser.close();
writeFileSync(`${out}/contato.json`, JSON.stringify(report, null, 2));
console.log(report.shots.map((s) => `${s.target}/${s.preset}/${s.phase} actT=${s.actTSinceSwingS} sim=${s.state.simTime} ${JSON.stringify(s.state.anims)}`).join("\n"));
