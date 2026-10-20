// CharacterSpec do PIANCÓ: Cabra de Gibão (axe_fighter) e Retirante (rebel), guiados por 20-spec/design/MATRIZ-SPRITE-3D.md
// e pelo contrato de correção do AD (30-build/correcoes/SLICE-R1-CHARACTER-SPEC.md, R1-01..R1-12).
// `inferred: true` = o sprite não mostra a peça (costas, espessura, solas...). `false` = forma/cor vistas no frame indicado.
// Valores numéricos do contrato são reconstrução 3D inferida; cada um é calibrável só dentro dos intervalos declarados lá.
import * as THREE from "three";
import { bandOn, box, brim, crescent, ellipsoid, extruded, limb, ribbonOn, ringShell, type CharacterSpec, type PartSpec, type RigLayout, type Ring, type V3 } from "./forge";

/** Parâmetros de aba resolvidos por projeção renderizada (pré-voo R2-02/03; ver 40-verificacao/evidencias/gate-slice-r3/preflight). */
const CABRA_BRIM = { rOut: 0.37, lift: 0.07, ovalZ: 0.46, frontScale: 0.52, dy: -0.05, copaTop: 2.14 };
const REBEL_BRIM = { rOut: 0.3, ovalZ: 0.52, frontScale: 0.65, dy: 0.01, domeRy: 0.25 };
const CABRA_BLADE = { rotX: -0.1, rotZ: -0.55, rotY: -0.6, len: 1.1 };
const part = (id: string, bone: PartSpec["bone"], role: PartSpec["role"], geo: THREE.BufferGeometry, inferred: boolean, evidence: string, doubleSided = false): PartSpec =>
  ({ id, bone, role, geo, inferred, evidence, doubleSided });

