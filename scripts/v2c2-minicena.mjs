// M03/M04/C04 da mini-cena (cupinzeiro + mandacaru): passes de UV/ID com a MESMA câmera e oclusão do render final. Uso: node scripts/v2c2-minicena.mjs <pasta> [desktop|mobile]
// Saídas: <alvo>-final.png (render normal), <alvo>-uv-u.png / -uv-v.png (u,v em hi/lo 8 bits; B = id do prop), atlas-<prop>.png (a textura REAL do GLB como o runtime a usa), quadro-inteiro anotado fica a cargo do analisador.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2] ?? "../40-verificacao/evidencias/v2-ref-c2/mini-cena";
const tag = process.argv[3] ?? "desktop";
const [w, h] = tag === "mobile" ? [390, 844] : [1280, 720];
const base = process.env.BASE_URL ?? "http://127.0.0.1:4173";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: tag === "mobile", isMobile: tag === "mobile" });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(`${base}/?mute&diag=minicena&target=${tag}`);
await page.waitForFunction(() => window.__game?.ready === true && window.__diag, null, { timeout: 90_000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/${tag}-final.png` });

const res = await page.evaluate(async () => {
  const { THREE: T, scene, camera, renderer, render } = window.__diag;
  const canvas = renderer.domElement;
  // props: grupos com userData.kind
  const props = [];
  scene.traverse((o) => { if (o.userData?.glb && (o.userData.kind === "mandacaru" || o.userData.kind === "termite_mound")) props.push(o); });
  const idOf = (k) => (k === "termite_mound" ? 1 : 2);
  const atlases = {};
  const objId = new Map();
  for (const g of props) g.traverse((m) => { if (m.isMesh && m.material?.map && !m.userData.contactShadow) { objId.set(m, idOf(g.userData.kind)); const im = m.material.map.image; const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); atlases[g.userData.kind] = c.toDataURL("image/png"); } });
  const mk = (which) => new T.ShaderMaterial({
    uniforms: { uid: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `varying vec2 vUv; uniform float uid; void main(){ float c = vUv.${which === "u" ? "x" : "y"} * 255.0; float hi = floor(c) / 255.0; float lo = fract(c); gl_FragColor = vec4(hi, lo, uid/255.0, 1.0); }`,
    toneMapped: false, side: T.DoubleSide,
  });
  const out = {};
  render(); out.canvas = canvas.toDataURL("image/png");   // canvas puro (sem DOM do HUD) — isola overlays
  const prevBg = scene.background, prevFog = scene.fog;
  for (const which of ["u", "v"]) {
    const ov = mk(which);
    // cada objeto atualiza o id antes de desenhar (overrideMaterial é o mesmo para todos)
    scene.traverse((o) => { if (o.isMesh) { o.userData._obr = o.onBeforeRender; o.onBeforeRender = function () { ov.uniforms.uid.value = objId.get(o) ?? 0; ov.uniformsNeedUpdate = true; }; } });
    scene.overrideMaterial = ov; scene.background = new T.Color(0, 0, 0); scene.fog = null;
    const prevTM = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping;
    render();
    out[which] = canvas.toDataURL("image/png");
    renderer.toneMapping = prevTM;
    scene.overrideMaterial = null; scene.background = prevBg; scene.fog = prevFog;
    scene.traverse((o) => { if (o.isMesh) { o.onBeforeRender = o.userData._obr; } });
  }
  render();
  return { ...out, atlases, props: props.map((g) => ({ kind: g.userData.kind, pos: g.position.toArray(), scale: g.scale.x })), rendererTM: renderer.toneMapping, cs: renderer.outputColorSpace, dpr: renderer.getPixelRatio() };
});
const wr = (name, d) => writeFileSync(`${OUT}/${name}`, Buffer.from(d.split(",")[1], "base64"));
wr(`${tag}-canvas.png`, res.canvas); wr(`${tag}-uv-u.png`, res.u); wr(`${tag}-uv-v.png`, res.v);
for (const [k, d] of Object.entries(res.atlases)) wr(`atlas-${k}.png`, d);
writeFileSync(`${OUT}/${tag}-passes.json`, JSON.stringify({ props: res.props, toneMapping: res.rendererTM, outputColorSpace: res.cs, dpr: res.dpr }, null, 1));
const topo = await page.evaluate(() => ({ topo: window.__game.player.worldToScreen(3, 3.375 * 0.9, 1), base: window.__game.player.worldToScreen(3, 0, 1), hudTopo: (() => { const r = document.getElementById('hud')?.getBoundingClientRect(); return r ? { top: r.top, bottom: r.bottom } : null; })(), canvas: (() => { const r = document.getElementById('game').getBoundingClientRect(); return { w: r.width, h: r.height }; })() }));
writeFileSync(`${OUT}/${tag}-topo-mandacaru.json`, JSON.stringify(topo, null, 1));
await browser.close();
console.log("ok", tag, JSON.stringify(res.props));
