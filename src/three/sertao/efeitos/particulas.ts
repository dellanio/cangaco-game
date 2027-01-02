// Um anel so de 4.096 particulas para fumaca, poeira, lasca, fagulha e as marcas do golpe. Cada uma escreve seus numeros ao nascer; o caminho e
// conta do shader, no tempo de jogo: pausou o jogo, parou a fumaca. Cheio, morre a mais velha do mesmo pedaco: o golpe tem o dele, e
// nem a fumaca de trinta casas apaga a lasca de quem apanhou.
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import type { Scene } from 'three';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';
import { CRESCE, CRESCE_ENTRE, JEITO, MARCA_INTEIRA, MIUDO_ENTRE, PISO_DO_MIUDO } from './receitas';

export { JEITO };

export const TETO_DO_ANEL = 4096;
/** Os primeiros lugares do anel, so do golpe. */
export const DO_GOLPE = 1024;

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute vec4 iOnde; attribute vec4 iRumo; attribute vec4 iCor; attribute vec4 iForma;
varying vec2 vQ; varying vec4 vC; varying float vJeito; varying float vK; varying float vSemente;
const float CRESCE = ${CRESCE.toFixed(3)};
void main() {
  float idade = uTempo - iOnde.w; float k = idade / iRumo.w;
  vQ = position.xy; vC = iCor; vJeito = iForma.z; vK = k; vSemente = iForma.w;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vMundo = vec3(0.0); return; }
  vec3 p = iOnde.xyz + iRumo.xyz * idade;
  float r = mix(iForma.x, iForma.y, iForma.z < 1.5 ? sqrt(k) : k);
  bool cova = iForma.z > 10.5; bool marca = iForma.z > 4.5 && !cova; bool chama = iForma.z > 3.5 && !marca; bool nuvem = iForma.z < 1.5;
  // vista de longe, a resposta do golpe cresce: sem isto a lasca tem um ponto e a fumaca do tiro some no chapeu
  if (iForma.z > 0.5 && !chama && !cova) r *= 1.0 + CRESCE * (1.0 - smoothstep(${CRESCE_ENTRE[0].toFixed(1)}, ${CRESCE_ENTRE[1].toFixed(1)}, uPx));
  if (!nuvem && !chama && !marca && !cova) r = max(r, ${PISO_DO_MIUDO.toFixed(2)} / uPx);
  if (!nuvem && !chama) r *= smoothstep(${MIUDO_ENTRE[0].toFixed(1)}, ${MIUDO_ENTRE[1].toFixed(1)}, uPx);
  if (cova) {
    // o furo e do chao: deitado no relevo, embaixo de quem passa por cima. O menos vira a face para o ceu
    float ca = cos(iForma.w * 6.28318); float sa = sin(iForma.w * 6.28318);
    p.xz += mat2(ca, sa, -sa, ca) * (position.xy * r * vec2(1.0, -0.86));
    p.y = alturaDoChao(p.xz) + 0.035;
    vMundo = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); return;
  }
  if (marca) {
    // a marca abre num estalo e fica no lugar
    r *= 0.55 + 0.45 * smoothstep(0.0, 0.22, k);
  } else if (chama) {
    // a lingua de fogo nasce larga e some na ponta, deitada pelo vento
    r = iForma.x * (1.0 - 0.45 * k); p.xz += uVento * idade * 0.22;
  } else if (nuvem) {
    // o bafo larga o rumo da chamine e vai com o vento, devagar
    if (iForma.z == ${JEITO.chamine}) {
      // O jato sobe estreito. Ao esfriar, perde impulso e se dobra com a brisa.
      float mistura = smoothstep(0.0, 0.75, k);
      float redemoinho = sin(uTempo * 1.8 - idade * 2.6 + iOnde.x * 0.73 + iOnde.z);
      p.y -= idade * 0.12 * mistura;
      p.xz += uVento * idade * (0.08 + 0.38 * mistura)
        + vec2(-uVento.y, uVento.x) * redemoinho * mistura * 0.16;
      r = mix(iForma.x, iForma.y, smoothstep(0.0, 0.86, k)) * (1.0 + 0.10 * redemoinho);
    } else {
      float leve = iForma.z < 0.5 ? 1.0 : 0.35;
      p.xz += uVento * idade * idade * 0.16 * leve;
      p.x += sin(idade * 1.7 + iForma.w * 40.0) * 0.05 * idade;
    }
  } else {
    // cai, bate no chao e quica uma vez, mais baixo
    float chao = alturaDoChao(p.xz) + 0.02; float alto = max(0.0, iOnde.y - chao);
    float bate = (iRumo.y + sqrt(iRumo.y * iRumo.y + 9.6 * alto)) / 4.8; float volta = max(0.0, idade - bate);
    p.y = idade < bate ? iOnde.y + iRumo.y * idade - 2.4 * idade * idade : chao + max(0.0, 0.42 * (4.8 * bate - iRumo.y) * volta - 2.4 * volta * volta);
    p.y = max(p.y, chao);
  }
  vMundo = p;
  vec4 v = viewMatrix * vec4(p, 1.0);
  // a marca vira com o golpe (iForma.w e o giro dela) e fica por cima do corpo
  float a = chama ? 0.0 : iForma.w * 6.28318 + (marca ? 0.0 : nuvem ? idade * 0.35 : idade * 9.0); float c = cos(a); float s = sin(a);
  v.xy += mat2(c, s, -s, c) * position.xy * r * (chama ? vec2(0.80, 1.15) : nuvem || marca ? vec2(1.0) : vec2(1.0, 0.45));
  if (marca) v.z += 0.9;
  gl_Position = projectionMatrix * v;
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying vec2 vQ; varying vec4 vC; varying float vJeito; varying float vK; varying float vSemente;
void main() {
  float d = length(vQ); float a;
  vec3 cor = vC.rgb;
  if (vJeito > 10.5) {
    // o furo do tiro perdido: buraco escuro e a terra que saiu dele em volta
    float mao = texture2D(uRuido, vQ * 0.31 + vSemente * 5.0).r - 0.5; float e = d + mao * 0.35;
    // a terra jogada cai mais para um lado, e em torroes: beira de mao, sem desenho que se repita
    float solta = texture2D(uRuido, vQ * 1.15 + vSemente * 3.0).g - 0.5;
    float fora = 0.76 + 0.12 * vQ.x + solta * 0.55;
    if (e > fora) discard;
    cor = mix(vC.rgb * 0.34, vC.rgb * (0.70 + 0.5 * smoothstep(-0.6, 0.6, vQ.y)), smoothstep(0.38, 0.50, e));
    a = mix(1.0, 0.85, step(0.5, e)) * (1.0 - smoothstep(fora - 0.10, fora, e)) * (1.0 - smoothstep(${MARCA_INTEIRA.toFixed(2)}, 1.0, vK));
  } else if (vJeito > 4.5) {
    // o talho da xilogravura: miolo claro, beira escura
    if (d > 1.0) discard;
    float ang = atan(vQ.y, vQ.x); float beira; float miolo;
    if (vJeito < 5.5) {
      // a estrela da pancada: pontas compridas e curtas
      float ponta = pow(abs(cos(ang * 3.5)), 2.2); float curta = pow(abs(sin(ang * 3.5)), 3.0);
      float alcance = 0.34 + 0.62 * ponta + 0.24 * curta;
      beira = 1.0 - smoothstep(alcance - 0.05, alcance, d);
      miolo = 1.0 - smoothstep(alcance * 0.70 - 0.05, alcance * 0.70, d);
    } else if (vJeito > 9.5) {
      // a pedra que quebra: tres cacos abrindo do ponto da batida
      float gomo = (fract(ang / 2.0944 + 0.5) - 0.5) * 2.0944; float anda = d * cos(gomo); float lado = abs(d * sin(gomo));
      float g = 0.30 * (1.0 - abs(anda - 0.52) / 0.46);
      beira = 1.0 - smoothstep(g - 0.05, g, lado);
      miolo = 1.0 - smoothstep(g * 0.62 - 0.05, g * 0.62, lado);
    } else if (vJeito > 8.5) {
      // o jato da bala: um leque de pontas que nasce onde ela entra e abre no rumo do tiro
      vec2 q = vec2(vQ.x + 0.96, vQ.y); float longe = length(q) / 1.92; float abre = abs(atan(q.y, q.x));
      float ponta = pow(abs(cos(abre * 9.0)), 1.6);
      float alcance = (0.34 + 0.66 * ponta) * (1.0 - 0.75 * abre);
      float cabe = 1.0 - smoothstep(0.52, 0.60, abre);
      beira = (1.0 - smoothstep(alcance - 0.05, alcance, longe)) * cabe;
      miolo = (1.0 - smoothstep(alcance * 0.76 - 0.06, alcance * 0.76, longe)) * (1.0 - smoothstep(0.42, 0.50, abre));
    } else if (vJeito > 7.5) {
      // a estocada: ponta comprida no rumo do golpe, com um fio de haste atras
      // a haste recolhe atras da ponta
      float rabo = mix(-1.0, 0.1, smoothstep(0.20, 0.90, vK));
      float g = vQ.x > 0.35 ? 0.24 * (1.0 - vQ.x) / 0.65 : 0.075 * smoothstep(rabo, rabo + 0.4, vQ.x);
      beira = 1.0 - smoothstep(g - 0.05, g, abs(vQ.y));
      miolo = 1.0 - smoothstep(g * 0.55 - 0.04, g * 0.55, abs(vQ.y));
    } else if (vJeito > 6.5) {
      // o talho: um arco fino que corre no sentido do corte, com a cauda sumindo atras da ponta
      vec2 q = vQ - vec2(0.0, -1.15); float r = length(q); float t = atan(q.x, q.y) / 0.70;
      float ponta = mix(-0.55, 1.05, smoothstep(0.0, 0.34, vK)); float cauda = mix(-1.05, 0.25, smoothstep(0.15, 0.90, vK));
      float g = 0.155 * (1.0 - t * t) * smoothstep(cauda, cauda + 0.8, t) * (1.0 - smoothstep(ponta - 0.10, ponta, t));
      beira = (1.0 - smoothstep(g - 0.035, g, abs(r - 1.42))) * step(0.012, g);
      miolo = (1.0 - smoothstep(g * 0.60 - 0.03, g * 0.60, abs(r - 1.42))) * step(0.03, g);
    } else {
      // o risco do erro: uma foice fina, aberta para onde a arma foi
      float abre = 1.0 - smoothstep(0.75, 1.25, abs(ang)); float grosso = 0.23 * abre;
      beira = (1.0 - smoothstep(grosso - 0.05, grosso, abs(d - 0.74))) * step(0.01, abre);
      miolo = (1.0 - smoothstep(grosso * 0.5 - 0.04, grosso * 0.5, abs(d - 0.74))) * step(0.01, abre);
    }
    a = beira * (1.0 - smoothstep(${MARCA_INTEIRA.toFixed(2)}, 1.0, vK));
    cor = mix(vec3(0.045, 0.024, 0.016), vC.rgb, miolo);
  } else if (vJeito > 3.5) {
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
    a = 1.0 - smoothstep(0.15, 1.0, d + (nuvem - 0.5) * 0.9);
    if (vJeito == ${JEITO.chamine}) {
      cor *= mix(vec3(0.65, 0.61, 0.59), vec3(1.21, 1.22, 1.26), smoothstep(0.0, 0.52, vK));
      a *= 1.0 - 0.28 * uChuva;
    }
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
  nascer(agora: number, jeito: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, vida: number, r0: number, r1: number, r: number, g: number, b: number, forca: number, giro: number | null = null): void {
    const c = this.pedacos[this.golpe ? 0 : 1]!;
    const n = c.proxima; const i = n * 4;
    c.proxima = n + 1 < c.x1 ? n + 1 : c.x0;
    const [onde, rumo, cor, forma] = this.dados as [Float32Array, Float32Array, Float32Array, Float32Array];
    onde[i] = x; onde[i + 1] = y; onde[i + 2] = z; onde[i + 3] = agora;
    rumo[i] = vx; rumo[i + 1] = vy; rumo[i + 2] = vz; rumo[i + 3] = vida;
    cor[i] = r; cor[i + 1] = g; cor[i + 2] = b; cor[i + 3] = forca;
    forma[i] = r0; forma[i + 1] = r1; forma[i + 2] = jeito; forma[i + 3] = giro ?? this.acaso();
    c.de = Math.min(c.de, n); c.ate = Math.max(c.ate, n + 1);
    this.morreEm = Math.max(this.morreEm, agora + vida);
    this.nascidas += 1;
  }
  enviar(agora: number): void {
    this.malha.visible = agora < this.morreEm;
    // malha apagada nao vai para a placa: a faixa espera marcada, senao a limpeza da troca de partida se perde e o golpe velho volta
    if (!this.malha.visible) return;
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