/** Gira/posiciona uma geometria construída na origem para o repouso do modelo (a arma é rígida ao osso `weapon`). */
function place(g: THREE.BufferGeometry, at: V3, rotX: number, rotZ: number, rotY = 0): THREE.BufferGeometry {
  const m = new THREE.Matrix4().makeTranslation(at[0], at[1], at[2]).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, rotZ)));
  g.applyMatrix4(m);
  return g;
}
const add = (a: V3, d: V3): V3 => [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// R1-01: rig com ombros mais baixos/largos, pescoço e cabeça recuados; pés no chão, sem deslocar o root.
const CABRA_RIG: RigLayout = {
  hips: [0, 0.88, 0], spine: [0, 1.02, 0], chest: [0, 1.22, 0], neck: [0, 1.63, 0.04], head: [0, 1.70, 0.06],
  shW: [0.36, 1.50, 0.02], elbW: [0.44, 1.23, 0.12], handW: [0.43, 1.03, 0.21],
  shO: [-0.36, 1.50, 0.02], elbO: [-0.43, 1.19, 0.10], handO: [-0.38, 0.99, 0.16],
  thW: [0.15, 0.88, 0], kneeW: [0.17, 0.46, 0.02], footW: [0.18, 0.09, 0.04],
  thO: [-0.15, 0.88, 0], kneeO: [-0.17, 0.46, -0.02], footO: [-0.18, 0.09, -0.02],
};
const REBEL_RIG: RigLayout = { ...CABRA_RIG, elbW: [0.49, 1.24, 0.12], handW: [0.61, 1.04, 0.19] };

// R1-02: perfis (Y, raioX, raioZ) da casca do tronco, repartida entre spine (≤1,22) e chest (≥1,22).
const CABRA_TORSO: Ring[] = [[0.88, 0.25, 0.17], [1.02, 0.245, 0.16], [1.22, 0.285, 0.19], [1.47, 0.32, 0.205], [1.55, 0.27, 0.17]];
const REBEL_TORSO: Ring[] = [[0.88, 0.26, 0.18], [1.02, 0.25, 0.17], [1.22, 0.29, 0.19], [1.47, 0.31, 0.2], [1.55, 0.27, 0.17]];
const SPLIT = 1.22;
const boneOf = (y: number): "spine" | "chest" => (y < SPLIT ? "spine" : "chest");

const SIDE = (r: RigLayout) => [
  { k: "W" as const, sh: r.shW, el: r.elbW, hd: r.handW, th: r.thW, kn: r.kneeW, ft: r.footW },
  { k: "O" as const, sh: r.shO, el: r.elbO, hd: r.handO, th: r.thO, kn: r.kneeO, ft: r.footO },
];

/** Casca do tronco em duas metades ligadas ao mesmo anel de 1,22. */
function torso(out: PartSpec[], id: string, prof: Ring[], role: PartSpec["role"], ev: string): void {
  const k = prof.findIndex(([y]) => y === SPLIT);
  out.push(part(`${id}-baixo`, "spine", role, ringShell(prof.slice(0, k + 1), 12, true, false), false, ev));
  out.push(part(`${id}-alto`, "chest", role, ringShell(prof.slice(k), 12, false, true), false, ev));
}
/** Faixa em anel (cinta, lenço) levemente afastada da casca. */
function shellBand(prof: Ring[], y0: number, y1: number, lift: number): THREE.BufferGeometry {
  const at = (y: number): Ring => {
    for (let i = 0; i < prof.length - 1; i++) if (y >= prof[i][0] && y <= prof[i + 1][0]) { const t = (y - prof[i][0]) / (prof[i + 1][0] - prof[i][0]); return [y, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t + lift, prof[i][2] + (prof[i + 1][2] - prof[i][2]) * t + lift]; }
    return [y, prof[0][1] + lift, prof[0][2] + lift];
  };
  return ringShell([at(y0), at((y0 + y1) / 2), at(y1)], 12, false, false);
}
/** Fita sobre o tronco; se cruza o limite spine/chest é partida em duas, cada metade no seu osso. */
function stripe(out: PartSpec[], id: string, prof: Ring[], a: [number, number], b: [number, number], width: number, lift: number, role: PartSpec["role"], inferred: boolean, ev: string, face: 1 | -1 = 1): void {
  const lo = a[1] <= b[1] ? a : b, hi = a[1] <= b[1] ? b : a;
  if (hi[1] <= SPLIT || lo[1] >= SPLIT) { out.push(part(id, boneOf((a[1] + b[1]) / 2), role, ribbonOn(prof, a, b, width, lift, face), inferred, ev, true)); return; }
  const t = (SPLIT - lo[1]) / (hi[1] - lo[1]);
  const m: [number, number] = [lo[0] + (hi[0] - lo[0]) * t, SPLIT];
  out.push(part(`${id}-baixo`, "spine", role, ribbonOn(prof, lo, m, width, lift, face), inferred, ev, true));
  out.push(part(`${id}-alto`, "chest", role, ribbonOn(prof, m, hi, width, lift, face), inferred, ev, true));
}

/** Pescoço, cabeça (R1-03: mais funda que alta, aba não cobre a face) e nariz. */
function head(out: PartSpec[], what: string, skin: PartSpec["role"]): void {
  out.push(part("pescoco", "neck", skin, limb([0, 1.56, 0.04], [0, 1.76, 0.06], 0.085, 0.08, 8), true, "pescoço oculto pelo lenço"));
  out.push(part("cabeca", "head", skin, ellipsoid([0, 1.88, 0.08], [0.175, 0.2, 0.12], 12, 9), false, `${what}: rosto sob a aba; feições minúsculas não autorizam retrato`));
  out.push(part("nariz", "head", skin, box([0, 1.87, 0.2], [0.035, 0.055, 0.035]), true, "nariz ≤ 0,04 u"));
}

/** Perna e braço comuns; o papel de cor muda por unidade. */
function limbs(out: PartSpec[], r: RigLayout, c: { thigh: PartSpec["role"]; thR0: number; boot: PartSpec["role"]; sleeve: PartSpec["role"]; sleeveR: [number, number]; fore: PartSpec["role"]; foreR: [number, number]; shin?: PartSpec["role"] }): void {
  for (const s of SIDE(r)) {
    out.push(part(`coxa-${s.k}`, `th${s.k}` as const, c.thigh, limb(s.th, s.kn, c.thR0, 0.095, 8), false, "A(S),A(N),B(S),B(SE): duas pernas afuniladas (interior da coxa inferido)"));
    if (c.shin) {
      out.push(part(`canela-${s.k}`, `knee${s.k}` as const, c.shin, limb(s.kn, [s.ft[0], 0.27, s.ft[2]], 0.1, 0.085, 8), false, "B(S),B(SE): calça curta"));
      out.push(part(`bota-${s.k}`, `knee${s.k}` as const, c.boot, limb([s.ft[0], 0.27, s.ft[2]], [s.ft[0], 0.1, s.ft[2]], 0.088, 0.082, 8), false, "B(S),B(N): calçado escuro baixo e tornozelo; sola e tiras inferidas"));
      out.push(part(`pe-${s.k}`, `foot${s.k}` as const, c.boot, ellipsoid([s.ft[0], 0.065, s.ft[2] + 0.07], [0.092, 0.065, 0.19], 8, 5), false, "B(S): ponta do pé; sem salto"));
    } else {
      out.push(part(`bota-${s.k}`, `knee${s.k}` as const, c.boot, limb(s.kn, [s.ft[0], 0.1, s.ft[2]], 0.108, 0.088, 8), false, "A(S),A(SE),A(N): bota alta castanho-vinho; sola/tiras não discerníveis"));
      out.push(part(`pe-${s.k}`, `foot${s.k}` as const, c.boot, ellipsoid([s.ft[0], 0.07, s.ft[2] + 0.07], [0.098, 0.07, 0.2], 8, 5), false, "A(S): ponta do pé; achatado"));
    }
    out.push(part(`braco-${s.k}`, `sh${s.k}` as const, c.sleeve, limb(s.sh, s.el, c.sleeveR[0], c.sleeveR[1], 8), false, "A(SE),A(S),B(S): volume do braço/manga"));
    out.push(part(`antebraco-${s.k}`, `elb${s.k}` as const, c.fore, limb(s.el, s.hd, c.foreR[0], c.foreR[1], 8), true, "antebraço; articulação inferida"));
  }
}

/** Cabra de Gibão: chapéu de aba em U levantada, gibão de couro segmentado, facão largo claro, botas altas. */
export const axeFighter: CharacterSpec = {
  typeId: "axe_fighter",
  displayName: "Cabra de Gibão",
  height: 2.25,
  rig: CABRA_RIG,
  weaponRest: { rotX: 0, rotZ: 0 },
  poseProfile: { idle: { shW: 0.08, shO: 0.08 }, attack: { shWz: 0.2, elbWy: -0.18, elbWz: 0, shOz: -0.16 } },
  build(r) {
    const out: PartSpec[] = [];
    const T = CABRA_TORSO;
    // R1-06: três massas tonais — couro médio (corpo), couro escuro (laterais/baixo/cinta/lenço) e claros restritos (painéis)
    torso(out, "gibao", T, "leatherMid", "A(S),A(SE): massa castanha do tronco; profundidade inferida");
    for (const sgn of [1, -1]) {
      out.push(part(`gibao-lateral-${sgn}-baixo`, "spine", "leather", bandOn(T, 0.9, SPLIT, sgn * 1.15, sgn * 1.6, 0.012), true, "A(S): laterais do gibão em couro escuro", true));
      out.push(part(`gibao-lateral-${sgn}-alto`, "chest", "leather", bandOn(T, SPLIT, 1.46, sgn * 1.15, sgn * 1.6, 0.012), true, "A(S): laterais do gibão em couro escuro", true));
    }
    out.push(part("gibao-barra", "spine", "leatherLight", bandOn(T, 0.89, 0.92, -0.95, 0.95, 0.022), false, "A(S): barra inferior clara do gibão", true));
    for (const x of [-0.11, 0.11]) stripe(out, `gibao-painel-${x}`, T, [x, 1.46], [x, 1.07], 0.035, 0.025, "leatherLight", false, "A(S),A(SE): dois painéis claros verticais; espessura 0,025 u inferida");
    out.push(part("gibao-costas", "chest", "leatherLight", ribbonOn(T, [0, 1.46], [0, 1.1], 0.05, 0.02, -1), true, "A(N): costas existem no atlas; desenho posterior sem mochila, volume inferido", true));
    out.push(part("cinta", "spine", "wine", shellBand(T, 0.97, 1.05, 0.012), false, "A(S),A(N): faixa de cintura; fivela não desenhada"));
    out.push(part("lenco", "chest", "wine", ringShell([[1.53, 0.3, 0.2], [1.6, 0.25, 0.18], [1.67, 0.17, 0.15]], 12, false, false), false, "A(S),A(SE): dobra truncada escura no pescoço (sem colar/balão)"));
    out.push(part("lenco-no", "chest", "wine", box([0, 1.58, 0.19], [0.07, 0.06, 0.05]), true, "nó simples frontal 0,07 u"));
    out.push(part("quadril", "hips", "cabraTrousersShadow", ellipsoid([0, 0.86, 0], [0.26, 0.14, 0.19], 10, 6), true, "tórax/quadril sob a roupa: reconstrução inferida"));
    limbs(out, r, { thigh: "cabraTrousers", thR0: 0.125, boot: "wine", sleeve: "leather", sleeveR: [0.092, 0.082], fore: "leatherMid", foreR: [0.088, 0.075] });
    for (const s of SIDE(r)) {
      // R1-08: punho (cuff) escuro separado da manga + mitene sem dedos com plano superior médio
      out.push(part(`punho-${s.k}`, `hand${s.k}` as const, "wine", ellipsoid(add(s.hd, [0, 0.055, 0]), [0.07, 0.04, 0.065], 8, 4), false, "A(SE): punho escuro separado da manga"));
      out.push(part(`mitene-${s.k}`, `hand${s.k}` as const, "leatherShadow", ellipsoid(add(s.hd, [0, -0.015, 0.015]), [0.065, 0.075, 0.08], 8, 6), false, "A(SE): luva/mitene escura; sem dedos"));
      out.push(part(`mitene-topo-${s.k}`, `hand${s.k}` as const, "leatherMid", ellipsoid(add(s.hd, [0, 0.025, 0.02]), [0.045, 0.022, 0.055], 6, 4), true, "plano superior médio da mitene"));
    }
    const sh = r.shW, el = r.elbW;
    out.push(part("faixa-faccao", "shW", "player", limb(lerp3(sh, el, 0.3), lerp3(sh, el, 0.5), 0.099, 0.097, 8), true, "adaptação de facção (D-009): faixa discreta no braço, sem repintar a roupa"));
    head(out, "A(S),A(SE)", "cabraSkin");
    // R1-04: chapéu em U de frente aberta (frontScale encurta só a aba frontal)
    out.push(part("chapeu-copa", "head", "leatherMid", limb([0, 2.0 + CABRA_BRIM.dy, 0], [0, CABRA_BRIM.copaTop, 0], 0.2, 0.15, 12), false, "A(S),A(SE),A(N): copa alta; concavidade interna inferida"));
    out.push(part("chapeu-faixa", "head", "leatherShadow", limb([0, 2.0 + CABRA_BRIM.dy, 0], [0, 2.055 + CABRA_BRIM.dy, 0], 0.203, 0.203, 12), false, "A(S): faixa/contorno escuro"));
    out.push(part("chapeu-aba", "head", "cabraHat", brim(2.0 + CABRA_BRIM.dy, 0.18, CABRA_BRIM.rOut, CABRA_BRIM.lift, 0, CABRA_BRIM.ovalZ, 24, 2, CABRA_BRIM.frontScale, 0.03), false, "A(S),A(N): abas escuras viradas para cima nos dois lados (U); frente encurtada para abrir o rosto", true));
    // R1-08/09: grip na mitene; lâmina em diagonal projetada (sobe da mão para a direita); mesmo transform para cabo e lâmina
    const grip = add(r.handW, [0, 0, 0.015]);
    const G = (g: THREE.BufferGeometry) => place(g, grip, CABRA_BLADE.rotX, CABRA_BLADE.rotZ, CABRA_BLADE.rotY);
    const shape = (pts: [number, number][], depth: number) => G(extruded(pts.map(([x, y]): [number, number] => [x, y > 0.12 ? 0.12 + (y - 0.12) * CABRA_BLADE.len : y]), depth));
    out.push(part("facao-lamina", "weapon", "metalLight", shape([[-0.045, 0.12], [0.055, 0.12], [0.085, 0.28], [0.075, 0.83], [0.035, 1.07], [-0.045, 0.98]], 0.025), false, "A(S),A(SE): lâmina larga clara oblíqua; comprimento/espessura inferidos. Facão, nunca machado"));
    out.push(part("facao-fio", "weapon", "metalEdge", shape([[0.037, 0.125], [0.055, 0.125], [0.085, 0.28], [0.075, 0.83], [0.035, 1.07], [0.025, 1.0], [0.057, 0.82], [0.067, 0.285]], 0.03), true, "faixa do fio 0,018 u"));
    out.push(part("facao-dorso", "weapon", "bladeBack", shape([[-0.045, 0.12], [-0.027, 0.12], [-0.027, 0.98], [-0.045, 0.98]], 0.03), true, "dorso mais escuro"));
    out.push(part("facao-cabo", "weapon", "leather", G(limb([0, -0.1, 0], [0, 0.14, 0], 0.028, 0.026, 8)), false, "A(SE): empunhadura atravessa a mitene (grip inferido)"));
    return out;
  },
};

/** Retirante: chapéu baixo claro de aba larga, camisa clara, faixas escuras cruzadas, calça cinza-oliva, cabo longo de ponta curva. */
export const rebel: CharacterSpec = {
  typeId: "rebel",
  displayName: "Retirante",
  height: 2.25,
  rig: REBEL_RIG,
  weaponRest: { rotX: 0, rotZ: 0 },
  poseProfile: { idle: { shW: 0.1, shO: 0.1 }, attack: { shWz: 0.32, elbWy: 0, elbWz: 0.1, shOz: -0.26 } },
  build(r) {
    const out: PartSpec[] = [];
    const T = REBEL_TORSO;
    // R1-07: camisa clara (maior massa), pregas laterais e sombra curta; duas fitas finas conformadas ao torso
    torso(out, "camisa", T, "shirt", "B(S),B(SE),B(N): camisa clara; pregas em torno do corpo inferidas");
    for (const sgn of [1, -1]) {
      out.push(part(`camisa-prega-${sgn}-baixo`, "spine", "shirtFold", bandOn(T, 0.9, SPLIT, sgn * 1.2, sgn * 1.6, 0.01), true, "pregas laterais (derivado inferido)", true));
      out.push(part(`camisa-prega-${sgn}-alto`, "chest", "shirtFold", bandOn(T, SPLIT, 1.3, sgn * 1.2, sgn * 1.6, 0.01), true, "pregas laterais (derivado inferido)", true));
      out.push(part(`camisa-sombra-${sgn}`, "chest", "shirtShadow", bandOn(T, 1.34, 1.44, sgn * 1.25, sgn * 1.6, 0.012), true, "sombra curta sob o braço", true));
    }
    const dirOf = (rz: number): [number, number] => [-Math.sin(rz), Math.cos(rz)];
    const L = 0.52;
    for (const [id, c, rz] of [["a", [-0.035, 1.31], 0.52], ["b", [0.035, 1.3], -0.62]] as const) {
      const d = dirOf(rz), a: [number, number] = [c[0] - (d[0] * L) / 2, c[1] - (d[1] * L) / 2], b: [number, number] = [c[0] + (d[0] * L) / 2, c[1] + (d[1] * L) / 2];
      stripe(out, `faixa-${id}`, T, a, b, 0.055, 0.016, "ribbon", false, "B(S),B(SE),B(N): fitas escuras diagonais sobre o torso; sem prova de cartucheira/munição");
      const e: [number, number] = [b[0] - d[0] * 0.05, b[1] - d[1] * 0.05];
      out.push(part(`faixa-${id}-borda`, boneOf(b[1]), "tan", ribbonOn(T, e, b, 0.058, 0.019), true, "borda gasta (≤10% do comprimento)", true));
    }
    stripe(out, "faixa-costas", T, [0.05, 1.12], [-0.05, 1.5], 0.055, 0.016, "ribbon", true, "B(N): desenho posterior; resto fechado com tecido liso", -1);
    out.push(part("lenco", "chest", "scarf", ringShell([[1.53, 0.3, 0.2], [1.6, 0.25, 0.18], [1.67, 0.17, 0.15]], 12, false, false), false, "B(S),B(SE): lenço vinho pequeno seguindo a dobra; nó simples inferido"));
    out.push(part("lenco-no", "chest", "scarf", box([0.05, 1.58, 0.19], [0.07, 0.07, 0.05], [0, 0, 0.4]), true, "nó do lenço"));
    out.push(part("quadril", "hips", "trousers", ellipsoid([0, 0.86, 0], [0.27, 0.14, 0.19], 10, 6), true, "traseiro em volume: reconstrução inferida"));
    limbs(out, r, { thigh: "trousers", thR0: 0.12, boot: "scarf", sleeve: "shirt", sleeveR: [0.098, 0.088], fore: "skin", foreR: [0.07, 0.058], shin: "trousers" });
    for (const s of SIDE(r)) {
      out.push(part(`punho-${s.k}`, `hand${s.k}` as const, "shirtFold", ellipsoid(add(s.hd, [0, 0.06, 0]), [0.075, 0.035, 0.07], 8, 4), true, "punho da manga separado"));
      out.push(part(`mao-${s.k}`, `hand${s.k}` as const, "skin", ellipsoid(add(s.hd, [0, -0.015, 0.01]), [0.065, 0.07, 0.07], 8, 6), false, "B(S): mão; sem dedos"));
    }
    const sh = r.shO, el = r.elbO;
    out.push(part("faixa-faccao", "shO", "enemy", limb(lerp3(sh, el, 0.3), lerp3(sh, el, 0.5), 0.109, 0.107, 8), true, "adaptação de facção (D-009): faixa discreta; camisa não é repintada"));
    head(out, "B(S),B(SE)", "skin");
    // R1-05: calota baixa e aba clara, frente encurtada
    const dome = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(0.2, REBEL_BRIM.domeRy, 0.18); dome.translate(0, 2.0 + REBEL_BRIM.dy, 0.04);
    out.push(part("chapeu-copa", "head", "straw", dome, false, "B(S),B(SE),B(N): copa baixa ocre claro; material palha é inferência"));
    out.push(part("chapeu-banda", "head", "tan", limb([0, 2.0 + REBEL_BRIM.dy, 0.04], [0, 2.05 + REBEL_BRIM.dy, 0.04], 0.205, 0.2, 14), false, "B(S): banda #A4683B"));
    out.push(part("chapeu-aba", "head", "straw", brim(2.0 + REBEL_BRIM.dy, 0.18, REBEL_BRIM.rOut, 0, 0.015, REBEL_BRIM.ovalZ, 24, 2, REBEL_BRIM.frontScale, 0.03), false, "B(S),B(N): aba larga quase horizontal; frente encurtada para abrir o rosto", true));
    // R1-10: cabo em dois trechos passando pelo grip + gancho curvo para fora (+X); mão de pele envolvendo o cabo
    const hx = r.handW[0], hy = r.handW[1], hz = r.handW[2];
    out.push(part("cabo-baixo", "weapon", "woodLight", limb([hx - 0.04, 0.12, hz], [hx, hy, hz], 0.028, 0.028, 8), false, "B(S),B(SE),B(L): cabo alongado; espessura/tipo exatos inferidos. Sem rótulo de arma histórica"));
    out.push(part("cabo-alto", "weapon", "woodLight", limb([hx, hy, hz], [hx + 0.02, 1.22, hz], 0.028, 0.025, 8), false, "B(S),B(SE): cabo até o gancho"));
    out.push(part("cabo-pegada", "weapon", "wood", limb([hx, hy - 0.06, hz], [hx, hy + 0.06, hz], 0.033, 0.033, 8), true, "pegada escurecida onde a mão envolve o cabo"));
    out.push(part("lamina-curva", "weapon", "metalLight", place(crescent(0.18, 0.12, -Math.PI / 2, Math.PI / 2, 0.025, 10), [hx + 0.02, 1.04, hz], 0, 0), false, "B(S),B(SE): ponta curva clara no topo; metal fosco; volume inferido"));
    return out;
  },
};
