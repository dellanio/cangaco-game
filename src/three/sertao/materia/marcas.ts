// Marcas no chao: sombra de contato, anel de selecao, planta, destino. Cada uma e um quadro deitado no relevo com a forma
// desenhada no shader, entao a borda tem sempre a mesma espessura na tela.
import { NormalBlending, PlaneGeometry, ShaderMaterial } from 'three';
import type { IUniform, Scene } from 'three';
import { GLSL_AMBIENTE } from './ambiente';
import type { Ambiente } from './ambiente';
import { Lote } from './lote';

export const MARCA = { mancha: 0, anel: 1, lote: 2, destino: 3, seta: 4, recusa: 5, celula: 6, cal: 7, rua: 8, sulco: 9, mira: 10, reza: 11, lado: 12 } as const;
export type TipoDeMarca = keyof typeof MARCA;

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute vec4 iDe; attribute vec4 iForma; attribute vec4 iCor; attribute vec2 iMais;
uniform float uFracao;
varying vec2 vLocal; varying vec2 vMeia; varying vec4 vTinta; varying float vTipo; varying vec2 vMais;
void main() {
  // a marcacao de rua e de roca encosta na da celula vizinha: nada dela passa da borda
  float folga = iForma.w == 0.0 ? iMais.x : iForma.w > 7.5 && iForma.w < 9.5 ? 0.0 : 0.12;
  vec2 q = position.xz * (iForma.xy + folga);
  float c = cos(iForma.z); float s = sin(iForma.z);
  vec2 centro = mix(iDe.xy, iDe.zw, uFracao);
  vec2 p = centro + vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  vMundo = vec3(p.x, alturaDoChao(p) + 0.022 + iForma.w * 0.002, p.y);
  vLocal = q; vMeia = iForma.xy; vTinta = iCor; vTipo = iForma.w; vMais = iMais;
  gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.0);
}`;

const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying vec2 vLocal; varying vec2 vMeia; varying vec4 vTinta; varying float vTipo; varying vec2 vMais;
/** Traco de espessura fixa em pixels em volta de d = 0. */
float traco(float d, float px) { float w = fwidth(d); return 1.0 - smoothstep(px * 0.5 - 0.5, px * 0.5 + 0.5, abs(d) / max(w, 1e-5)); }
float dentro(float d) { return 1.0 - smoothstep(-0.5, 0.5, d / max(fwidth(d), 1e-5)); }
/** 1 perto das beiras marcadas em bits (norte 1, leste 2, sul 4, oeste 8), na celula de lado 1. */
float beira(int bits, float recuo, float meia) {
  float d = 9.0;
  if ((bits & 1) != 0) d = min(d, abs(vLocal.y + 0.5 - recuo));
  if ((bits & 2) != 0) d = min(d, abs(vLocal.x - 0.5 + recuo));
  if ((bits & 4) != 0) d = min(d, abs(vLocal.y - 0.5 + recuo));
  if ((bits & 8) != 0) d = min(d, abs(vLocal.x + 0.5 - recuo));
  float w = max(fwidth(vLocal.x), 1e-5);
  // de longe a linha engrossa para nao sumir no pixel
  float m = max(meia, w * 0.8);
  return 1.0 - smoothstep(m, m + w * 1.2, d);
}
/** Quanto da volta ja correu neste ponto: 0 no norte, no sentido do relogio. */
float volta() { return fract(atan(vLocal.x, -vLocal.y) / 6.2831853 + 1.0); }
float caixa(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  int tipo = int(vTipo + 0.5);
  float a = 0.0; vec3 cor = vTinta.rgb;
  if (tipo == 0) {
    float d = caixa(vLocal, vMeia, min(vMeia.x, vMeia.y));
    float k = 1.0 - clamp(d / vMais.x, 0.0, 1.0);
    a = k * k * (3.0 - 2.0 * k);
  } else if (tipo == 1) {
    float d = length(vLocal) - vMeia.x;
    float forte = traco(d, 2.4); float fora = traco(d - fwidth(d) * 2.2, 2.0);
    a = max(forte, fora * 0.75) + dentro(d) * 0.13;
    cor = mix(vTinta.rgb, vec3(0.88, 0.97, 1.0), forte);
    // o pedaco que falta no anel e a vida que falta no homem: fica so o fio escuro
    if (volta() < vMais.x) { cor = vec3(0.03, 0.02, 0.015); a = traco(d, 1.6) * 0.75; }
  } else if (tipo == 2 || tipo == 5) {
    float d = caixa(vLocal, vMeia, 0.06);
    float tracejado = tipo == 5 ? 1.0 : 1.0;
    a = traco(d, 3.0) * tracejado + dentro(d) * 0.16;
    // a recusa tem hachura: nao depende so da cor
    if (tipo == 5) a = max(a, dentro(d) * 0.42 * smoothstep(0.35, 0.65, abs(fract((vMundo.x + vMundo.z) * 2.2) * 2.0 - 1.0)));
  } else if (tipo == 3) {
    float t = vMais.x; float r = length(vLocal);
    float d = r - vMeia.x * mix(1.0, 0.45, clamp(t * 2.5, 0.0, 1.0));
    a = traco(d, 3.0);
    vec2 q = abs(vLocal); float pino = max(q.x, q.y) - vMeia.x * 0.16;
    a = max(a, dentro(pino)) * (1.0 - smoothstep(0.65, 1.0, t));
  } else if (tipo == 4) {
    // a ponta aponta para +z local
    vec2 q = vLocal / vMeia;
    float d = max(abs(q.x) * 1.15 + q.y * 0.85 - 0.62, -q.y - 0.62 + abs(q.x) * 0.55) * vMeia.x;
    a = dentro(d); cor = mix(vTinta.rgb, vec3(0.05), dentro(d) * (1.0 - dentro(d + 0.035)) * 0.8);
  } else if (tipo == 10) {
    // a mira: so os quatro cantos do quadro
    float d = caixa(vLocal, vMeia, 0.03); vec2 q = vMeia - abs(vLocal);
    float canto = step(max(q.x, q.y), min(vMeia.x, vMeia.y) * 0.62);
    a = traco(d, 4.0) * canto; cor = mix(vec3(0.05, 0.02, 0.01), vTinta.rgb, traco(d, 2.6));
  } else if (tipo == 11) {
    // a reza fecha a volta em torno de quem vai mudar de lado
    float d = length(vLocal) - vMeia.x;
    a = max(traco(d, 4.0) * step(volta(), vMais.x), traco(d, 1.4) * 0.45);
  } else if (tipo == 12) {
    // o risco do bando: redondo, divisa em V, faixa dupla e losango. Barra reta nao serve: no pe do homem ela se le como barra de
    // vida. A borda clara mostra a forma tambem em cinza
    vec2 q = vLocal / vMeia; int qual = int(vMais.x + 0.5); float d;
    if (qual == 0) d = (length(q) - 0.92) * 0.80;
    else if (qual == 1) d = max(abs(q.y - 0.52 + abs(q.x) * 1.25) - 0.42, abs(q.x) - 0.94) * 0.62;
    else if (qual == 2) d = caixa(vec2(q.x, abs(q.y) - 0.60), vec2(0.94, 0.27), 0.10);
    else d = (abs(q.x) * 0.85 + abs(q.y) - 0.92) * 0.70;
    d *= vMeia.y;
    float w = max(fwidth(vLocal.y), 1e-5);
    float miolo = 1.0 - smoothstep(-0.5, 0.5, d / w); float borda = 1.0 - smoothstep(-0.5, 0.5, (d - 1.1 * w) / w);
    cor = mix(vec3(0.86, 0.74, 0.52), vTinta.rgb, miolo * 0.92); a = borda * mix(0.50, 0.95, 1.0 - smoothstep(40.0, 74.0, uPx));
  } else if (tipo == 7) {
    // a planta riscada a cal no chao: a linha falha onde a mao falhou
    float d = abs(caixa(vLocal, vMeia, 0.02));
    float mao = texture2D(uRuido, vMundo.xz * 0.9).g;
    a = (1.0 - smoothstep(0.022, 0.055, d)) * smoothstep(0.22, 0.52, mao + 0.12);
  } else if (tipo == 8) {
    // a rua marcada: a terra riscada por dentro clareia conforme a calha anda, e a cal tracejada corre nas beiras
    float mao = texture2D(uRuido, vMundo.xz * 0.9).g;
    float corre = step(0.36, fract((vMundo.x + vMundo.z) * 1.5));
    float linha = beira(int(vMais.x + 0.5), 0.09, 0.028) * corre * smoothstep(0.16, 0.42, mao + 0.12);
    float terra = 0.20 + 0.34 * vMais.y;
    cor = mix(vec3(0.50, 0.38, 0.25), vTinta.rgb, linha);
    a = max(linha * 0.95, terra * (0.75 + 0.5 * mao));
  } else if (tipo == 9) {
    // a roca marcada: sulco escuro com o lombo claro do lado, deitado no milho e em pe na cana
    float s = (vMais.y > 0.5 ? vMundo.x : vMundo.z) * 3.0;
    float onda = sin(s * 6.2832 + sin((vMais.y > 0.5 ? vMundo.z : vMundo.x) * 2.3) * 0.35);
    float mao = texture2D(uRuido, vMundo.xz * 0.9).g;
    float linha = beira(int(vMais.x + 0.5), 0.08, 0.026) * smoothstep(0.16, 0.42, mao + 0.12);
    cor = mix(mix(vec3(0.115, 0.075, 0.045), vec3(0.46, 0.34, 0.21), smoothstep(-0.35, 0.65, onda)), vTinta.rgb, linha);
    a = max(linha * 0.95, 0.62);
  } else {
    float d = caixa(vLocal, vMeia, 0.10);
    a = dentro(d) * 0.42 + traco(d, 2.0) * 0.6;
  }
  vec2 n = texture2D(uNevoa, vMundo.xz / uMapa).rg;
  a *= vTinta.a * smoothstep(0.22, 0.6, n.g);
  if (a < 0.004) discard;
  gl_FragColor = vec4(cor, min(a, 1.0));
  #include <colorspace_fragment>
}`;

