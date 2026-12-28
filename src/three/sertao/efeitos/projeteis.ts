// O que voa: pelota do bodoque, pedra de funda, chumbo do bacamarte e pedra da torre. Tudo numa chamada so. A conta do voo e a
// de `src/render/projeteis.ts`; a CPU escreve uma vez por passo e a placa anda com o projetil entre um passo e o outro.
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, ShaderMaterial } from 'three';
import type { IUniform, Scene } from 'three';
import { ALTURA_DO_ARCO } from '../../../render/projeteis';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';
import { Lote } from '../materia/lote';
import type { Alturas } from '../mundo/alturas';
import type { VisaoLocal } from '../ponte/visao-local';
import { bocaDoCano, ondeCai } from './golpes';
import type { Golpe } from './golpes';

interface Jeito {
  /** Meia-grossura da pedra e comprimento do rastro, em celulas. */
  readonly raio: number; readonly rastro: number;
  /** Quanto do arco de `render/projeteis.ts`: o chumbo vai quase reto. */
  readonly arco: number;
  readonly cor: readonly [number, number, number];
  readonly risco: readonly [number, number, number];
}
const JEITOS: Readonly<Record<string, Jeito>> = {
  flecha: { raio: 0.045, rastro: 1.1, arco: 1, cor: [0.30, 0.13, 0.06], risco: [0.93, 0.80, 0.58] },
  funda: { raio: 0.055, rastro: 0.9, arco: 1.1, cor: [0.27, 0.26, 0.23], risco: [0.82, 0.80, 0.72] },
  virote: { raio: 0.035, rastro: 2.2, arco: 0.12, cor: [0.07, 0.07, 0.08], risco: [1.0, 0.72, 0.30] },
  pedraDaTorre: { raio: 0.13, rastro: 0.7, arco: 0.6, cor: [0.30, 0.28, 0.24], risco: [0.80, 0.76, 0.66] },
};
/** De onde sai e onde bate, acima do chao. */
const MAO = 0.62;
const ALTO_DA_TORRE = 1.9;
const PEITO = 0.42;
const TETO = 640;
/** Passos que a pelota errada fica no chao. */
const NO_CHAO = 70;
const TETO_NO_CHAO = 128;

