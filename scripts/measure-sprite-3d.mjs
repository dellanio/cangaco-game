// Medição por máscaras semânticas do render 3D (diagnóstico, não asset): S e SE das duas unidades, preset pianco34, alfa normalizado a 73 px.
// Uso: OUT=../40-verificacao/evidencias/gate-slice-r2 node scripts/measure-sprite-3d.mjs   (precisa do preview em :4173)
// Saídas: measure-3d.json (landmarks em px normalizados a 73 px, critérios R1-01/03/07/09 do contrato do AD), masks-<unit>-<dir>.png e masks.txt (ASCII).
import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const out = process.env.OUT ?? "../40-verificacao/evidencias/gate-slice-r2";
mkdirSync(out, { recursive: true });
const units = ["axe_fighter", "rebel"], dirs = ["s", "se"];
const rigs = {
  // pontos do rig (espaço do modelo) usados como landmarks; iguais a characters.ts
  axe_fighter: { shW: [0.36, 1.5, 0.02], shO: [-0.36, 1.5, 0.02], handW: [0.43, 1.03, 0.21] },
  rebel: { shW: [0.36, 1.5, 0.02], shO: [-0.36, 1.5, 0.02], handW: [0.61, 1.04, 0.19] },
};
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report = { base, note: "px normalizados a 73 px de altura de alfa (uniforme); máscaras chapadas sem luz nem contorno — medem geometria projetada, não cor final", units: {} };
let ascii = "";
for (const u of units) for (const d of dirs) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  await page.goto(`${base}/?lab=${u}&dir=${d}&mask=1&mute&target=desktop`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.__game.frame.freeze());
  const r = await page.evaluate(({ rig, facing }) => {
    const cv = document.getElementById("game");
    const W = cv.width, H = cv.height;
    const c2 = document.createElement("canvas"); c2.width = W; c2.height = H;
    const x2 = c2.getContext("2d", { willReadFrequently: true }); x2.drawImage(cv, 0, 0);
    const data = x2.getImageData(0, 0, W, H).data;
    const PAL = { head: [255, 0, 0], torso: [0, 255, 0], hat: [0, 0, 255], hand: [255, 255, 0], blade: [0, 255, 255], ribbon: [255, 0, 255], arm: [255, 255, 255], other: [188, 188, 188] };
    const cls = new Array(W * H).fill(null);
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (data[o + 3] < 128) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      let best = null, bd = 1e9;
      for (const [k, c] of Object.entries(PAL)) { const dd = (data[o] - c[0]) ** 2 + (data[o + 1] - c[1]) ** 2 + (data[o + 2] - c[2]) ** 2; if (dd < bd) { bd = dd; best = k; } }
      cls[y * W + x] = bd < 90 * 90 ? best : "mix";
    }
    const bboxH = y1 - y0 + 1, k = 73 / bboxH;
    const proj = (p) => {
      const cx = 5.5, cz = 5, c = Math.cos(facing), s = Math.sin(facing);
      const wx = cx + p[0] * c + p[2] * s, wz = cz - p[0] * s + p[2] * c;
      const q = window.__game.player.worldToScreen(wx, p[1], wz);
      const rect = cv.getBoundingClientRect(), sc = W / rect.width;
      return { x: (q.x - rect.left) * sc, y: (q.y - rect.top) * sc };
    };
    const ext = (set, ya, yb) => { let a = 1e9, b = -1; for (let y = Math.max(0, Math.floor(ya)); y <= Math.min(H - 1, Math.ceil(yb)); y++) for (let x = x0; x <= x1; x++) if (set.includes(cls[y * W + x])) { a = Math.min(a, x); b = Math.max(b, x); } return b < 0 ? 0 : (b - a + 1) * k; };
    const bb = (set) => { let a = 1e9, b = -1, c = 1e9, e = -1; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (set.includes(cls[y * W + x])) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); } return b < 0 ? null : { w: +((b - a + 1) * k).toFixed(1), h: +((e - c + 1) * k).toFixed(1), x0: a, y0: c, x1: b, y1: e }; };
    const area = (set) => { let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (set.includes(cls[y * W + x])) n++; return n * k * k; };
    const shL = proj(rig.shO), shR = proj(rig.shW), hand = proj(rig.handW);
    const shRow = (shL.y + shR.y) / 2;
    // largura de ombros (roupa + braço, sem arma/chapéu/cabeça/mão) na linha do ombro ±1,5 px normalizado
    const tol = 1.5 / k;
    const shoulders = ext(["torso", "arm", "ribbon", "other"], shRow - tol, shRow + tol);
    const shouldersTorsoOnly = ext(["torso", "ribbon", "other"], shRow - tol, shRow + tol);
    // perfil de largura de alfa por linha normalizada (a cada 2 px), comparável ao do sprite original
    const widthProfile = [];
    for (let ry = 0; ry < 73; ry += 2) { const py = Math.min(y1, Math.round(y0 + ry / k)); let a = 1e9, b = -1; for (let x = x0; x <= x1; x++) if (cls[py * W + x]) { a = Math.min(a, x); b = Math.max(b, x); } widthProfile.push(b < 0 ? 0 : Math.round((b - a + 1) * k)); }
    // maior corrida vertical contínua de pele de rosto (por coluna)
    let faceRun = 0;
    for (let x = x0; x <= x1; x++) { let run = 0; for (let y = y0; y <= y1; y++) { if (cls[y * W + x] === "head") { run++; faceRun = Math.max(faceRun, run); } else run = 0; } }
    const headBox = bb(["head"]), hatBox = bb(["hat"]), both = bb(["head", "hat"]);
    // ponta da lâmina: pixel de classe blade mais distante da mão projetada
    let tip = null, far = -1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (cls[y * W + x] === "blade") { const dd = Math.hypot(x - hand.x, y - hand.y); if (dd > far) { far = dd; tip = { x, y }; } }
    const angle = tip ? +(Math.atan2(hand.y - tip.y, tip.x - hand.x) * 180 / Math.PI).toFixed(1) : null;
    const torsoA = area(["torso"]), ribA = area(["ribbon"]);
    // ASCII 73 px de altura, 1 coluna por px normalizado, 2 linhas de px por linha (caractere é ~2× mais alto que largo)
    const ch = { head: "F", torso: "T", hat: "h", hand: "m", blade: "b", ribbon: "r", arm: "a", other: "o", mix: "." };
    const rows = [];
    for (let ry = 0; ry < 73; ry += 2) { let line = ""; for (let rx = 0; rx < Math.ceil((x1 - x0 + 1) * k); rx++) { const px = Math.round(x0 + rx / k), py = Math.round(y0 + ry / k); const c = cls[py * W + px]; line += c ? ch[c] : " "; } rows.push(line); }
    return {
      bboxPx: [x1 - x0 + 1, bboxH], normScale: +k.toFixed(4),
      shouldersWithArmsPx73: +shoulders.toFixed(1), shouldersTorsoOnlyPx73: +shouldersTorsoOnly.toFixed(1), widthProfilePx73Every2: widthProfile, head: headBox && { w: headBox.w, h: headBox.h }, hat: hatBox && { w: hatBox.w, h: hatBox.h }, headPlusHat: both && { w: both.w, h: both.h },
      faceVisibleRunPx73: +(faceRun * k).toFixed(1), faceAreaPx73: +area(["head"]).toFixed(1),
      shirtFractionOfTorsoPlusRibbon: torsoA + ribA ? +(torsoA / (torsoA + ribA)).toFixed(3) : null, ribbonAreaPx73: +ribA.toFixed(1), torsoAreaPx73: +torsoA.toFixed(1),
      bladeTipAngleDegAboveHorizontal: angle, bladeTipFromHandPx73: tip ? [+((tip.x - hand.x) * k).toFixed(1), +((hand.y - tip.y) * k).toFixed(1)] : null,
      mixFraction: +(cls.filter((c) => c === "mix").length / Math.max(1, cls.filter((c) => c).length)).toFixed(3),
      ascii: rows, png: c2.toDataURL("image/png"),
    };
  }, { rig: rigs[u], facing: d === "se" ? Math.PI / 4 : 0 });
  writeFileSync(`${out}/masks-${u}-${d}.png`, Buffer.from(r.png.split(",")[1], "base64"));
  ascii += `\n=== ${u} ${d.toUpperCase()}  (F rosto/cabeça, h chapéu, T torso, r fitas, a braço, m mão, b arma, o outros) ===\n${r.ascii.join("\n")}\n`;
  delete r.png; delete r.ascii;
  (report.units[u] ??= {})[d] = r;
  await ctx.close();
}
await browser.close();
writeFileSync(`${out}/measure-3d.json`, JSON.stringify(report, null, 2));
writeFileSync(`${out}/masks.txt`, ascii);
console.log(JSON.stringify(report, null, 1));
console.log(ascii);
