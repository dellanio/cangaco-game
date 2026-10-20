// Evidências do marco V2-REF (sem julgar arte). Uso: node scripts/v2-evidence.mjs [pasta-saida]   (precisa do preview em :4173)
// Gera: iso desktop/mobile (início/jogo/contato), diagnóstico da mini-cena, PROPOSTA mobile, quadros do lab para a folha de poses,
// métricas de draw calls/triângulos/texturas e o delta albedo × final. A montagem em folhas fica em scripts/v2-montage.py (Pillow).
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2] ?? "../40-verificacao/evidencias/v2-ref";
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
mkdirSync(`${OUT}/frames`, { recursive: true });
const ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ args: ARGS });
const log = { shots: [], metrics: {} };

async function open(w, h, query, dpr = 1) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 700, isMobile: w < 700 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(`${base}/?${query}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  return { ctx, page };
}
const shot = async (page, name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); log.shots.push(name); };

// ---- iso canônica: início / jogo (marcha) / contato — desktop 1280×720 e mobile 390×844, câmera canônica, tamanho nativo
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  const { ctx, page } = await open(w, h, "mute");
  await shot(page, `${tag}-iso-inicio`);
  log.metrics[`${tag}CabraPx`] = await page.evaluate(() => { const e = window.__game.getEntities().find((x) => x.kind === "axe_fighter"); return window.__game.player.worldToScreen(e.pos.x, 0, e.pos.z); });
  await page.evaluate(() => { window.__game.simulation.dispatch({ type: "select", unit: "player-1", meaningful: false }); window.__game.simulation.dispatch({ type: "attack", unit: "player-1", target: "enemy-1" }); });
  await page.evaluate(() => window.__game.simulation.advance(1.2));
  await page.waitForTimeout(600);
  await shot(page, `${tag}-iso-jogo`);
  // até o contato (anim = atacar)
  for (let i = 0; i < 40; i++) {
    const a = await page.evaluate(() => window.__game.getEntities().map((e) => window.__game.anim?.(e.id) ?? ""));
    if (a.includes("atacar")) break;
    await page.evaluate(() => window.__game.simulation.advance(0.1));
  }
  await page.waitForTimeout(250);
  await shot(page, `${tag}-iso-contato`);
  if (tag === "desktop") {
    log.metrics.desktopContato = await page.evaluate(() => ({ perf: window.__game.getMetrics().perf, entities: window.__game.getEntities().map((e) => ({ kind: e.kind, hp: e.hp })) }));
  }
  await ctx.close();
}

// ---- diagnóstico da mini-cena (sim pausada; só o desenho omite os demais props) — rotulado
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  const { ctx, page } = await open(w, h, "mute&diag=minicena");
  await shot(page, `${tag}-minicena-DIAGNOSTICO`);
  log.metrics[`${tag}MiniCena`] = await page.evaluate(() => window.__game.getMetrics().perf);
  await ctx.close();
}

// ---- PROPOSTA mobile (render separado, câmera NÃO aprovada)
for (const mode of ["duelo", "panorama"]) {
  const { ctx, page } = await open(390, 844, `mute&proposta=${mode}`);
  await shot(page, `proposta-mobile-${mode}`);
  await ctx.close();
}

// ---- métricas do jogo no estado de jogo (draw calls / triângulos / texturas), alvo desktop e mobile
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  const { ctx, page } = await open(w, h, "mute&perf=1");
  await page.evaluate(() => { window.__game.simulation.dispatch({ type: "select", unit: "player-1", meaningful: false }); window.__game.simulation.dispatch({ type: "attack", unit: "player-1", target: "enemy-1" }); window.__game.simulation.advance(1.0); });
  await page.waitForTimeout(1200);
  log.metrics[`${tag}Render`] = await page.evaluate(() => window.__game.getMetrics().perf);
  await ctx.close();
}

// ---- quadros do lab (fundo transparente) para a folha de poses, na câmera real (iso), S e SE, desktop e mobile
const POSES = {
  parado: [["parado-0", "idle", 0], ["parado-0.5", "idle", 1.0]],
  andar: [["andar-0", "walk", 0], ["andar-0.25", "walk", 0.16], ["andar-0.5", "walk", 0.32], ["andar-0.75", "walk", 0.48]],
  atacar: [["atacar-0ms", "attack", 0], ["atacar-60ms", "attack", 0.2], ["atacar-150ms", "attack", 0.5], ["atacar-300ms", "attack", 0.999]],
  morrer: [["morrer-0ms", "die", 0], ["morrer-200ms", "die", 0.2], ["morrer-450ms", "die", 0.45], ["morrer-700ms", "die", 0.7], ["morrer-assentado", "die", 5]],
};
for (const [tag, w, h] of [["desktop", 1280, 720], ["mobile", 390, 844]]) {
  for (const dir of ["s", "se"]) {
    const { ctx, page } = await open(w, h, `lab=axe_fighter&dir=${dir}&mute&target=${tag}`);
    await page.evaluate(() => window.__game.view.setPreset("iso"));
    await page.waitForTimeout(500);
    for (const [clip, list] of Object.entries(POSES)) {
      for (const [name, anim, t] of list) {
        await page.evaluate(([a, tt]) => window.__lab.pose(a, tt), [anim, t]);
        await page.waitForTimeout(220);
        const data = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
        writeFileSync(`${OUT}/frames/${tag}-${dir}-${name}.png`, Buffer.from(data.split(",")[1], "base64"));
      }
      void clip;
    }
    await ctx.close();
  }
}

// ---- lab pianco34 (padrão do comparativo sprite×3D) em S e SE, DPR 3 (limitado a 1,5 pelo dprCap), para medir janela de pele e banda da lâmina a 73/48 px
for (const dir of ["s", "se"]) {
  const { ctx, page } = await open(1280, 720, `lab=axe_fighter&dir=${dir}&mute&target=desktop`, 3);
  await page.evaluate(() => window.__lab.pose("idle", 0));
  await page.waitForTimeout(500);
  const data = await page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
  writeFileSync(`${OUT}/frames/lab-p34-${dir}.png`, Buffer.from(data.split(",")[1], "base64"));
  await ctx.close();
}

// ---- albedo sem luz × final. (1) fidelidade do pipeline: o atlas desenhado 1:1 com o MESMO material do ator (sem luz, sem tone mapping) contra o PNG do atlas;
// (2) o ator sem cena (lab) e o ator na cena (jogo) para a comparação visual lado a lado (a máscara do ator tem a mesma oclusão nos dois).
{
  const lab = await open(1280, 720, "lab=axe_fighter&dir=s&mute&target=desktop");
  const res = await lab.page.evaluate(async () => {
    const L = window.__lab, T = L.THREE, r = L.renderer;
    let mat = null;
    for (const v of L.views.views.values()) v.group.traverse((o) => { if (o.isSkinnedMesh) mat = o.material; });
    const map = mat.map;
    const W = map.image.width, H = map.image.height;
    const prevSize = r.getSize(new T.Vector2()), prevDpr = r.getPixelRatio();
    r.setPixelRatio(1); r.setSize(W, H, false);
    const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map, toneMapped: false })));
    r.setClearColor(0x000000, 1); r.render(sc, cam);
    const out = document.createElement("canvas"); out.width = W; out.height = H;
    const c2 = out.getContext("2d", { willReadFrequently: true }); c2.drawImage(r.domElement, 0, 0);
    const a = c2.getImageData(0, 0, W, H).data;
    // referência: o próprio bitmap do atlas, desenhado sem filtro
    const ref = document.createElement("canvas"); ref.width = W; ref.height = H;
    const c3 = ref.getContext("2d", { willReadFrequently: true }); c3.translate(0, H); c3.scale(1, -1); c3.drawImage(map.image, 0, 0); // glTF: flipY=false → a plana mostra a imagem espelhada em V
    const b = c3.getImageData(0, 0, W, H).data;
    const Y = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const diffs = [];
    for (let i = 0; i < a.length; i += 4 * 7) diffs.push(Math.abs(Y(a, i) - Y(b, i)));
    diffs.sort((x, y) => x - y);
    r.setPixelRatio(prevDpr); r.setSize(prevSize.x, prevSize.y, false); r.setClearColor(0x000000, 0);
    return { atlas: [W, H], amostras: diffs.length, medianaAbsY: diffs[Math.floor(diffs.length / 2)], p95AbsY: diffs[Math.floor(diffs.length * 0.95)], maxAbsY: diffs[diffs.length - 1] };
  });
  log.metrics.albedoPipeline = res;
  await lab.page.evaluate(() => window.__lab.pose("idle", 0));
  await lab.page.waitForTimeout(400);
  const labPng = await lab.page.evaluate(() => document.getElementById("game").toDataURL("image/png"));
  writeFileSync(`${OUT}/frames/albedo-sem-luz.png`, Buffer.from(labPng.split(",")[1], "base64"));
  await lab.ctx.close();
}

writeFileSync(`${OUT}/v2-evidence-log.json`, JSON.stringify(log, null, 1));
await browser.close();
console.log("ok", log.shots.length, "capturas");
