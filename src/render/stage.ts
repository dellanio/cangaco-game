import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { setMetalEnvironment } from "./materials";
import cam from "../../golden-scene/camera.json";
import light from "../../golden-scene/lighting.json";

export type TargetName = keyof typeof cam.targets;
export type PresetName = "iso" | "pianco34";

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  isMobile: boolean;
  target: TargetName;
  preset: () => PresetName;
  setPreset(p: PresetName): void;
  render(): void;
  resize(): void;
}

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

/**
 * Renderer + câmera ortográfica (alvo desktop ou mobile, preset iso ou pianco34) + luz da Golden Scene.
 * Sem pós-processamento: a Golden Scene pede grading neutro (contraste/saturação 1, sem vinheta, sem bloom, SSAO off).
 * ?target=mobile|desktop  ?cam=34|iso  ?lab (fundo transparente para comparação sprite×3D)  tecla C alterna o preset.
 */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const q = new URLSearchParams(location.search);
  const lab = q.has("lab");
  const isMobile = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  const target: TargetName = (q.get("target") as TargetName) || (isMobile ? "mobile" : "desktop");
  const T = cam.targets[target];
  const mobileTarget = target === "mobile";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobileTarget, alpha: lab, preserveDrawingBuffer: lab, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, T.viewport.dprCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = light.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (lab) renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  setMetalEnvironment(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
  pmrem.dispose();
  if (!lab) scene.background = new THREE.Color(light.background);
  scene.add(new THREE.HemisphereLight(light.hemisphere.sky, light.hemisphere.ground, light.hemisphere.intensity));
  scene.add(new THREE.AmbientLight(light.ambient.color, light.ambient.intensity));

  const base = T.presets.iso;
  const focus = v3(base.target);
  const key = new THREE.DirectionalLight(light.key.color, light.key.intensity);
  key.position.copy(focus).add(v3(light.key.offsetFromSceneTarget));
  key.target.position.copy(focus);
  key.castShadow = light.key.castShadow;
  const size = mobileTarget ? light.key.shadow.mapSize.mobile : light.key.shadow.mapSize.desktop;
  key.shadow.mapSize.set(size, size);
  const [l, r, b, t] = light.key.shadow.bounds;
  Object.assign(key.shadow.camera, { left: l, right: r, bottom: b, top: t, near: light.key.shadow.near, far: light.key.shadow.far });
  key.shadow.bias = light.key.shadow.bias;
  key.shadow.normalBias = light.key.shadow.normalBias;
  scene.add(key, key.target);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, base.near, base.far);
  let current: PresetName = q.get("cam") === "34" || q.get("cam") === "pianco34" ? "pianco34" : "iso";

  const frame = () => {
    const P = T.presets[current];
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    const halfH = P.verticalSpan / 2;
    const halfW = halfH * (w / h);
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH, near: P.near, far: P.far });
    camera.position.set(P.position[0], P.position[1], P.position[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(v3(P.target));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };

  const resize = () => {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    frame();
  };
  const setPreset = (p: PresetName) => { current = p; frame(); };
  resize();
  addEventListener("resize", resize);
  addEventListener("keydown", (e) => { if (e.key === "c" || e.key === "C") setPreset(current === "iso" ? "pianco34" : "iso"); });
  // info acumula o frame inteiro (shadow pass + cena)
  renderer.info.autoReset = false;
  const render = () => { renderer.info.reset(); renderer.render(scene, camera); };
  return { renderer, scene, camera, isMobile: mobileTarget, target, preset: () => current, setPreset, render, resize };
}
