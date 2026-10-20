// CharacterSpec do PIANCÓ: Cabra de Gibão (axe_fighter) e Retirante (rebel), guiados por 20-spec/design/MATRIZ-SPRITE-3D.md.
// `inferred: true` = o sprite não mostra a peça (costas, espessura, solas...). `false` = forma/cor vistas no frame indicado.
// Proporção atarracada dos sprites: tronco largo, pernas curtas, cabeça grande (H 2,25 u; cabeça 0,42; ombros ≈0,85).
import * as THREE from "three";
import { BASE_RIG, box, brim, crescent, ellipsoid, extruded, limb, panel, type CharacterSpec, type PartSpec, type RigLayout, type V3 } from "./forge";

const part = (id: string, bone: PartSpec["bone"], role: PartSpec["role"], geo: THREE.BufferGeometry, inferred: boolean, evidence: string, doubleSided = false): PartSpec =>
  ({ id, bone, role, geo, inferred, evidence, doubleSided });

/** Gira/posiciona uma geometria construída na origem para o repouso do modelo (a arma é rígida ao osso `weapon`). */
function place(g: THREE.BufferGeometry, at: V3, rotX: number, rotZ: number): THREE.BufferGeometry {
  const m = new THREE.Matrix4().makeTranslation(at[0], at[1], at[2]).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, 0, rotZ)));
  g.applyMatrix4(m);
  return g;
}

const SIDE = (r: RigLayout) => [
  { k: "W" as const, sh: r.shW, el: r.elbW, hd: r.handW, th: r.thW, kn: r.kneeW, ft: r.footW },
  { k: "O" as const, sh: r.shO, el: r.elbO, hd: r.handO, th: r.thO, kn: r.kneeO, ft: r.footO },
];

const head = (out: PartSpec[], what: string): void => {
  out.push(part("pescoco", "neck", "skin", limb([0, 1.44, 0], [0, 1.6, 0], 0.09, 0.085, 8), true, "pescoço oculto pelo lenço"));
  out.push(part("cabeca", "head", "skin", ellipsoid([0, 1.77, 0], [0.195, 0.225, 0.205], 12, 9), false, `${what}: rosto sob a aba; feições minúsculas não autorizam retrato`));
  out.push(part("nariz", "head", "skin", box([0, 1.75, 0.19], [0.045, 0.07, 0.06]), true, "nariz ≤ 0,04 u"));
};

