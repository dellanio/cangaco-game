import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { axeFighter, rebel } from "../../src/game/pianco/characters";
import { bandOn, brim, forge, ringShell, type Ring } from "../../src/game/pianco/forge";
import { MOUND_RIDGES, MOUND_SECTORS, termiteMound } from "../../src/game/pianco/props";

// materials.ts cria canvas ao montar materiais; só a geometria é testada aqui
const noop = new Proxy({}, { get: (_t, k) => (k === "createImageData" ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => undefined) });
vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => noop }) });

interface Face { n: THREE.Vector3; c: THREE.Vector3; ids: [number, number, number]; area: number }
/** Normais GEOMÉTRICAS pela ordem dos índices (não computeVertexNormals): é o que a rasterização FrontSide enxerga. */
function faces(g: THREE.BufferGeometry): Face[] {
  const pos = g.getAttribute("position"), idx = g.index!;
  const P = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i);
  const out: Face[] = [];
  for (let k = 0; k < idx.count; k += 3) {
    const ids: [number, number, number] = [idx.getX(k), idx.getX(k + 1), idx.getX(k + 2)];
    const [a, b, c] = ids.map(P) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const cr = b.clone().sub(a).cross(c.clone().sub(a));
    const area = cr.length() / 2;
    if (area < 1e-9) continue;
    out.push({ n: cr.normalize(), c: a.clone().add(b).add(c).divideScalar(3), ids, area });
  }
  return out;
}

const PROFILES: Record<string, Ring[]> = {
  tronco: [[0.8, 0.26, 0.2], [1.0, 0.24, 0.19], [1.2, 0.3, 0.2], [1.46, 0.3, 0.2]],
  duasLinhas: [[1.53, 0.3, 0.2], [1.67, 0.17, 0.15]],
  tresLinhas: [[1.53, 0.3, 0.2], [1.6, 0.25, 0.18], [1.67, 0.17, 0.15]],
};

/** Retorna as faces laterais voltadas para dentro e as tampas viradas ao contrário. */
function shellViolations(g: THREE.BufferGeometry, profile: Ring[], capBottom: boolean, capTop: boolean) {
  const ymin = profile[0][0], ymax = profile[profile.length - 1][0];
  const bad: string[] = [];
  let side = 0, topCaps = 0, botCaps = 0;
  for (const f of faces(g)) {
    const flat = Math.abs(f.n.y) > 0.999;
    if (flat && Math.abs(f.c.y - ymax) < 1e-6) { topCaps++; if (f.n.y <= 0) bad.push(`tampa-topo ${f.n.y.toFixed(2)}`); continue; }
    if (flat && Math.abs(f.c.y - ymin) < 1e-6) { botCaps++; if (f.n.y >= 0) bad.push(`tampa-base ${f.n.y.toFixed(2)}`); continue; }
    side++;
    const radial = new THREE.Vector3(f.c.x, 0, f.c.z).normalize();
    if (f.n.dot(radial) <= 0) bad.push(`lateral dot=${f.n.dot(radial).toFixed(3)}`);
  }
  return { bad, side, topCaps, botCaps, expectedCaps: { bottom: capBottom, top: capTop } };
}

describe("T5 — winding externo de ringShell (R2-01)", () => {
  for (const [name, prof] of Object.entries(PROFILES)) {
    for (const [cb, ct] of [[false, false], [true, false], [false, true], [true, true]] as const) {
      it(`${name} cap(${cb},${ct}): laterais e tampas voltadas para fora`, () => {
        const r = shellViolations(ringShell(prof, 12, cb, ct), prof, cb, ct);
        expect(r.bad).toEqual([]);
        expect(r.side).toBe((prof.length - 1) * 12 * 2);
        expect(r.botCaps).toBe(cb ? 12 : 0);
        expect(r.topCaps).toBe(ct ? 12 : 0);
      });
    }
  }

  it("a costura do anel (último segmento) também é externa", () => {
    const prof = PROFILES.tronco;
    const g = ringShell(prof, 12, true, true);
    const seam = faces(g).filter((f) => f.ids.some((i) => i % 13 === 12) && Math.abs(Math.abs(f.n.y) - 1) > 0.01 && f.c.y > 0.8 && f.c.y < 1.46);
    expect(seam.length).toBeGreaterThan(0);
    for (const f of seam) expect(f.n.dot(new THREE.Vector3(f.c.x, 0, f.c.z).normalize())).toBeGreaterThan(0);
  });

  it("normais de vértice laterais (as da luz e do contorno) apontam para fora", () => {
    const prof = PROFILES.tronco;
    const g = ringShell(prof, 12, false, false), p = g.getAttribute("position"), n = g.getAttribute("normal");
    for (let i = 0; i < p.count; i++) expect(n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i)).toBeGreaterThan(0);
  });

  it("MUTAÇÃO: o winding antigo (a,c,b,b,c,d) é reprovado pela mesma verificação", () => {
    const prof = PROFILES.tronco, g = ringShell(prof, 12, false, false);
    const idx = g.index!; // reproduz o bug: inverte cada triângulo lateral (a,b,c)→(a,c,b)
    for (let k = 0; k < idx.count; k += 3) { const b = idx.getX(k + 1), c = idx.getX(k + 2); idx.setX(k + 1, c); idx.setX(k + 2, b); }
    const r = shellViolations(g, prof, false, false);
    expect(r.bad.length).toBe(r.side); // 100% das laterais para dentro: exatamente o que o gate mediu
  });
});