const ATRIBUTOS = { iDe: 4, iPara: 4, iPedra: 4, iRisco: 4, iRastro: 1 } as const;

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute float aParte;
attribute vec4 iDe; attribute vec4 iPara; attribute vec4 iPedra; attribute vec4 iRisco; attribute float iRastro;
uniform float uFracao;
varying float vParte; varying vec4 vCor; varying vec3 vNormal; varying vec2 vQ;
// f negativo: ja caiu, e so espera no chao
vec3 noVoo(float f) { return mix(iDe.xyz, iPara.xyz, f) + vec3(0.0, iRisco.w * sin(3.14159265 * f), 0.0); }
void main() {
  float f = mix(iDe.w, iPara.w, uFracao);
  bool caido = iDe.w > 0.999;
  // de longe nada fica menor que tres pixels
  float raio = max(iPedra.w, 1.5 / uPx);
  vec3 p = noVoo(f); vParte = aParte; vNormal = normal; vQ = position.xy; vCor = vec4(iPedra.rgb, 1.0);
  vec4 v;
  if (aParte < 0.5) {
    float a = caido ? 0.7 : f * 17.0; float c = cos(a); float s = sin(a);
    mat3 rola = mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0);
    vNormal = rola * normal;
    p += rola * position * raio;
    vMundo = p; v = viewMatrix * vec4(p, 1.0);
  } else if (aParte < 1.5) {
    // o rastro: uma fita da pedra para tras, sempre de frente para a tela
    float vao = max(0.01, distance(iDe.xz, iPara.xz));
    float ft = max(0.0, f - position.x * iRastro / vao);
    vec3 q = noVoo(ft); vec3 adiante = noVoo(min(1.0, ft + 0.02));
    vMundo = q; v = viewMatrix * vec4(q, 1.0);
    vec2 rumo = (viewMatrix * vec4(adiante - q, 0.0)).xy; float n = length(rumo);
    vec2 lado = n < 1e-5 ? vec2(0.0) : vec2(-rumo.y, rumo.x) / n;
    // fio, e nao facho: quem se le primeiro e quem atira e quem apanha
    float some = 1.0 - position.x;
    v.xy += lado * position.y * max(raio * 0.5, 0.8 / uPx) * some;
    vCor = vec4(iRisco.rgb, caido ? 0.0 : some * some * 0.6);
  } else {
    // a sombra diz a altura
    vec2 chao = p.xz + position.xy * raio * 1.7;
    vMundo = vec3(chao.x, alturaDoChao(chao) + 0.03, chao.y);
    v = viewMatrix * vec4(vMundo, 1.0);
    vCor = vec4(0.03, 0.025, 0.02, 0.5);
  }
  gl_Position = projectionMatrix * v;
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying float vParte; varying vec4 vCor; varying vec3 vNormal; varying vec2 vQ;
void main() {
  vec4 c = vCor;
  if (vParte < 0.5) c.rgb *= 0.45 + 1.1 * max(0.0, dot(normalize(vNormal), normalize(vec3(0.0, 0.91, 0.41))));
  else if (vParte > 1.5) c.a *= 1.0 - smoothstep(0.35, 1.0, length(vQ));
  // so se ve o que voa por onde este lado enxerga
  c.a *= smoothstep(0.35, 0.8, texture2D(uNevoa, vMundo.xz / uMapa).r);
  if (c.a < 0.01) discard;
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

/** Pedra, fita e sombra numa malha so: `aParte` diz qual e qual. */
function malhaDoVoo(): BufferGeometry {
  const pedra = new IcosahedronGeometry(1, 0).toNonIndexed();
  const nPedra = pedra.attributes['position']!.count;
  const FITA = 6;
  const pos: number[] = [...(pedra.attributes['position']!.array as Float32Array)];
  const nor: number[] = [...(pedra.attributes['normal']!.array as Float32Array)];
  const parte: number[] = Array.from({ length: nPedra }, () => 0);
  const quadro = (qual: number, cantos: readonly (readonly [number, number])[]): void => {
    for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y] = cantos[i]!; pos.push(x, y, 0); nor.push(0, 1, 0); parte.push(qual); }
  };
  for (let i = 0; i < FITA; i += 1) quadro(1, [[i / FITA, -1], [(i + 1) / FITA, -1], [(i + 1) / FITA, 1], [i / FITA, 1]]);
  quadro(2, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  pedra.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aParte', new BufferAttribute(new Float32Array(parte), 1));
  g.setIndex(Array.from({ length: parte.length }, (_, i) => i));
  return g;
}