/** Cabra de Gibão: chapéu de aba em U levantada, gibão de couro segmentado, facão largo claro, botas altas. */
export const axeFighter: CharacterSpec = {
  typeId: "axe_fighter",
  displayName: "Cabra de Gibão",
  height: 2.25,
  rig: BASE_RIG,
  weaponRest: { rotX: 0, rotZ: 0 },
  build(r) {
    const out: PartSpec[] = [];
    out.push(part("gibao-baixo", "spine", "cabraBrown", limb([0, 0.8, 0], [0, 1.16, 0], 0.29, 0.32, 12, 0.8), false, "A(S),A(SE): massa castanha do tronco"));
    out.push(part("gibao-alto", "chest", "cabraBrown", limb([0, 1.14, 0], [0, 1.5, 0], 0.32, 0.35, 12, 0.78), false, "A(S),A(SE): gibão; profundidade do torso inferida"));
    for (const [a, l] of [[-0.3, 0.6], [0.34, 0.6], [-0.94, 0.6]] as const) out.push(part(`gibao-painel-${a}`, "chest", "leatherLight", panel(1.17, 1.47, 0.345, 0.375, 0.78, a, l), false, "A(S),A(SE): painéis/costuras claras do gibão (espessura 0,025 u inferida)", true));
    out.push(part("gibao-costas", "chest", "leatherLight", panel(1.17, 1.47, 0.345, 0.375, 0.78, Math.PI - 0.5, 1.0), true, "A(N): costas existem no atlas; desenho posterior sem mochila, volume inferido", true));
    const collar = new THREE.TorusGeometry(0.2, 0.05, 6, 14); collar.rotateX(Math.PI / 2); collar.scale(1, 1, 0.82); collar.translate(0, 1.5, 0);
    out.push(part("lenco", "chest", "wine", collar, false, "A(S),A(SE): massa escura no pescoço; nó/costura inferidos"));
    out.push(part("cinta", "spine", "wine", limb([0, 0.9, 0], [0, 1.0, 0], 0.285, 0.29, 12, 0.79), false, "A(S),A(N): faixa de cintura; fivela não desenhada"));
    out.push(part("quadril", "hips", "trousers", ellipsoid([0, 0.8, 0], [0.27, 0.15, 0.2]), true, "tórax/quadril sob a roupa: reconstrução inferida"));
    for (const s of SIDE(r)) {
      out.push(part(`coxa-${s.k}`, `th${s.k}` as const, "trousers", limb(s.th, s.kn, 0.13, 0.105, 8), false, "A(S),A(N): duas pernas afuniladas (interior da coxa inferido)"));
      out.push(part(`bota-${s.k}`, `knee${s.k}` as const, "wine", limb([s.kn[0], 0.44, 0], [s.ft[0], 0.1, 0], 0.108, 0.088, 8), false, "A(S),A(SE),A(N): bota alta castanho-vinho; sola/tiras não discerníveis"));
      out.push(part(`pe-${s.k}`, `foot${s.k}` as const, "wine", ellipsoid([s.ft[0], 0.07, 0.07], [0.098, 0.07, 0.2], 10, 7), false, "A(S): ponta do pé; achatado"));
      out.push(part(`braco-${s.k}`, `sh${s.k}` as const, "cabraBrown", limb(s.sh, s.el, 0.092, 0.082, 8), false, "A(SE),A(S): volume do braço"));
      out.push(part(`antebraco-${s.k}`, `elb${s.k}` as const, "leatherMid", limb(s.el, s.hd, 0.088, 0.075, 8), true, "A(SE): antebraço; articulação inferida"));
      out.push(part(`punho-${s.k}`, `hand${s.k}` as const, "wine", ellipsoid([s.hd[0], s.hd[1] - 0.02, s.hd[2]], [0.075, 0.085, 0.07], 8, 6), false, "A(SE): luva/punho escuro; mitene sem dedos"));
    }
    out.push(part("faixa-faccao", "shW", "player", limb([r.shW[0], 1.36, 0], [r.shW[0] + 0.01, 1.27, 0], 0.099, 0.095, 8), true, "adaptação de facção (D-009): faixa discreta no braço, sem repintar a roupa"));
    head(out, "A(S),A(SE)");
    out.push(part("chapeu-copa", "head", "cabraBrown", limb([0, 1.92, 0], [0, 2.25, 0], 0.23, 0.17, 12), false, "A(S),A(SE),A(N): copa alta castanha; concavidade interna inferida"));
    out.push(part("chapeu-faixa", "head", "leatherShadow", limb([0, 1.92, 0], [0, 2.0, 0], 0.228, 0.228, 12), false, "A(S): faixa/contorno escuro"));
    out.push(part("chapeu-aba", "head", "cabraHat", brim(1.92, 0.2, 0.495, 0.26, 0, 0.64, 32, 3), false, "A(S),A(N): abas escuras viradas para cima nos dois lados (U); espessura 0,035 inferida", true));
    // facão: lâmina larga e clara, cabo de madeira; ~41° acima da horizontal para +X (como no frame S/SE)
    const blade = extruded([[-0.05, 0.17], [0.15, 0.2], [0.22, 0.55], [0.17, 0.92], [0.02, 1.12], [-0.05, 0.92]], 0.04);
    out.push(part("facao-lamina", "weapon", "metalLight", place(blade, r.handW, 0.22, -0.85), false, "A(S),A(SE): lâmina larga clara oblíqua; comprimento/espessura inferidos. Facão, nunca machado"));
    out.push(part("facao-cabo", "weapon", "wood", place(limb([0, -0.05, 0], [0, 0.21, 0], 0.032, 0.03, 8), r.handW, 0.22, -0.85), false, "A(SE): empunhadura; mão envolve o cabo (sistema de pegada inferido)"));
    return out;
  },
};