describe("auditoria da mesma classe (brim / ribbonOn / bandOn)", () => {
  it("bandOn: toda a faixa aponta para fora do tronco", () => {
    const prof = PROFILES.tronco;
    for (const [a, b] of [[1.15, 1.6], [-1.6, -1.15], [-0.95, 0.95]]) for (const f of faces(bandOn(prof, 0.9, 1.3, a, b, 0.012))) {
      expect(f.n.dot(new THREE.Vector3(f.c.x, 0, f.c.z).normalize())).toBeGreaterThan(0);
    }
  });
  it("ribbonOn: as fitas são DoubleSide (o sombreador inverte a normal da face traseira); orientação do índice não é falha visível", () => {
    for (const s of [axeFighter, rebel]) for (const p of s.build(s.rig).filter((q) => /^(faixa-[ab]|faixa-costas|gibao-costas)/.test(q.id))) expect(p.doubleSided, `${s.typeId}/${p.id}`).toBe(true);
  });
  it("brim: face superior aponta para cima; parede externa para fora; sem faces degeneradas", () => {
    const g = brim(2.0, 0.18, 0.44, 0.21, 0, 0.38, 24, 2, 0.68, 0.03);
    const fs = faces(g);
    const top = fs.filter((f) => f.c.y > 2.0 - 0.005 && f.n.y > 0.2);
    expect(top.length).toBeGreaterThan(fs.length / 4);
    // a camada inferior (espessura) é descartada em FrontSide, vista de cima; a parede externa deve estar voltada para fora
    const wall = fs.filter((f) => Math.abs(f.n.y) < 0.6 && Math.hypot(f.c.x, f.c.z / 0.38) > 0.4);
    expect(wall.length).toBeGreaterThan(0);
    for (const f of wall) expect(f.n.dot(new THREE.Vector3(f.c.x, 0, f.c.z).normalize())).toBeGreaterThan(0);
  });
});

describe("peças ringShell dos heróis (nomes reais de torso)", () => {
  it("gibão/camisa/cinta/lenço: laterais externas em torno do eixo da própria peça", () => {
    let checked = 0;
    for (const s of [axeFighter, rebel]) for (const p of s.build(s.rig).filter((q) => /^(gibao-(baixo|alto)|camisa-(baixo|alto)|cinta|lenco$)/.test(q.id))) {
      const fs = faces(p.geo).filter((f) => Math.abs(f.n.y) < 0.9);
      expect(fs.length, `${s.typeId}/${p.id}`).toBeGreaterThan(0);
      for (const f of fs) expect(f.n.dot(new THREE.Vector3(f.c.x, 0, f.c.z).normalize()), `${s.typeId}/${p.id}`).toBeGreaterThan(0);
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(7);
  });
  it("cupinzeiro (R2-08): faces externas, base para baixo e sem faces degeneradas", () => {
    const m = termiteMound().children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh;
    const fs = faces(m.geometry);
    const base = fs.filter((f) => f.c.y < 1e-6);
    expect(base.length).toBe(MOUND_SECTORS.length);
    for (const f of base) expect(f.n.y).toBeLessThan(0);
    for (const f of fs.filter((q) => q.c.y > 1e-6)) expect(f.n.dot(new THREE.Vector3(f.c.x - 0.04, 0, f.c.z).normalize()), "lateral do cupinzeiro").toBeGreaterThan(-0.2);
  });
  it("cupinzeiro (R2-08): as DUAS cristas (1,1 e 4,0 rad) são amostradas no centro e nas bordas ±0,30 rad", () => {
    const has = (a: number) => MOUND_SECTORS.some((q) => Math.abs(q - a) < 1e-9);
    for (const r of MOUND_RIDGES) { expect(has(r), `centro ${r}`).toBe(true); expect(has(r - 0.3), `borda− ${r}`).toBe(true); expect(has(r + 0.3), `borda+ ${r}`).toBe(true); }
    // regressão do bug: 7 setores uniformes deixavam a 2ª crista a 0,4096 rad da amostra mais próxima (> largura 0,30)
    const uniform = Array.from({ length: 7 }, (_, k) => (k / 7) * Math.PI * 2);
    expect(Math.min(...uniform.map((a) => Math.abs(Math.atan2(Math.sin(a - 4.0), Math.cos(a - 4.0)))))).toBeGreaterThan(0.3);
    expect(Math.min(...MOUND_SECTORS.map((a) => Math.abs(Math.atan2(Math.sin(a - 4.0), Math.cos(a - 4.0)))))).toBeLessThan(1e-9);
  });
  it("cupinzeiro (R2-08): o raio nas cristas é maior que nos setores vizinhos fora delas (a crista existe na malha)", () => {
    const m = termiteMound().children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh;
    const pos = m.geometry.getAttribute("position"), n = MOUND_SECTORS.length, row = n + 1;
    const radiusAt = (ring: number, k: number) => Math.hypot(pos.getX(ring * row + k), pos.getZ(ring * row + k));
    for (const r of MOUND_RIDGES) {
      const kc = MOUND_SECTORS.findIndex((q) => Math.abs(q - r) < 1e-9);
      // anel 3 (fração 0,5): o centro da crista excede os dois bordos (que valem o raio base + jitter)
      expect(radiusAt(3, kc)).toBeGreaterThan(Math.min(radiusAt(3, (kc + n - 1) % n), radiusAt(3, (kc + 1) % n)));
    }
  });
});

describe("orçamento de triângulos por herói contando o contorno (≤ 4.000)", () => {
  it("malhas + cascas de contorno somadas", () => {
    for (const spec of [axeFighter, rebel]) {
      const ch = forge(spec);
      let total = 0;
      ch.object.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) total += m.geometry.getAttribute("position").count / 3; });
      expect(total, spec.typeId).toBeLessThanOrEqual(4000);
      console.log(`tris(${spec.typeId}) com contorno = ${total}`);
    }
  });
});
