import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Realism experiment, opt-in with `?realismo` so it can be compared side by side with the default:
 * image-based light, AgX tone mapping, warm sun with bluish shade, 2048 soft shadows, ground-truth
 * ambient occlusion (GTAO) and a light grade (desaturation, vignette, grain). Presentation only. */
// On by default (operator, 2026-10-28); `?semrealismo` turns it off for comparison.
export const realismEnabled = typeof location !== 'undefined' && !new URLSearchParams(location.search).has('semrealismo');

/** Sky dome for the environment light: warm hazy sertão sky above, red-brown earth below. Built in
 * code (no HDRI download) and prefiltered with PMREM. */
function sertaoEnvironment(renderer: T.WebGLRenderer): T.Texture {
  const env = new T.Scene();
  const dome = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir;
      void main(){
        float y = vDir.y;
        vec3 zenith = vec3(0.42, 0.56, 0.74), horizon = vec3(0.92, 0.82, 0.66), ground = vec3(0.30, 0.20, 0.13);
        vec3 c = y > 0.0 ? mix(horizon, zenith, pow(y, 0.6)) : mix(horizon * 0.7, ground, pow(-y, 0.5));
        // Sun glow toward the south-high sun of the game light.
        float sun = pow(max(dot(vDir, normalize(vec3(0.0, 0.85, 0.5))), 0.0), 64.0);
        gl_FragColor = vec4(c + vec3(1.0, 0.85, 0.6) * sun * 4.0, 1.0);
      }`,
  }));
  env.add(dome);
  const pmrem = new T.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose(); dome.geometry.dispose(); (dome.material as T.Material).dispose();
  return texture;
}

/** Grade: slight desaturation, warm highlights / cool shadows, vignette, film grain. */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uAspect; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb = mix(vec3(l), c.rgb, 0.92);
      c.rgb += mix(vec3(0.0), vec3(0.02, 0.008, -0.015), smoothstep(0.2, 0.8, l));
      vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
      c.rgb *= 1.0 - 0.2 * smoothstep(0.35, 1.05, length(q));
      float n = fract(sin(dot(vUv * 1000.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453);
      c.rgb += (n - 0.5) * 0.02;
      gl_FragColor = c;
    }`,
};

export interface Realism {
  render(scene: T.Scene, camera: T.OrthographicCamera, nowMs: number): void;
  setSize(w: number, h: number): void;
  /** Ambient occlusion is the costly pass (12 samples, full resolution); the rest of the look is cheap. */
  setAO(on: boolean): void;
  readonly ao: boolean;
  dispose(): void;
}

export function setupRealism(renderer: T.WebGLRenderer, scene: T.Scene, sun: T.DirectionalLight, fill: T.HemisphereLight, camera: T.OrthographicCamera): Realism {
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const env = sertaoEnvironment(renderer);
  scene.environment = env; scene.environmentIntensity = 0.4;
  // Warm sun, soft bluish shade: the environment now does most of the fill.
  sun.color.set(0xfff0dc); sun.intensity = 3.4;
  fill.color.set(0xb8c8dc); fill.groundColor.set(0x5a4636); fill.intensity = 0.35;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.normalBias = 0.02;
  sun.shadow.map?.dispose(); sun.shadow.map = null;

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const gtao = new GTAOPass(scene, camera, 1, 1);
  gtao.blendIntensity = 0.85;
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 });
  // Not conformed to the relief: the override would lift buildings and units a second time (ghosts).
  // Shader-lifted props simply get no AO; the CPU-displaced ground, buildings and units do.
  const grade = new ShaderPass(GradeShader);
  composer.addPass(renderPass); composer.addPass(gtao); composer.addPass(grade); composer.addPass(new OutputPass());
  let ao = true;
  return {
    get ao() { return ao; },
    setAO(on) { ao = on; },
    render(s, cam, nowMs) {
      renderPass.camera = cam; gtao.camera = cam;
      // The low-orbit camera uses a negative near plane, which GTAO's depth linearisation cannot
      // handle (the whole frame goes black): skip AO there, keep it on the canonical view.
      gtao.enabled = ao && cam.near > 0;
      grade.uniforms.uTime!.value = (nowMs / 1000) % 100;
      composer.render();
      void s;
    },
    setSize(w, h) { composer.setSize(w, h); grade.uniforms.uAspect!.value = w / Math.max(1, h); },
    dispose() { composer.dispose(); gtao.dispose(); env.dispose(); scene.environment = null; },
  };
}

