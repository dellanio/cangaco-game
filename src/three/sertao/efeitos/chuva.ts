// A chuva do inverno e o po da seca: uma chamada so, com a gota inteira calculada na placa. Cai em pancadas que saem do tick,
// para a mesma partida chover na mesma hora. O risco e fino e ralo de proposito: chuva nao pode esconder tropa nem ordem.
import { PlaneGeometry, ShaderMaterial, Vector4 } from 'three';
import type { IUniform, Scene } from 'three';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';
import { Lote } from '../materia/lote';
import { suave } from '../mundo/distancia';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';

/** Passos entre um humor do ceu e o seguinte. */
const HUMOR = 420;
const GOTAS = 1700;
/** Escolhido para a partida abrir com sol e a primeira pancada chegar com a vila ja andando. */
const SORTEIO = 23;

const humorDoCeu = (n: number): number => { let h = Math.imul(n + SORTEIO, 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Quanto chove no passo, de 0 a 1. `inverno` e o peso da estacao: fora dela o ceu nao abre a torneira. */
export function chuvaNoTick(tick: number, inverno: number): number {
  if (inverno <= 0.3) return 0;
  const t = Math.max(0, tick) / HUMOR; const n = Math.floor(t);
  const humor = humorDoCeu(n) * (1 - suave(0, 1, t - n)) + humorDoCeu(n + 1) * suave(0, 1, t - n);
  return suave(0.44, 0.72, humor) * suave(0.3, 0.8, inverno);
}

/** O chao molha depressa e seca devagar: a media das ultimas pancadas, com a de agora valendo por inteiro. */
export function molhadoNoTick(tick: number, inverno: number): number {
  const agora = chuvaNoTick(tick, inverno);
  let resto = 0;
  for (let i = 1; i <= 6; i += 1) resto = Math.max(resto, chuvaNoTick(tick - i * 120, inverno) * (1 - i / 7));
  return 0.72 * Math.max(agora, resto);
}

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
uniform vec4 uJanela;
attribute vec4 iGota;
varying vec2 vLocal; varying float vForca; varying float vModo;
void main() {
  vec2 tam = uJanela.zw; float px = 1.0 / uPx;
  // a gota mora no mundo, e nao na tela: a camera passa e a chuva fica
  vec2 q = iGota.xy * tam; q += floor((uJanela.xy - q) / tam + 0.5) * tam;
  vLocal = position.xy * 2.0; vForca = 0.0; vModo = 0.0; vec3 p = vec3(q.x, 0.0, q.y);
  if (uChuva > 0.02) {
    vForca = smoothstep(0.0, 0.12, uChuva - iGota.w * 0.85);
    vec2 ch = chaoEAgua(q); float chao = max(ch.r, ch.g);
    if (iGota.w > 0.66) {
      // o pingo no chao: anel que abre e some
      vModo = 1.0; float volta = uTempo * (1.6 + iGota.z) + iGota.z * 13.0; float f = fract(volta);
      vec2 pulo = vec2(fract(sin(floor(volta) * 12.99 + iGota.x * 78.2) * 437.5), fract(sin(floor(volta) * 39.3 + iGota.y * 11.1) * 437.5)) - 0.5;
      p.xz += pulo * 2.0; ch = chaoEAgua(p.xz); chao = max(ch.r, ch.g);
      float raio = max(mix(0.05, ch.g > ch.r ? 0.30 : 0.15, f), 3.5 * px);
      p = vec3(p.x + position.x * 2.0 * raio, chao + 0.03, p.z + position.y * 2.0 * raio);
      vForca *= (1.0 - f) * (ch.g > ch.r ? 1.0 : 0.6);
    } else {
      float f = fract(iGota.z * 7.0 + uTempo * (1.5 + 0.5 * iGota.z)); float alto = (1.0 - f) * 7.5;
      vec3 rumo = normalize(vec3(uVento.x * 0.24, -1.0, uVento.y * 0.24));
      p += vec3(0.0, chao, 0.0) - rumo * alto;
      p += rumo * position.y * (0.70 + 0.45 * iGota.w) + vec3(position.x * px * 2.2, 0.0, 0.0);
      vForca *= smoothstep(0.0, 0.08, f) * 0.85;
    }
  } else if (iGota.w < 0.14) {
    // o po da seca corre rente ao chao, no rumo do vento
    vModo = 2.0; float f = fract(iGota.z + uTempo * 0.11);
    vec2 r = q + uVento * (f - 0.5) * 7.0; float tamanho = mix(0.5, 1.5, f);
    p = vec3(r.x + position.x * tamanho * 1.7, alturaDoChao(r) + 0.18 + position.y * tamanho * 0.5 + f * 0.25, r.y);
    vForca = sin(f * 3.1416) * (1.0 - smoothstep(0.25, 0.6, uVerde));
  }
  // o risco no ar conta pelo chao que ele cobre na tela: senao chovia por cima do que ninguem viu
  vMundo = vec3(p.x, p.y, vModo == 0.0 ? p.z - (p.y - alturaDoChao(q)) * 0.78 : p.z);
  gl_Position = vForca <= 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying vec2 vLocal; varying float vForca; varying float vModo;
void main() {
  // so chove onde ja se conhece: a chuva tambem nao desenha a costa de ninguem
  float sabido = smoothstep(0.42, 0.76, texture2D(uNevoa, vMundo.xz / uMapa).g);
  float a; vec3 cor = vec3(0.66, 0.74, 0.80);
  if (vModo == 0.0) a = (1.0 - abs(vLocal.x)) * smoothstep(1.0, -0.2, vLocal.y) * smoothstep(-1.0, -0.8, vLocal.y) * 0.56;
  else if (vModo == 1.0) { float d = length(vLocal); float w = max(fwidth(d), 0.07); a = (1.0 - smoothstep(w * 0.5, w * 1.5, abs(d - 1.0 + w * 1.6))) * 0.50; }
  else {
    float d = length(vLocal); float n = texture2D(uRuido, vMundo.xz * 0.21 + vec2(vMundo.y * 0.4, 0.0)).r;
    a = smoothstep(1.0, 0.1, d + (n - 0.5) * 0.8) * 0.13; cor = vec3(0.62, 0.47, 0.31);
  }
  gl_FragColor = vec4(cor, a * vForca * sabido);
  if (gl_FragColor.a < 0.004) discard;
  #include <colorspace_fragment>
}`;

export interface Chuva { enquadrar(v: Vista): void; densidade(fracao: number): void; readonly gotas: number; descartar(): void }

export function criarChuva(cena: Scene, a: Ambiente): Chuva {
  const uJanela: IUniform<Vector4> = { value: new Vector4(0, 0, 1, 1) };
  const material = new ShaderMaterial({ uniforms: { ...a, uJanela }, vertexShader: VERTICE, fragmentShader: FRAGMENTO, transparent: true, depthWrite: false, side: 2 });
  const quadro = new PlaneGeometry(1, 1);
  const lote = new Lote(cena, quadro, material, null, { iGota: 4 }, GOTAS);
  lote.malha.renderOrder = 7;
  lote.malha.receiveShadow = false;
  // o numero de ouro espalha sem amontoar, e a mesma gota cai sempre no mesmo lugar
  const g = lote.dados['iGota']!;
  for (let i = 0; i < GOTAS; i += 1) { g[i * 4] = (i * 0.7548776662) % 1; g[i * 4 + 1] = (i * 0.5698402910) % 1; g[i * 4 + 2] = (i * 0.6180339887) % 1; g[i * 4 + 3] = (i * 0.8191725134) % 1; }
  const encher = (n: number): void => { lote.limpar(); for (let i = 0; i < n; i += 1) lote.proximo(); lote.enviar(); };
  encher(GOTAS);
  return {
    enquadrar(v) {
      const r = retanguloVisto(v);
      uJanela.value.set(v.x, v.z + 2, r.x1 - r.x0 + 4, r.z1 - r.z0 + 10);
      lote.malha.visible = a.uChuva.value > 0.02 || a.uVerde.value < 0.6;
    },
    densidade(fracao) { encher(Math.round(GOTAS * Math.min(1, Math.max(0, fracao)))); },
    get gotas() { return lote.quantos; },
    descartar() { lote.descartar(); quadro.dispose(); material.dispose(); },
  };
}
