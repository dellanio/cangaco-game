// Visual QA — camada de CÓDIGO (layout e integridade). Uso: pnpm visual  (sobe o preview se BASE_URL não existir)
// Roda os 2 alvos da Golden Scene (desktop e mobile) em todos os estados de golden-scene/visual-states.json,
// salva prints em reports/visual/ e o relatório em reports/visual-checks.json. Sai com 1 se algum check bloqueante falhar.
// Fica para os LLMs (fabrica-visual-qa): contraste de texto sobre a cena 3D, oclusão 3D, "essa sobreposição importa?".
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const cam = JSON.parse(readFileSync("golden-scene/camera.json", "utf8"));
const vs = JSON.parse(readFileSync(process.env.VISUAL_STATES ?? "golden-scene/visual-states.json", "utf8"));
// Normaliza o esquema da Golden Scene do PIANCÓ (id/actions/presets) para passos executáveis.
const unitOf = (t) => (typeof t === "string" ? t : "player-1");
const toStep = (a) => {
  if (a.type === "wait") return { wait: a.ms };
  if (a.type === "click") return { click: a.target };
  if (a.type === "tap") return { tap: a.target };
  if (a.type === "advance") return a.until ? { until: a.until, maxS: (a.maxTicks ?? 100) / 10 } : { advance: (a.ticks ?? 10) / 10 };
  if (a.type === "runToEnd") return { runToEnd: "greedy" };
  if (a.type === "dispatch") {
    if (a.command === "reset") return { dispatch: { type: "restart", meaningful: false } };
    if (a.command === "pause") return { dispatch: { type: "pause", meaningful: false } };
    if (a.command === "move") return { dispatch: { type: "move", unit: "player-1", tile: a.tile } };
    if (a.command === "attack") return { dispatch: { type: "attack", unit: "player-1", target: a.target } };
    return { dispatch: { type: a.command } };
  }
  return {};
};
const states = vs.states.map((st) => ({ name: st.name ?? st.id, modal: st.modal, steps: st.steps ?? st.actions.map(toStep) }));
const presets = vs.presets ?? ["iso"];
void unitOf;
const criticalKinds = vs.criticalKinds ?? [];
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const only = process.env.VISUAL_TARGETS ? process.env.VISUAL_TARGETS.split(",") : Object.keys(cam.targets);
let server = null;

async function up(url) { for (let i = 0; i < 120; i++) { try { const r = await fetch(url); if (r.ok) return; } catch {} await new Promise((r) => setTimeout(r, 1000)); } throw new Error("preview não subiu"); }
if (!process.env.BASE_URL) { server = spawn("pnpm", ["preview"], { stdio: "ignore", shell: process.platform === "win32" }); await up(base); }
mkdirSync("reports/visual", { recursive: true });

