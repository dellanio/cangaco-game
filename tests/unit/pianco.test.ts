import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { axeFighter, rebel } from "../../src/game/pianco/characters";
import { PiancoFx } from "../../src/game/pianco/fx";
import { forge } from "../../src/game/pianco/forge";
import { termiteMound } from "../../src/game/pianco/props";
import tuning from "../../tuning/game.json";

// materials.ts cria canvas ao montar materiais; em Node basta um canvas de mentira (só a geometria é testada aqui)
const noop = new Proxy({}, { get: (_t, k) => (k === "createImageData" ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "createLinearGradient" ? () => ({ addColorStop() {} }) : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => undefined) });
vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => noop }) });

const P = tuning.presentation;
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute("position").count) / 3;

/** Distância de um ponto ao eixo (segmento entre os dois vértices mais afastados) de uma geometria alongada. */
function distToAxis(g: THREE.BufferGeometry, p: THREE.Vector3): number {
  const pos = g.getAttribute("position");
  const v = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i));
  // eixo = direção dominante (iteração de potência na covariância) pelo centróide; segmento limitado à extensão projetada
  const c = v.reduce((s, q) => s.add(q), new THREE.Vector3()).divideScalar(v.length);
  let d = v.reduce((best, q) => (q.distanceToSquared(c) > best.distanceToSquared(c) ? q : best), v[0]).clone().sub(c).normalize();
  for (let it = 0; it < 30; it++) {
    const n = new THREE.Vector3();
    for (const q of v) { const r = q.clone().sub(c); n.addScaledVector(r, r.dot(d)); }
    d = n.normalize();
  }
  const ext = v.map((q) => q.clone().sub(c).dot(d));
  const t = THREE.MathUtils.clamp(p.clone().sub(c).dot(d), Math.min(...ext), Math.max(...ext));
  return c.clone().addScaledVector(d, t).distanceTo(p);
}

describe("CharacterSpec (contrato do AD R1-01..R1-13)", () => {
  it("Cabra: cabo da arma atravessa a mitene (grip ≤ 0,02 u da mão) — R1-08", () => {
    const parts = axeFighter.build(axeFighter.rig);
    const cabo = parts.find((p) => p.id === "facao-cabo")!;
    expect(cabo.bone).toBe("weapon"); // osso filho de handW: acompanha a mão em qualquer pose
    expect(distToAxis(cabo.geo, new THREE.Vector3(...axeFighter.rig.handW))).toBeLessThanOrEqual(0.02);
    expect(parts.some((p) => p.id.startsWith("mitene-W") && p.bone === "handW")).toBe(true);
    expect(parts.some((p) => p.id.startsWith("punho-W") && p.bone === "handW")).toBe(true);
  });

  it("Retirante: cabo passa pelo grip sem vão > 0,02 u — R1-10", () => {
    const parts = rebel.build(rebel.rig);
    const hand = new THREE.Vector3(...rebel.rig.handW);
    for (const id of ["cabo-baixo", "cabo-alto"]) expect(distToAxis(parts.find((p) => p.id === id)!.geo, hand)).toBeLessThanOrEqual(0.02);
    expect(Math.max(...parts.filter((p) => p.id.startsWith("cabo")).map((p) => (p.geo.getAttribute("position") as THREE.BufferAttribute).count))).toBeGreaterThan(0);
  });

  it("rig dentro do contrato: sola no chão e ombros ±0,36 u (R1-01)", () => {
    for (const s of [axeFighter, rebel]) {
      expect(s.rig.footW[1]).toBeCloseTo(0.09, 5);
      expect(s.rig.footO[1]).toBeCloseTo(0.09, 5);
      expect(s.rig.shW[0]).toBeCloseTo(0.36, 5);
      expect(s.rig.shO[0]).toBeCloseTo(-0.36, 5);
    }
    expect(rebel.rig.elbW).toEqual([0.49, 1.24, 0.12]);
    expect(rebel.rig.handW).toEqual([0.61, 1.04, 0.19]);
  });

  it("orçamento B14: ≤ 4.000 triângulos por herói, contornos incluídos", () => {
    for (const s of [axeFighter, rebel]) {
      const parts = s.build(s.rig);
      const body = parts.filter((p) => !p.doubleSided).reduce((n, p) => n + tris(p.geo), 0);
      const all = parts.reduce((n, p) => n + tris(p.geo), 0);
      expect(all + body, `${s.typeId} (malha + casca de contorno)`).toBeLessThanOrEqual(4000);
    }
  });

  it("poses por spec existem e a reação de acerto é sobreposição (R1-12 / T2)", () => {
    expect(axeFighter.poseProfile?.attack.shWz).toBe(0.2);
    expect(rebel.poseProfile?.attack.shWz).toBe(0.32);
    expect(axeFighter.poseProfile?.idle.shW).toBe(0.08);
    expect(rebel.poseProfile?.idle.shW).toBe(0.1);
  });

  it("cupinzeiro: 1 malha ≤ 400 triângulos, H = 0,945 u (R1-13)", () => {
    const g = termiteMound();
    const m = g.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh;
    expect(tris(m.geometry)).toBeLessThanOrEqual(400);
    m.geometry.computeBoundingBox();
    expect(m.geometry.boundingBox!.max.y).toBeLessThanOrEqual(0.945 + 1e-6);
    expect(m.geometry.boundingBox!.min.y).toBeGreaterThanOrEqual(-1e-6);
  });
});