// "Weathered Planks", Poly Haven (CC0; Dimitrios Savva / Dario Barresi), public/textures/wood/.
let woodMaps: { albedo: T.Texture; normal: T.Texture; rough: T.Texture } | null = null;
function wood(): NonNullable<typeof woodMaps> {
  if (!woodMaps) {
    const loader = new T.TextureLoader(), base = `${import.meta.env.BASE_URL}textures/wood/weathered_planks_`;
    const load = (n: string, srgb: boolean) => { const t = loader.load(base + n + '_1k.jpg');
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; return t; };
    woodMaps = { albedo: load('diff', true), normal: load('nor_gl', false), rough: load('rough', false) };
  }
  return woodMaps;
}

/** Weathered wood for one building (the storehouse test): per-plank tone variation, grain relief,
 * rougher worn surface, grime at the foot of the walls and dust on the upward faces. Works on the
 * existing GLB materials by name (plank / log / stone), keeping their colour maps. */
export function weatherBuilding(root: T.Object3D): void {
  root.traverse(o => {
    const mesh = o as T.Mesh; if (!mesh.isMesh) return;
    mesh.castShadow = true; mesh.receiveShadow = true;
    const g = mesh.geometry; g.computeBoundingBox();
    const box = g.boundingBox!;
    for (const raw of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const m = raw as T.MeshStandardMaterial; if (!m.isMeshStandardMaterial || m.userData.weathered) continue;
      const isWood = /plank|log/i.test(m.name), stone = /stone/i.test(m.name);
      if (!isWood && !stone) continue;
      m.userData.weathered = true;
      m.roughness = isWood ? 0.88 : 0.95; m.metalness = 0; m.envMapIntensity = 0.8;
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (shader, r) => {
        prev.call(m, shader, r);
        if (isWood) { const w = wood(); shader.uniforms.uWood = { value: w.albedo }; shader.uniforms.uWoodN = { value: w.normal }; shader.uniforms.uWoodR = { value: w.rough }; }
        shader.uniforms.uBoxMin = { value: box.min.clone() }; shader.uniforms.uBoxMax = { value: box.max.clone() };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vObj = position; vObjN = normal;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
varying vec3 vObj; varying vec3 vObjN; uniform vec3 uBoxMin, uBoxMax;${isWood ? ' uniform sampler2D uWood, uWoodN, uWoodR;' : ''}
float wHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1, 0)), f.x), mix(wHash(i + vec2(0, 1)), wHash(i + vec2(1, 1)), f.x), f.y); }`)
          .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 sz = max(uBoxMax - uBoxMin, vec3(1e-4));
  vec3 q = (vObj - uBoxMin) / sz;
  // Plank rows along the height; each board its own tone, slightly warmer or greyer.
  // Along-board coordinate follows the face: x on faces looking down z, z on faces looking down x.
  vec3 an = abs(normalize(vObjN));
  float along = an.x > an.z ? q.z : q.x;
  float row = floor(q.y * 16.0), col = floor(along * 5.0 + wHash(vec2(row, 3.0)) * 2.0);
  float board = wHash(vec2(row, col));
  // Box projection of the Poly Haven planks: u along the board, v up the wall, 3 repeats per building.
  vec2 wUv = vec2(along, q.y) * 3.0;
  ${isWood ? 'diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(texture2D(uWood, wUv).rgb, vec3(0.3, 0.59, 0.11))), texture2D(uWood, wUv).rgb, 0.6) * 1.2, 0.55) * mix(0.9, 1.08, board);' : 'diffuseColor.rgb *= 0.85 + 0.3 * wNoise(q.xz * 9.0 + q.y * 7.0);'}
  // Grain streaks along the board.
  float grain = wNoise(vec2(along * 45.0, q.y * 10.0 + board * 9.0));
  ${isWood ? 'grain = texture2D(uWoodR, wUv).g;' : ''}
  // Grime at the foot (splash-back of red earth) and soft dust on upward faces.
  float foot = 1.0 - smoothstep(0.0, 0.22, q.y + (wNoise(q.xz * 14.0) - 0.5) * 0.08);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.52, 0.40, 0.30), foot * 0.75);
  float up = smoothstep(0.6, 0.95, normalize(vObjN).y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.52, 0.40), up * 0.25 * wNoise(q.xz * 20.0));
  float wGrain = grain;`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp((0.55 + 0.45 * wGrain), 0.0, 1.0);`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  // Grain relief from the streak pattern (screen-space derivative bump).
  ${isWood ? 'vec3 wN = texture2D(uWoodN, wUv).xyz * 2.0 - 1.0; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float bx = dFdx(wGrain), by = dFdy(wGrain); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); normal = normalize(abs(det) * normal - sign(det) * (bx * r1 + by * r2) * 0.04); vec3 wT = normalize(dpx), wB = normalize(cross(normal, wT)); wT = cross(wB, normal); normal = normalize(normal + (wT * wN.x + wB * wN.y) * 0.9);' : ''}`);
      };
      const prevKey = m.customProgramCacheKey;
      m.customProgramCacheKey = () => prevKey.call(m) + (isWood ? '|weathered-wood' : '|weathered-stone');
      m.needsUpdate = true;
    }
  });
}

