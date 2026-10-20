// Evidências da correção V2-REF C1 (HP-C). Uso: node scripts/v2c1-evidence.mjs [pasta-saida]   (preview em :4173; sem julgar arte)
// Gera: iso canônica desktop/mobile (início/jogo/contato), diagnóstico da mini-cena, métricas de cena/memória do sheet, quadros do lab para as folhas
// (S/SE, iso desktop e mobile, instantes originais de C05), fidelidade do pipeline sheet→tela (texel 1:1), checker de UV/mips.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2] ?? "../40-verificacao/evidencias/v2-ref-c1";
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
mkdirSync(`${OUT}/frames`, { recursive: true });
const ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ args: ARGS });
const log = { shots: [], metrics: {}, nota: "SwiftShader (CPU): fps/p95 NÃO certificam aparelho; draw calls, triângulos, texturas, bytes e carga são medidas confiáveis" };

async function open(w, h, query, dpr = 1) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 700, isMobile: w < 700 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.log("console.error:", m.text()); });
  await page.goto(`${base}/?${query}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  return { ctx, page };
}
const shot = async (page, name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); log.shots.push(name); };

// ---- iso canônica: início / jogo / contato
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  const { ctx, page } = await open(w, h, "mute&perf=1");
  await shot(page, `${tag}-iso-inicio`);
  log.metrics[`${tag}CabraPx`] = await page.evaluate(() => { const e = window.__game.getEntities().find((x) => x.kind === "axe_fighter"); return window.__game.player.worldToScreen(e.pos.x, 0, e.pos.z); });
  await page.evaluate(() => { window.__game.simulation.dispatch({ type: "select", unit: "player-1", meaningful: false }); window.__game.simulation.dispatch({ type: "attack", unit: "player-1", target: "enemy-1" }); });
  await page.evaluate(() => window.__game.simulation.advance(1.2));
  await page.waitForTimeout(600);
  await shot(page, `${tag}-iso-jogo`);
  for (let i = 0; i < 40; i++) {
    const a = await page.evaluate(() => window.__game.getEntities().map((e) => window.__game.anim?.(e.id) ?? ""));
    if (a.includes("atacar")) break;
    await page.evaluate(() => window.__game.simulation.advance(0.1));
  }
  await page.waitForTimeout(250);
  await shot(page, `${tag}-iso-contato`);
  log.metrics[`${tag}Contato`] = await page.evaluate(() => ({ perf: window.__game.getMetrics().perf, sprites: window.__sprites, glTextures: window.__lab ? null : undefined }));
  // memória: texturas/geometrias no renderer (o renderer não é exposto fora de ?lab/?diag; usamos getMetrics e as estatísticas do sheet)
  await ctx.close();
}

// ---- mini-cena diagnóstico (rotulado)
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  const { ctx, page } = await open(w, h, "mute&diag=minicena");
  await shot(page, `${tag}-minicena-DIAGNOSTICO`);
  log.metrics[`${tag}MiniCena`] = await page.evaluate(() => window.__game.getMetrics().perf);
  await ctx.close();
}

// ---- quadros do lab (instantes originais de C05), iso, S e SE, desktop e mobile
const POSES = {
  parado: [["parado-0", "idle", 0], ["parado-0.5", "idle", 1.0]],
  andar: [["andar-0", "walk", 0.0], ["andar-0.25", "walk", 0.16], ["andar-0.5", "walk", 0.32], ["andar-0.75", "walk", 0.48]],
  atacar: [["atacar-0ms", "attack", 0], ["atacar-60ms", "attack", 0.2005], ["atacar-150ms", "attack", 0.5005], ["atacar-300ms", "attack", 0.999]],
  morrer: [["morrer-0ms", "die", 0], ["morrer-200ms", "die", 0.2], ["morrer-450ms", "die", 0.45], ["morrer-700ms", "die", 0.7], ["morrer-assentado", "die", 5]],
};
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  for (const dir of ["s", "se"]) {
    const { ctx, page } = await open(w, h, `lab=axe_fighter&dir=${dir}&mute&target=${tag}`);
    await page.evaluate(() => window.__game.view.setPreset("iso"));
    await page.waitForTimeout(900);
    for (const list of Object.values(POSES)) {
      for (const [name, anim, t] of list) {
        await page.evaluate(([a, tt]) => window.__lab.pose(a, tt), [anim, t]);
        await page.waitForTimeout(260);
        const data = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
        writeFileSync(`${OUT}/frames/${tag}-${dir}-${name}.png`, Buffer.from(data.split(",")[1], "base64"));
      }
    }
    await ctx.close();
  }
}

// ---- lab pianco34 (padrão do comparativo) S e SE: quadro nativo
for (const dir of ["s", "se"]) {
  const { ctx, page } = await open(1280, 720, `lab=axe_fighter&dir=${dir}&mute&target=desktop`, 1);
  await page.evaluate(() => window.__lab.pose("idle", 0));
  await page.waitForTimeout(600);
  const data = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
  writeFileSync(`${OUT}/frames/lab-p34-${dir}.png`, Buffer.from(data.split(",")[1], "base64"));
  await ctx.close();
}

// ---- fidelidade do pipeline sheet → tela: cada quadro do sheet do perfil ativo desenhado 1:1 com o MESMO material do ator (unlit, sem tone mapping) contra o PNG do sheet
{
  const { ctx, page } = await open(1280, 720, "lab=axe_fighter&dir=s&mute&target=desktop");
  const res = await page.evaluate(async () => {
    const L = window.__lab, T = L.THREE, r = L.renderer;
    const mat = window.__spriteMaterial, map = mat.map;
    const W = map.image.width, H = map.image.height;
    const prevSize = r.getSize(new T.Vector2()), prevDpr = r.getPixelRatio();
    r.setPixelRatio(1); r.setSize(W, H, false);
    const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const m2 = mat.clone(); m2.alphaTest = 0; m2.transparent = true; m2.map = map;
    const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ color: 0x000000 }));
    bg.position.z = -0.5; sc.add(bg);
    sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), m2));
    r.setClearColor(0x000000, 1); r.render(sc, cam);
    const out = document.createElement("canvas"); out.width = W; out.height = H;
    const c2 = out.getContext("2d", { willReadFrequently: true }); c2.drawImage(r.domElement, 0, 0);
    const a = c2.getImageData(0, 0, W, H).data;
    const ref = document.createElement("canvas"); ref.width = W; ref.height = H;
    const c3 = ref.getContext("2d", { willReadFrequently: true }); c3.fillStyle = "#000"; c3.fillRect(0, 0, W, H); c3.drawImage(map.image, 0, 0);
    const b = c3.getImageData(0, 0, W, H).data;
    const Y = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const diffs = [];
    for (let i = 0; i < a.length; i += 4 * 5) if (b[i + 3] === 255 || true) { const al = (map.image.width, 1); void al; diffs.push(Math.abs(Y(a, i) - Y(b, i))); }
    diffs.sort((x, y) => x - y);
    r.setPixelRatio(prevDpr); r.setSize(prevSize.x, prevSize.y, false); r.setClearColor(0x000000, 0);
    return { perfil: window.__sprites.profile, atlas: [W, H], amostras: diffs.length, medianaAbsY: diffs[Math.floor(diffs.length / 2)], p95AbsY: diffs[Math.floor(diffs.length * 0.95)], maxAbsY: diffs[diffs.length - 1] };
  });
  log.metrics.pipelineSheetParaTela = res;
  // checker de UV/mips: troca o mapa por um checker colorido por retângulo de quadro e fotografa o ator (nativo e reduzido)
  const chk = await page.evaluate(async () => {
    const meta = await (await fetch("sprites/cabra-pianco34.json")).json();
    const T = window.__lab.THREE;
    const c = document.createElement("canvas"); c.width = meta.atlas.w; c.height = meta.atlas.h;
    const g = c.getContext("2d");
    let n = 0;
    for (const dir of Object.values(meta.frames)) for (const st of Object.values(dir)) for (const f of st) {
      const hue = (n++ * 47) % 360;
      for (let y = 0; y < f.h; y += 8) for (let x = 0; x < f.w; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? `hsl(${hue},70%,35%)` : `hsl(${hue},70%,70%)`; g.fillRect(f.x + x, f.y + y, 8, 8); }
    }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.minFilter = T.LinearMipmapLinearFilter; tex.flipY = true;
    const orig = window.__spriteMaterial.map;
    window.__chk = { tex, orig };
    return n;
  });
  log.metrics.checkerQuadros = chk;
  for (const [name, pose] of [["idle", 0], ["walk", 0.16], ["die", 5]]) {
    await page.evaluate(([n, t]) => { window.__spriteMaterial.map = window.__chk.tex; window.__spriteMaterial.needsUpdate = true; window.__lab.pose(n, t); }, [name, pose]);
    await page.waitForTimeout(500);
    const d = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
    writeFileSync(`${OUT}/frames/checker-uv-${name}.png`, Buffer.from(d.split(",")[1], "base64"));
  }
  await page.evaluate(() => { window.__spriteMaterial.map = window.__chk.orig; window.__spriteMaterial.needsUpdate = true; });
  await ctx.close();
}

writeFileSync(`${OUT}/v2c1-evidence-log.json`, JSON.stringify(log, null, 1));
await browser.close();
console.log("ok", log.shots.length, "capturas");
