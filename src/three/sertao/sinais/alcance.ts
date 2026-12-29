// O chao que os atiradores escolhidos cobrem agora: longe demais, perto demais e fora da frente ficam de fora. Quem diz e a
// propria regra (`src/sim/combate.ts`); aqui ela so e perguntada celula a celula.
import { DataTexture, LinearFilter, Mesh, PlaneGeometry, RedFormat, ShaderMaterial, UnsignedByteType, Vector4 } from 'three';
import type { IUniform, Scene } from 'three';
import { gameData } from '../../../sim/data';
import { noAlcance, noArco } from '../../../sim/combate';
import type { Unidade } from '../../../sim/state';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';

export interface CaixaDeCelulas { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }

/** Marca com 255 cada celula em que algum de `quem` acertaria, das que o lado `conhece`. Devolve a caixa do que marcou, ou `null`. `celulas` vem limpa. */
export function cobrirAlcance(quem: readonly Unidade[], largura: number, altura: number, celulas: Uint8Array, conhece: (gx: number, gy: number) => boolean = () => true): CaixaDeCelulas | null {
  const raio = Math.ceil(gameData.combate.aDistancia.alcanceMaximo_tiles);
  let [x0, z0, x1, z1] = [largura, altura, -1, -1];
  const t = { gx: 0, gy: 0 };
  for (const u of quem) {
    for (t.gy = Math.max(0, u.gy - raio); t.gy <= Math.min(altura - 1, u.gy + raio); t.gy += 1) {
      for (t.gx = Math.max(0, u.gx - raio); t.gx <= Math.min(largura - 1, u.gx + raio); t.gx += 1) {
        const i = t.gy * largura + t.gx;
        // o vizinho da fileira ja cobriu quase tudo: so a sobra pergunta a regra
        if (celulas[i] !== 0 || !noAlcance(u, t) || !noArco(u, t) || !conhece(t.gx, t.gy)) continue;
        celulas[i] = 255;
        if (t.gx < x0) x0 = t.gx; if (t.gx > x1) x1 = t.gx;
        if (t.gy < z0) z0 = t.gy; if (t.gy > z1) z1 = t.gy;
      }
    }
  }
  return x1 < 0 ? null : { x0, z0, x1: x1 + 1, z1: z1 + 1 };
}

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
uniform vec4 uCaixa;
void main() {
  vec2 p = mix(uCaixa.xy, uCaixa.zw, uv);
  vMundo = vec3(p.x, alturaDoChao(p) + 0.05, p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.0);
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
uniform sampler2D uAlcance; uniform vec3 uTinta;
void main() {
  // a amostra mora no centro da celula: a meia altura cai na divisa entre a que alcanca e a que nao
  float v = texture2D(uAlcance, vMundo.xz / uMapa).r;
  float w = max(fwidth(v), 1e-4);
  float dentro = smoothstep(0.5 - w, 0.5 + w, v);
  float borda = 1.0 - smoothstep(0.9, 2.1, abs(v - 0.5) / w);
  float risco = smoothstep(0.62, 0.78, abs(fract((vMundo.x - vMundo.z) * 1.1) * 2.0 - 1.0));
  // a linha para na beira do que ja se descobriu: ali ela nao contorna o escuro, so acaba
  float sabido = texture2D(uNevoa, vMundo.xz / uMapa).g;
  float a = max(borda * 0.85 * smoothstep(0.70, 0.92, sabido), dentro * (0.07 + 0.13 * risco) * smoothstep(0.45, 0.75, sabido));
  if (a < 0.004) discard;
  gl_FragColor = vec4(uTinta, a);
  #include <colorspace_fragment>
}`;

export interface CamadaDeAlcance {
  /** Quantas celulas a mancha cobre agora: a prova de que ela foi pintada. */
  readonly celulas: number;
  alcanca(gx: number, gy: number): boolean;
  /** Troca a mancha pela destes atiradores, na posicao e na frente em que vierem. */
  mostrar(quem: readonly Unidade[], conhece?: (gx: number, gy: number) => boolean): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarAlcance(cena: Scene, a: Ambiente): CamadaDeAlcance {
  const { largura, altura } = gameData.mapa;
  const celulas = new Uint8Array(largura * altura);
  const textura = new DataTexture(celulas, largura, altura, RedFormat, UnsignedByteType);
  textura.minFilter = LinearFilter; textura.magFilter = LinearFilter;
  const caixa: IUniform<Vector4> = { value: new Vector4() };
  const material = new ShaderMaterial({
    vertexShader: VERTICE, fragmentShader: FRAGMENTO, transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { ...a, uCaixa: caixa, uAlcance: { value: textura }, uTinta: { value: { r: 1.0, g: 0.62, b: 0.22 } } },
  });
  const plano = new PlaneGeometry(1, 1, 72, 72);
  const malha = new Mesh(plano, material);
  malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.renderOrder = 3; malha.visible = false;
  cena.add(malha);
  let quantas = 0;
  let onde: CaixaDeCelulas | null = null;
  function limpar(): void {
    if (onde !== null) for (let z = onde.z0; z < onde.z1; z += 1) celulas.fill(0, z * largura + onde.x0, z * largura + onde.x1);
    onde = null; quantas = 0; malha.visible = false;
  }
  return {
    get celulas() { return quantas; },
    alcanca: (gx, gy) => celulas[gy * largura + gx] === 255,
    mostrar(quem, conhece) {
      const havia = onde !== null;
      limpar();
      if (quem.length > 0) onde = cobrirAlcance(quem, largura, altura, celulas, conhece);
      if (onde !== null) {
        for (let z = onde.z0; z < onde.z1; z += 1) for (let x = onde.x0; x < onde.x1; x += 1) if (celulas[z * largura + x] !== 0) quantas += 1;
        // uma celula de folga: a borda corre pela divisa de fora
        caixa.value.set(onde.x0 - 1, onde.z0 - 1, onde.x1 + 1, onde.z1 + 1);
        malha.visible = true;
      }
      if (havia || onde !== null) textura.needsUpdate = true;
    },
    reiniciar() { limpar(); textura.needsUpdate = true; },
    descartar() { malha.removeFromParent(); plano.dispose(); material.dispose(); textura.dispose(); },
  };
}