// "Bark Brown 02", Poly Haven (CC0; Rob Tuytel), public/textures/wood/.
let barkMaps: { albedo: T.Texture; normal: T.Texture; rough: T.Texture } | null = null;
function bark(): NonNullable<typeof barkMaps> {
  if (!barkMaps) {
    const loader = new T.TextureLoader(), base = `${import.meta.env.BASE_URL}textures/wood/bark_brown_02_`;
    const load = (n: string, srgb: boolean) => { const t = loader.load(base + n + '_1k.jpg');
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; return t; };
    barkMaps = { albedo: load('diff', true), normal: load('nor_gl', false), rough: load('rough', false) };
  }
  return barkMaps;
}

/** Weathering for a Meshy model with one baked texture (the woodcutter's cabin): no material per
 * part, so the baked colour stays and only surface is added. Walls get bark relief and roughness
 * (box-projected), roofs (upward faces) a stronger plank normal, the foot damp grime, and a light
 * per-log tone variation by height band. */
export function weatherBaked(root: T.Object3D): void {
  root.traverse(o => {
    const mesh = o as T.Mesh; if (!mesh.isMesh) return;
    mesh.castShadow = true; mesh.receiveShadow = true;
    const g = mesh.geometry; g.computeBoundingBox();
    const box = g.boundingBox!;
    for (const raw of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const m = raw as T.MeshStandardMaterial; if (!m.isMeshStandardMaterial || m.userData.weathered) continue;
      m.userData.weathered = true;
      m.metalness = 0; m.envMapIntensity = 0.8;
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (shader, r) => {
        prev.call(m, shader, r);
        const b = bark(), w = wood();
        Object.assign(shader.uniforms, { uBarkA: { value: b.albedo }, uBarkN: { value: b.normal }, uBarkR: { value: b.rough },
          uPlankN: { value: w.normal }, uBoxMin: { value: box.min.clone() }, uBoxMax: { value: box.max.clone() } });
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vObj = position; vObjN = normal;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
varying vec3 vObj; varying vec3 vObjN; uniform vec3 uBoxMin, uBoxMax; uniform sampler2D uBarkA, uBarkN, uBarkR, uPlankN;
float bHash(float p){ return fract(sin(p * 127.1) * 43758.5453); }`)
          .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 bsz = max(uBoxMax - uBoxMin, vec3(1e-4));
  vec3 bq = (vObj - uBoxMin) / bsz;
  vec3 bn = normalize(vObjN), ban = abs(bn);
  float roof = smoothstep(0.45, 0.7, bn.y);
  // Logs lie horizontally: u along the wall, v up it (bark stretched along the log).
  vec2 bUv = vec2((ban.x > ban.z ? bq.z : bq.x) * 1.5, bq.y * 6.0);
  vec2 rUv = vec2(bq.x * 3.0, bq.z * 3.0);
  float logBand = bHash(floor(bq.y * 14.0));
  vec3 barkC = texture2D(uBarkA, bUv).rgb;
  float barkL = dot(barkC, vec3(0.3, 0.59, 0.11));
  // Keep the baked colour; bark only modulates its value. Contrast lifts the washed-out bake.
  diffuseColor.rgb *= mix(1.0, 0.7 + 0.8 * barkL, 1.0 - roof) * mix(0.9, 1.08, logBand * (1.0 - roof));
  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.12)) * 1.06;
  float foot = 1.0 - smoothstep(0.0, 0.16, bq.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.36, 0.28), foot * 0.8);
  float bRough = mix(texture2D(uBarkR, bUv).g, 0.8, roof);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp(0.6 + 0.4 * bRough + foot * -0.15, 0.0, 1.0);`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  vec3 bN = mix(texture2D(uBarkN, bUv).xyz, texture2D(uPlankN, rUv).xyz, roof) * 2.0 - 1.0;
  vec3 bdx = dFdx(-vViewPosition); vec3 bT = normalize(bdx - normal * dot(normal, bdx)), bB = cross(normal, bT);
  normal = normalize(normal + (bT * bN.x + bB * bN.y) * mix(0.8, 1.4, roof));`);
      };
      const prevKey = m.customProgramCacheKey;
      m.customProgramCacheKey = () => prevKey.call(m) + '|weathered-baked';
      m.needsUpdate = true;
    }
  });
}