const ATRIBUTOS = { iDe: 4, iForma: 4, iCor: 4, iMais: 2 } as const;

export class Marcas {
  private readonly material: ShaderMaterial;
  private readonly plano: PlaneGeometry;
  private readonly lote: Lote;

  /** `divisoes`: quantas vezes o quadro se dobra para deitar no relevo. `ordem`: quem pinta por cima. */
  constructor(cena: Scene, a: Ambiente, fracao: IUniform<number>, teto: number, divisoes: number, ordem: number, porCima: boolean) {
    this.material = new ShaderMaterial({
      vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms: { ...a, uFracao: fracao },
      transparent: true, depthWrite: false, depthTest: !porCima, blending: NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.plano = new PlaneGeometry(2, 2, divisoes, divisoes).rotateX(-Math.PI / 2) as PlaneGeometry;
    this.lote = new Lote(cena, this.plano, this.material, null, ATRIBUTOS, teto);
    this.lote.malha.receiveShadow = false;
    this.lote.malha.renderOrder = ordem;
  }
  get quantos(): number { return this.lote.quantos; }
  limpar(): void { this.lote.limpar(); }
  por(tipo: number, x0: number, z0: number, x1: number, z1: number, meiaX: number, meiaZ: number, giro: number, r: number, g: number, b: number, forca: number, mais = 0, jeito = 0): void {
    const n = this.lote.proximo();
    if (n < 0) return;
    const i = n * 4; const { iDe, iForma, iCor, iMais } = this.lote.dados as Record<keyof typeof ATRIBUTOS, Float32Array>;
    iDe[i] = x0; iDe[i + 1] = z0; iDe[i + 2] = x1; iDe[i + 3] = z1;
    iForma[i] = meiaX; iForma[i + 1] = meiaZ; iForma[i + 2] = giro; iForma[i + 3] = tipo;
    iCor[i] = r; iCor[i + 1] = g; iCor[i + 2] = b; iCor[i + 3] = forca;
    iMais[n * 2] = mais; iMais[n * 2 + 1] = jeito;
  }
  enviar(): void { this.lote.enviar(); }
  descartar(): void { this.lote.descartar(); this.plano.dispose(); this.material.dispose(); }
}