describe("pose: reação de acerto como sobreposição (T2)", () => {
  it("6° / 120 ms somam-se ao ataque sem substituí-lo, sem stun nem deslocamento do root", () => {
    for (const spec of [axeFighter, rebel]) {
      const ch = forge(spec);
      ch.pose("attack", 0.3);
      const base = { spine: ch.bones.spine.rotation.x, arm: ch.bones.shW.rotation.x, rootY: ch.bones.root.position.y, root: ch.bones.root.position.clone() };
      ch.pose("attack", 0.3, { hitT: 0.06 }); // meio da janela de 120 ms: sin(π/2) = 1
      expect(ch.bones.shW.rotation.x, "o braço do ataque continua").toBeCloseTo(base.arm, 6);
      expect(ch.bones.spine.rotation.x - base.spine).toBeCloseTo(-0.105, 3); // 6°
      expect(THREE.MathUtils.radToDeg(Math.abs(ch.bones.spine.rotation.x - base.spine))).toBeCloseTo(6, 0);
      expect(ch.bones.root.position.distanceTo(base.root), "sem knockback").toBe(0);
      ch.pose("attack", 0.3, { hitT: 0.13 }); // fora da janela: nada
      expect(ch.bones.spine.rotation.x).toBeCloseTo(base.spine, 6);
      ch.pose("idle", 0.5, { hitT: 0.06 }); // também sobre a marcha/idle
      const idleHit = ch.bones.spine.rotation.x;
      ch.pose("idle", 0.5);
      expect(idleHit - ch.bones.spine.rotation.x).toBeCloseTo(-0.105, 3);
    }
  });

  it("grip: a arma acompanha a mão em idle, ataque e retorno (≤ 0,02 u)", () => {
    for (const spec of [axeFighter, rebel]) {
      const ch = forge(spec);
      for (const [anim, t] of [["idle", 0], ["attack", 0.1], ["attack", 0.3], ["attack", 0.8]] as const) {
        ch.pose(anim, t);
        ch.object.updateMatrixWorld(true);
        const hand = new THREE.Vector3(), weapon = new THREE.Vector3();
        ch.bones.handW.getWorldPosition(hand); ch.bones.weapon.getWorldPosition(weapon);
        expect(hand.distanceTo(weapon), `${spec.typeId} ${anim} ${t}`).toBeLessThanOrEqual(0.02);
      }
    }
  });
});

describe("PiancoFx (B12)", () => {
  it("poeira: 3 partículas por passo, vida 250 ms, raio ≤ 0,25 tile, cap global 24, sem Math.random", () => {
    const scene = new THREE.Scene();
    const fx = new PiancoFx(scene, false);
    const rnd = vi.spyOn(Math, "random"); // o three.js usa Math.random para uuid ao CRIAR objetos; o efeito em si não pode
    fx.dust(5, 5, 0);
    expect(fx.stats.dustSpawned).toBe(P.dustPerStep);
    const puffs = scene.children.filter((o) => o.visible);
    expect(puffs).toHaveLength(P.dustPerStep);
    for (let t = 0; t < P.dustLifetimeMs / 1000 - 0.001; t += 1 / 60) fx.update(1 / 60);
    for (const o of puffs) expect(Math.hypot(o.position.x - 5, o.position.z - 5)).toBeLessThanOrEqual(P.dustRadiusTiles + 0.06 * 0.71 + 1e-6);
    fx.update(0.02);
    expect(scene.children.filter((o) => o.visible)).toHaveLength(0); // acabou em 250 ms
    const before = fx.stats.dustSpawned;
    for (let i = 0; i < 20; i++) fx.dust(5, 5, i); // 60 partículas pedidas
    expect(fx.stats.dustSpawned - before).toBeLessThanOrEqual(P.dustGlobalCap);
    expect(scene.children.filter((o) => o.visible).length).toBeLessThanOrEqual(P.dustGlobalCap);
    expect(rnd).not.toHaveBeenCalled(); // RNG visual próprio, nunca o global
    rnd.mockRestore();
  });

  it("reduced-motion desliga a poeira", () => {
    const scene = new THREE.Scene();
    const fx = new PiancoFx(scene, true);
    fx.dust(1, 1, 0);
    expect(fx.stats.dustSpawned).toBe(0);
    expect(scene.children.some((o) => o.visible)).toBe(false);
  });

  it("marcador dura 1 s e some", () => {
    const scene = new THREE.Scene();
    const fx = new PiancoFx(scene, false);
    const before = scene.children.length;
    fx.marker(3, 3, 0);
    expect(scene.children.length).toBe(before + 1);
    for (let t = 0; t < 0.95; t += 1 / 60) fx.update(1 / 60);
    expect(fx.stats.markersActive).toBe(1);
    fx.update(0.1);
    expect(fx.stats.markersActive).toBe(0);
    expect(scene.children.length).toBe(before);
  });
});
