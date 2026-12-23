// Um anel so de 4.096 particulas para fumaca, poeira, lasca e fagulha. Cada uma escreve seus numeros ao nascer; o caminho e
// conta do shader, no tempo de jogo: pausou o jogo, parou a fumaca. Cheio, morre a mais velha do mesmo pedaco: o golpe tem o dele, e
// nem a fumaca de trinta casas apaga a lasca de quem apanhou.
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import type { Scene } from 'three';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';

export const TETO_DO_ANEL = 4096;
/** Os primeiros lugares do anel, so do golpe. */
export const DO_GOLPE = 1024;
export const JEITO = { bafo: 0, poeira: 1, lasca: 2, fagulha: 3, chama: 4 } as const;

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute vec4 iOnde; attribute vec4 iRumo; attribute vec4 iCor; attribute vec4 iForma;
varying vec2 vQ; varying vec4 vC; varying float vJeito; varying float vK; varying float vSemente;
void main() {
  float idade = uTempo - iOnde.w; float k = idade / iRumo.w;
  vQ = position.xy; vC = iCor; vJeito = iForma.z; vK = k; vSemente = iForma.w;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vMundo = vec3(0.0); return; }
  vec3 p = iOnde.xyz + iRumo.xyz * idade;
  float r = mix(iForma.x, iForma.y, iForma.z < 1.5 ? sqrt(k) : k);
  if (iForma.z > 3.5) {
    // a lingua de fogo nasce larga e some na ponta, deitada pelo vento
    r = iForma.x * (1.0 - 0.45 * k); p.xz += uVento * idade * 0.22;
  } else if (iForma.z < 1.5) {
    // o bafo larga o rumo da chamine e vai com o vento, devagar
    float leve = iForma.z < 0.5 ? 1.0 : 0.35;
    p.xz += uVento * idade * idade * 0.16 * leve;
    p.x += sin(idade * 1.7 + iForma.w * 40.0) * 0.05 * idade;
  } else {
    p.y -= 2.4 * idade * idade;
    float chao = alturaDoChao(p.xz) + 0.02;
    p.y = max(p.y, chao);
  }
  vMundo = p;
  vec4 v = viewMatrix * vec4(p, 1.0);
  float a = iForma.z > 3.5 ? 0.0 : iForma.w * 6.28 + (iForma.z < 1.5 ? idade * 0.35 : idade * 9.0); float c = cos(a); float s = sin(a);
  v.xy += mat2(c, s, -s, c) * position.xy * r * (iForma.z > 3.5 ? vec2(0.80, 1.15) : iForma.z > 1.5 ? vec2(1.0, 0.45) : vec2(1.0));
  gl_Position = projectionMatrix * v;
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying vec2 vQ; varying vec4 vC; varying float vJeito; varying float vK; varying float vSemente;
void main() {
  float d = length(vQ); float a;
  vec3 cor = vC.rgb;
  if (vJeito > 3.5) {
    // a gota de fogo: gorda embaixo, em ponta em cima, comida pelo ruido que sobe
    float alto = vQ.y * 0.5 + 0.5;
    float come = texture2D(uRuido, vec2(vQ.x * 0.16 + vSemente * 5.0, vQ.y * 0.12 - uTempo * 0.42 + vSemente)).r - 0.5;
    float corpo = (0.92 * sqrt(max(0.0, 1.0 - alto)) * smoothstep(0.0, 0.16, alto) - abs(vQ.x + come * 0.55 * alto)) + come * 0.32;
    a = smoothstep(0.0, 0.16, corpo) * smoothstep(0.0, 0.14, vK) * (1.0 - smoothstep(0.62, 1.0, vK));
    cor = mix(vec3(0.62, 0.055, 0.006), vC.rgb, smoothstep(0.05, 0.30, corpo));
    cor = mix(cor, vec3(1.0, 0.60, 0.13), smoothstep(0.26, 0.62, corpo) * (1.0 - alto * 0.7));
  } else if (vJeito < 1.5) {
    if (d > 1.0) discard;
    float nuvem = texture2D(uRuido, vQ * 0.21 + vSemente * 7.0 + vK * 0.05).r * 0.65 + texture2D(uRuido, vQ * 0.55 + vSemente * 3.0).g * 0.35;
    a = smoothstep(1.0, 0.15, d + (nuvem - 0.5) * 0.9);
    a *= smoothstep(0.0, 0.12, vK) * (1.0 - vK) * (1.0 - vK * 0.4);
    // o alto do bafo pega sol
    cor *= 0.86 + 0.30 * smoothstep(-0.7, 0.8, vQ.y + (nuvem - 0.5));
  } else {
    a = step(max(abs(vQ.x), abs(vQ.y)), 0.92) * (1.0 - smoothstep(0.75, 1.0, vK));
    if (vJeito > 2.5) cor = mix(cor, vec3(1.0, 0.9, 0.55), 1.0 - vK);
  }
  a *= vC.a * smoothstep(0.35, 0.8, texture2D(uNevoa, vMundo.xz / uMapa).r);
  if (a < 0.004) discard;
  gl_FragColor = vec4(cor, a);
  #include <colorspace_fragment>
}`;

export class Particulas {
  private readonly geometria = new InstancedBufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly malha: Mesh;
  private readonly atributos: readonly InstancedBufferAttribute[];
  private readonly dados: readonly Float32Array[];
  /** De cada pedaco: o proximo lugar, e a faixa que mudou desde o ultimo envio. */
  private readonly pedacos = [{ x0: 0, x1: DO_GOLPE, proxima: 0, de: DO_GOLPE, ate: 0 }, { x0: DO_GOLPE, x1: TETO_DO_ANEL, proxima: DO_GOLPE, de: TETO_DO_ANEL, ate: 0 }];
  /** Ligado, o que nasce vai para o pedaco do golpe. */
  golpe = false;
  private morreEm = 0;
  private sorte = 1;
  /** Quantas nasceram desde o comeco: diagnostico. */
  nascidas = 0;

  constructor(cena: Scene, a: Ambiente) {
    const plano = new PlaneGeometry(2, 2);
    this.geometria.setIndex(plano.index);
    this.geometria.setAttribute('position', plano.attributes['position']!);
    this.atributos = ['iOnde', 'iRumo', 'iCor', 'iForma'].map((nome) => {
      const at = new InstancedBufferAttribute(new Float32Array(TETO_DO_ANEL * 4), 4);
      at.setUsage(DynamicDrawUsage);
      this.geometria.setAttribute(nome, at);
      return at;
    });
    this.dados = this.atributos.map((at) => at.array as Float32Array);
    this.dados[0]!.fill(-1e6);
    this.dados[1]!.fill(1);
    this.geometria.instanceCount = TETO_DO_ANEL;
    this.material = new ShaderMaterial({ vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms: { ...a }, transparent: true, depthWrite: false });
    this.malha = new Mesh(this.geometria, this.material);
    this.malha.frustumCulled = false; this.malha.matrixAutoUpdate = false; this.malha.renderOrder = 8; this.malha.visible = false;
    cena.add(this.malha);
  }
  /** 0..1, da casa: enfeite nao mexe no sorteio da simulacao. */
  acaso(): number { this.sorte = Math.imul(this.sorte ^ (this.sorte >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((this.sorte ^ (this.sorte >>> 13)) >>> 0) / 4294967296; }
  nascer(agora: number, jeito: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, vida: number, r0: number, r1: number, r: number, g: number, b: number, forca: number): void {
    const c = this.pedacos[this.golpe ? 0 : 1]!;
    const n = c.proxima; const i = n * 4;
    c.proxima = n + 1 < c.x1 ? n + 1 : c.x0;
    const [onde, rumo, cor, forma] = this.dados as [Float32Array, Float32Array, Float32Array, Float32Array];
    onde[i] = x; onde[i + 1] = y; onde[i + 2] = z; onde[i + 3] = agora;
    rumo[i] = vx; rumo[i + 1] = vy; rumo[i + 2] = vz; rumo[i + 3] = vida;
    cor[i] = r; cor[i + 1] = g; cor[i + 2] = b; cor[i + 3] = forca;
    forma[i] = r0; forma[i + 1] = r1; forma[i + 2] = jeito; forma[i + 3] = this.acaso();
    c.de = Math.min(c.de, n); c.ate = Math.max(c.ate, n + 1);
    this.morreEm = Math.max(this.morreEm, agora + vida);
    this.nascidas += 1;
  }
  enviar(agora: number): void {
    this.malha.visible = agora < this.morreEm;
    if (this.pedacos.every((c) => c.ate <= c.de)) return;
    for (const at of this.atributos) {
      at.clearUpdateRanges();
      for (const c of this.pedacos) if (c.ate > c.de) at.addUpdateRange(c.de * 4, (c.ate - c.de) * 4);
      at.needsUpdate = true;
    }
    for (const c of this.pedacos) { c.de = c.x1; c.ate = c.x0; }
  }
  /** Quantas ainda vivem no pedaco do golpe e no do enfeite. Para teste e diagnostico. */
  vivas(agora: number): { golpe: number; enfeite: number } {
    const conta = (c: { readonly x0: number; readonly x1: number }): number => {
      let n = 0;
      for (let i = c.x0; i < c.x1; i += 1) if (agora - this.dados[0]![i * 4 + 3]! < this.dados[1]![i * 4 + 3]!) n += 1;
      return n;
    };
    return { golpe: conta(this.pedacos[0]!), enfeite: conta(this.pedacos[1]!) };
  }
  limpar(): void { this.dados[0]!.fill(-1e6); this.morreEm = 0; for (const c of this.pedacos) { c.de = c.proxima = c.x0; c.ate = c.x1; } }
  descartar(): void { this.malha.removeFromParent(); this.geometria.dispose(); this.material.dispose(); }
}