// --- roda dentro da página: mede layout ---
function measure({ framing, modal: modalDeclared, criticalKinds }) {
  // painel por cima de propósito: declarado no estado OU jogo fora de 'playing' (pronto, pausa, vitória, derrota)
  const modal = !!modalDeclared; // painel por cima de propósito só se o estado declarar (a faixa de resultado do PIANCÓ fica na base e é medida)
  const vw = innerWidth, vh = innerHeight;
  const parseColor = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); };
  const visible = (el) => { const s = getComputedStyle(el); if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) < 0.05) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw; };
  const opacityChain = (el) => { let o = 1; for (let e = el; e && e !== document.body; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const label = (el) => (el.dataset.testid ? `[data-testid=${el.dataset.testid}]` : el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : "")) + ` "${(el.textContent || "").trim().slice(0, 30)}"`;
  const fails = [], warns = [], overScene = [];
  const hudRects = [];
  const all = [...document.body.querySelectorAll("*")].filter((el) => el.tagName !== "CANVAS" && el.tagName !== "SCRIPT" && el.tagName !== "STYLE" && visible(el) && opacityChain(el) > 0.05);
  for (const el of all) {
    const s = getComputedStyle(el);
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const bg = parseColor(s.backgroundColor);
    const boxy = (bg && bg.a > 0.05) || s.backgroundImage !== "none" || parseFloat(s.borderTopWidth) > 0 || ownText || ["BUTTON", "IMG", "INPUT"].includes(el.tagName);
    if (boxy) { const r = el.getBoundingClientRect(); hudRects.push({ x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(vw, r.right) - Math.max(0, r.left), h: Math.min(vh, r.bottom) - Math.max(0, r.top), el: label(el) }); }
    if (!ownText) continue;
    const fs = parseFloat(s.fontSize);
    if (fs < framing.minFontPx) fails.push(`fonte ${fs}px < ${framing.minFontPx}px: ${label(el)}`);
    const clips = /(hidden|clip|scroll|auto)/.test(s.overflowX + s.overflow) || s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none";
    if (clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2)) fails.push(`texto cortado: ${label(el)} (${el.scrollWidth}×${el.scrollHeight} > ${el.clientWidth}×${el.clientHeight})`);
    const range = document.createRange(); range.selectNodeContents(el); const tr = range.getBoundingClientRect();
    if (tr.right > vw + 1 || tr.left < -1 || tr.bottom > vh + 1 || tr.top < -1) fails.push(`texto fora da tela: ${label(el)}`);
    let solid = null;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const c = parseColor(getComputedStyle(e).backgroundColor); if (c && c.a >= 0.9 && getComputedStyle(e).backgroundImage === "none") { solid = c; break; } if (e.id === "hud") break; }
    const fg = parseColor(s.color);
    if (solid && fg) {
      const blended = { r: fg.r * fg.a + solid.r * (1 - fg.a), g: fg.g * fg.a + solid.g * (1 - fg.a), b: fg.b * fg.a + solid.b * (1 - fg.a) };
      const large = fs >= 24 || (fs >= 18.66 && Number(s.fontWeight) >= 700);
      const cr = ratio(blended, solid);
      if (cr < (large ? 3 : 4.5)) fails.push(`contraste ${cr.toFixed(2)}:1 < ${large ? 3 : 4.5}:1: ${label(el)}`);
    } else overScene.push(label(el));
  }
  // grade de amostragem (8 px) para uniões de retângulos
  const STEP = 8;
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const covered = (x, y) => hudRects.some((r) => inRect(x, y, r));
  let hudCells = 0, total = 0;
  for (let y = STEP / 2; y < vh; y += STEP) for (let x = STEP / 2; x < vw; x += STEP) { total++; if (covered(x, y)) hudCells++; }
  const hudRatio = hudCells / total;
  const g = window.__game;
  const areas = g.player.keyAreas ? g.player.keyAreas() : [];
  let playCells = 0;
  for (let y = STEP / 2; y < vh; y += STEP) for (let x = STEP / 2; x < vw; x += STEP) if (areas.some((a) => inRect(x, y, a.rect)) && !covered(x, y)) playCells++;
  const gameplayRatio = playCells / total;
  if (!areas.length) warns.push("jogo sem keyAreas(): área de jogo e sobreposição não medidas");
  for (const a of modal ? [] : areas) {
    let cells = 0, hit = 0;
    for (let y = a.rect.y; y < a.rect.y + a.rect.h; y += STEP) for (let x = a.rect.x; x < a.rect.x + a.rect.w; x += STEP) { if (x < 0 || y < 0 || x > vw || y > vh) { if (a.critical) hit++; cells++; continue; } cells++; if (covered(x, y)) hit++; }
    const frac = cells ? hit / cells : 0;
    if (a.critical && frac > framing.criticalHudOverlapMaxRatio) fails.push(`área crítica "${a.name}" ${(frac * 100).toFixed(0)}% coberta pelo HUD ou fora da tela (máx ${(framing.criticalHudOverlapMaxRatio * 100).toFixed(0)}%)`);
  }
  if (!modal && areas.length && gameplayRatio < framing.gameplayMinRatio) fails.push(`área de jogo ${(gameplayRatio * 100).toFixed(0)}% da tela < ${(framing.gameplayMinRatio * 100).toFixed(0)}%`);
  if (hudRatio > framing.hudMaxRatio) fails.push(`HUD ocupa ${(hudRatio * 100).toFixed(0)}% da tela > ${(framing.hudMaxRatio * 100).toFixed(0)}%`);
  // entidades fora da tela ou sob o HUD
  for (const e of g.getEntities()) {
    const p = g.player.worldToScreen(e.pos.x, e.pos.y, e.pos.z);
    const crit = criticalKinds.includes(e.kind);
    if (modal) continue;
    if (!p.onScreen) (crit ? fails : warns).push(`entidade ${e.kind}#${e.id} fora da tela`);
    else if (covered(p.x, p.y)) (crit ? fails : warns).push(`entidade ${e.kind}#${e.id} sob o HUD`);
  }
  // safe area simulada (mobile): controles interativos não podem ficar no recorte
  const sa = framing.safeArea || { top: 0, bottom: 0 };
  if (sa.top || sa.bottom) for (const el of all.filter((e) => e.matches("button, a, input, [role=button]"))) { const r = el.getBoundingClientRect(); if (r.top < sa.top || r.bottom > vh - sa.bottom) fails.push(`controle na safe area: ${label(el)}`); }
  return { status: g.getState().status, modal, viewport: [vw, vh], hudRatio: +hudRatio.toFixed(3), gameplayRatio: +gameplayRatio.toFixed(3), areas: areas.map((a) => ({ name: a.name, critical: a.critical, rect: a.rect })), fails, warns, textoSobreCena: overScene.slice(0, 30) };
}

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report = { base, targets: {}, fails: 0 };
for (const t of only) {
  const T = cam.targets[t];
  const mobile = t === "mobile";
  const ctx = await browser.newContext({ viewport: { width: T.viewport.width, height: T.viewport.height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  report.targets[t] = {};
  for (const preset of presets) for (const st of states) {
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${base}/?seed=1&mute&target=${t}&cam=${preset === "pianco34" ? "34" : "iso"}`);
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
    // simula o recorte (notch/barra) do celular: o CSS do jogo usa max(env(safe-area-inset-*), var(--sat|--sab))
    const sa = T.framing.safeArea || {};
    if (sa.top || sa.bottom) await page.addStyleTag({ content: `:root{--sat:${sa.top || 0}px;--sab:${sa.bottom || 0}px}` });
    await page.waitForTimeout(800);
    for (const step of st.steps) {
      if (step.dispatch) await page.evaluate((c) => window.__game.simulation.dispatch(c), step.dispatch);
      if (step.click) await page.getByTestId(step.click).click();
      if (step.tap) await page.getByTestId(step.tap).tap();
      if (step.advance) await page.evaluate((s) => window.__game.simulation.advance?.(s), step.advance);
      if (step.until) await page.evaluate((m) => { for (let t = 0; t < m; t += 0.1) { if (window.__game.events(80).some((e) => e.type === "swing")) break; window.__game.simulation.advance(0.1); } }, step.maxS);
      if (step.runToEnd) await page.evaluate((p) => window.__game.simulation.runToEnd(p, 120), step.runToEnd);
      if (step.wait) await page.waitForTimeout(step.wait);
    }
    const shot = `reports/visual/${t}-${preset}-${st.name}.png`;
    await page.evaluate(() => window.__game.frame?.freeze());
    await page.screenshot({ path: shot, timeout: 120_000 });
    const r = await page.evaluate(measure, { framing: T.framing, modal: !!st.modal, criticalKinds });
    for (const e of errors) r.fails.push(`erro de console: ${e.slice(0, 160)}`);
    r.print = shot;
    report.targets[t][`${preset}/${st.name}`] = r;
    report.fails += r.fails.length;
    console.log(`${t}/${preset}/${st.name}: ${r.fails.length ? "VERMELHO" : "verde"}  jogo ${(r.gameplayRatio * 100).toFixed(0)}%  HUD ${(r.hudRatio * 100).toFixed(0)}%${r.fails.map((f) => "\n   ✗ " + f).join("")}${r.warns.map((w) => "\n   ! " + w).join("")}`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
server?.kill();
writeFileSync("reports/visual-checks.json", JSON.stringify(report, null, 2));
console.log(report.fails ? `\nVISUAL CHECKS VERMELHO: ${report.fails} falha(s)` : "\nVISUAL CHECKS VERDE");
process.exit(report.fails ? 1 : 0);