/** Retirante: chapéu baixo claro de aba larga, camisa clara, faixas escuras cruzadas, calça cinza-oliva, cabo longo de ponta curva. */
export const rebel: CharacterSpec = {
  typeId: "rebel",
  displayName: "Retirante",
  height: 2.25,
  rig: { ...BASE_RIG, elbW: [0.5, 1.12, 0.05], handW: [0.7, 0.9, 0.1] },
  weaponRest: { rotX: 0, rotZ: 0 },
  build(r) {
    const out: PartSpec[] = [];
    out.push(part("camisa-baixo", "spine", "shirt", limb([0, 0.8, 0], [0, 1.16, 0], 0.28, 0.31, 12, 0.8), false, "B(S),B(SE),B(N): camisa clara; pregas em torno do corpo inferidas"));
    out.push(part("camisa-alto", "chest", "shirt", limb([0, 1.14, 0], [0, 1.5, 0], 0.31, 0.33, 12, 0.78), false, "B(S),B(SE),B(N): camisa clara"));
    for (const rz of [0.6, -0.6]) out.push(part(`faixa-diagonal-${rz}`, "chest", "wine", box([0, 1.3, 0.254], [0.085, 0.62, 0.025], [0, 0, rz]), false, "B(S),B(SE),B(N): fitas escuras diagonais; sem prova de cartucheira/munição"));
    out.push(part("faixa-costas", "chest", "wine", box([0, 1.3, -0.254], [0.085, 0.62, 0.025], [0, 0, 0.6]), true, "B(N): desenho posterior; resto fechado com tecido liso"));
    const knot = new THREE.TorusGeometry(0.2, 0.05, 6, 14); knot.rotateX(Math.PI / 2); knot.scale(1, 1, 0.85); knot.translate(0, 1.5, 0);
    out.push(part("lenco", "chest", "scarf", knot, false, "B(S),B(SE): lenço vinho; nó simples inferido"));
    out.push(part("lenco-no", "chest", "scarf", box([0.06, 1.45, 0.19], [0.08, 0.1, 0.06], [0, 0, 0.4]), true, "nó do lenço"));
    out.push(part("quadril", "hips", "trousers", ellipsoid([0, 0.8, 0], [0.27, 0.15, 0.2]), true, "traseiro em volume: reconstrução inferida"));
    for (const s of SIDE(r)) {
      out.push(part(`coxa-${s.k}`, `th${s.k}` as const, "trousers", limb(s.th, s.kn, 0.125, 0.1, 8), false, "B(S),B(SE): calça escura, pernas estreitas sem armadura"));
      out.push(part(`canela-${s.k}`, `knee${s.k}` as const, "trousers", limb([s.kn[0], 0.44, 0], [s.ft[0], 0.26, 0], 0.1, 0.085, 8), false, "B(S),B(SE): calça curta"));
      out.push(part(`bota-${s.k}`, `knee${s.k}` as const, "scarf", limb([s.ft[0], 0.27, 0], [s.ft[0], 0.1, 0], 0.088, 0.082, 8), false, "B(S),B(N): calçado escuro baixo e tornozelo; sola e tiras inferidas"));
      out.push(part(`pe-${s.k}`, `foot${s.k}` as const, "scarf", ellipsoid([s.ft[0], 0.065, 0.07], [0.092, 0.065, 0.19], 10, 7), false, "B(S): ponta do pé; sem salto"));
      out.push(part(`manga-${s.k}`, `sh${s.k}` as const, "shirt", limb(s.sh, s.el, 0.098, 0.088, 8), false, "B(S),B(SE),B(N): manga clara"));
      out.push(part(`antebraco-${s.k}`, `elb${s.k}` as const, "skin", limb(s.el, s.hd, 0.07, 0.058, 8), true, "B(S): antebraço castanho; articulação inferida"));
      out.push(part(`mao-${s.k}`, `hand${s.k}` as const, "skin", ellipsoid([s.hd[0], s.hd[1] - 0.02, s.hd[2]], [0.06, 0.07, 0.06], 8, 6), false, "B(S): mão; sem dedos"));
    }
    out.push(part("faixa-faccao", "shO", "enemy", limb([r.shO[0], 1.37, 0], [r.shO[0] - 0.01, 1.28, 0], 0.109, 0.105, 8), true, "adaptação de facção (D-009): faixa discreta; camisa não é repintada"));
    head(out, "B(S),B(SE)");
    const dome = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(0.235, 0.32, 0.235); dome.translate(0, 1.93, 0);
    out.push(part("chapeu-copa", "head", "straw", dome, false, "B(S),B(SE),B(N): copa baixa ocre claro; material palha é inferência"));
    out.push(part("chapeu-banda", "head", "tan", limb([0, 1.93, 0], [0, 2.02, 0], 0.245, 0.236, 14), false, "B(S): banda #A4683B"));
    out.push(part("chapeu-aba", "head", "straw", brim(1.93, 0.21, 0.525, 0.0, 0.05, 0.74, 32, 3), false, "B(S),B(N): aba larga quase horizontal 1,05 u", true));
    // cabo longo plantado no solo + lâmina curva separada no topo; mão do lado W (Ø 0,06: levemente acima dos 0,045 do GDD para ler a 48 px — risco registrado)
    const hx = r.handW[0], hz = r.handW[2];
    out.push(part("cabo", "weapon", "leatherLight", limb([hx, 0.03, hz], [hx, 1.12, hz], 0.035, 0.035, 8), false, "B(S),B(SE),B(L): cabo alongado; espessura/tipo exatos inferidos. Sem rótulo de arma histórica"));
    out.push(part("lamina-curva", "weapon", "metalLight", place(crescent(0.31, 0.2, -0.3, 3.9, 0.05, 16), [hx - 0.28, 1.08, hz], 0, 0), false, "B(S),B(SE): ponta curva clara no topo; metal fosco"));
    return out;
  },
};