export interface CamadaDeProjeteis {
  /** Os que voam agora por onde o lado enxerga, e os que ficaram no chao. */
  readonly noAr: number;
  readonly caidos: number;
  sincronizar(estado: GameState, golpes: readonly Golpe[], visao: VisaoLocal): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarProjeteis(cena: Scene, a: Ambiente, fracao: IUniform<number>, acervo: Acervo, alturas: Alturas): CamadaDeProjeteis {
  const material = new ShaderMaterial({ vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms: { ...a, uFracao: fracao }, transparent: true, depthWrite: false, side: 2 });
  const base = malhaDoVoo();
  const lote = new Lote(cena, base, material, null, ATRIBUTOS, TETO);
  lote.malha.receiveShadow = false;
  lote.malha.renderOrder = 7;
  let caidos: { x: number; z: number; arma: string; idade: number }[] = [];
  let noAr = 0;
  const altoDaTorre = acervo.predios.get('watchtower')?.ancoras['tiro']?.y ?? ALTO_DA_TORRE;
  function por(x0: number, y0: number, z0: number, f0: number, x1: number, y1: number, z1: number, f1: number, j: Jeito, arco: number): void {
    const n = lote.proximo();
    if (n < 0) return;
    const i = n * 4; const { iDe, iPara, iPedra, iRisco, iRastro } = lote.dados as Record<keyof typeof ATRIBUTOS, Float32Array>;
    iDe[i] = x0; iDe[i + 1] = y0; iDe[i + 2] = z0; iDe[i + 3] = f0;
    iPara[i] = x1; iPara[i + 1] = y1; iPara[i + 2] = z1; iPara[i + 3] = f1;
    iPedra[i] = j.cor[0]; iPedra[i + 1] = j.cor[1]; iPedra[i + 2] = j.cor[2]; iPedra[i + 3] = j.raio;
    iRisco[i] = j.risco[0]; iRisco[i + 1] = j.risco[1]; iRisco[i + 2] = j.risco[2]; iRisco[i + 3] = arco;
    iRastro[n] = j.rastro;
  }
  return {
    get noAr() { return noAr; },
    get caidos() { return caidos.length; },
    sincronizar(estado, golpes, visao) {
      lote.limpar(); noAr = 0;
      for (const p of estado.projeteis ?? []) {
        const j = JEITOS[p.projetil];
        if (j === undefined) continue;
        const daTorre = p.predio !== undefined;
        const casa = daTorre ? estado.predios.porId[p.predio!] : undefined;
        // a pedra sai do meio do lote da torre; o chumbo, da boca do cano; pelota e pedra, de um palmo a frente da mao
        const de = casa !== undefined ? { x: casa.gx + 1, z: casa.gy + 1 } : { x: p.origem.gx + 0.5, z: p.origem.gy + 0.5 };
        const ate = ondeCai(p, estado);
        const d = Math.hypot(ate.x - de.x, ate.z - de.z) || 1;
        const [ux, uz] = [(ate.x - de.x) / d, (ate.z - de.z) / d];
        const boca = !daTorre && p.projetil === 'virote' ? bocaDoCano(de.x, de.z, ux, uz) : null;
        const [x0, z0] = boca !== null ? [boca.x, boca.z] : daTorre ? [de.x, de.z] : [de.x + ux * 0.25, de.z + uz * 0.25];
        const voo = Math.max(1, p.voo);
        const f0 = Math.min(1, Math.max(0, (voo - p.restantes) / voo)); const f1 = Math.min(1, f0 + 1 / voo);
        por(x0, alturas.em(x0, z0) + (daTorre ? altoDaTorre : boca?.alto ?? MAO), z0, f0, ate.x, alturas.em(ate.x, ate.z) + PEITO, ate.z, f1, j, ALTURA_DO_ARCO * d * j.arco);
        if (visao.vejo(x0 + (ate.x - x0) * f1, z0 + (ate.z - z0) * f1)) noAr += 1;
      }
      let fica = 0;
      for (const c of caidos) { c.idade += 1; if (c.idade < NO_CHAO) caidos[fica++] = c; }
      caidos.length = fica;
      for (const g of golpes) {
        if (g.arma === 'corpo' || (g.tipo !== 'chao' && g.tipo !== 'erro')) continue;
        // passa por quem errou e para um pouco adiante
        const passa = g.tipo === 'erro' ? 0.42 : 0.08;
        if (caidos.length >= TETO_NO_CHAO) caidos.shift();
        caidos.push({ x: g.x + g.dx * passa, z: g.z + g.dz * passa, arma: g.arma, idade: 0 });
      }
      for (const c of caidos) {
        const j = JEITOS[c.arma];
        if (j === undefined) continue;
        const y = alturas.em(c.x, c.z) + j.raio * 0.6 - Math.max(0, (c.idade - NO_CHAO + 12) / 12) * j.raio * 2;
        por(c.x, y, c.z, 1, c.x, y, c.z, 1, j, 0);
      }
      lote.enviar();
    },
    reiniciar() { caidos = []; noAr = 0; lote.limpar(); lote.enviar(); },
    descartar() { lote.descartar(); base.dispose(); material.dispose(); },
  };
}
