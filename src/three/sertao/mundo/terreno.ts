// O chao: uma grade de setores de 16 x 16 celulas desenhada numa chamada, com seis solos, rua, rocado e terreiro no shader.
import { DataTexture, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, PlaneGeometry, RedFormat, UnsignedByteType } from 'three';
import type { IUniform, Scene } from 'three';
import { criarMaterial } from '../materia/material';
import type { Trechos } from '../materia/material';
import type { Ambiente } from '../materia/ambiente';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';

export const SETOR = 16;
const SUBDIVISAO = SETOR * 2;

const TRECHOS: Trechos = {
  vertice: 'attribute vec2 iSetor;',
  posicao: /* glsl */`
  vec2 q = clamp(position.xz + iSetor, vec2(0.0), uMapa);
  lugar = vec3(q.x, alturaDoChao(q), q.y);
  virado = normalize(vec3(alturaDoChao(q - vec2(0.5, 0.0)) - alturaDoChao(q + vec2(0.5, 0.0)), 1.0, alturaDoChao(q - vec2(0.0, 0.5)) - alturaDoChao(q + vec2(0.0, 0.5))));
`,
  fragmento: /* glsl */`
uniform mat4 projectionMatrix;
uniform mat4 uVistaRefletida;
uniform sampler2D uReflexo;
uniform float uTemReflexo;
uniform sampler2D uCodigos; uniform sampler2D uSolo; uniform sampler2D uFormas; uniform sampler2D uBeiras;
vec2 gDx; vec2 gDy;
vec3 fotoDa(float camada, vec2 uv, float k) { return textureGrad(uCor, vec3(uv * k, camada), gDx * k, gDy * k).rgb; }
vec3 relevoDa(float camada, vec2 uv, float k) { return textureGrad(uRelevo, vec3(uv * k, camada), gDx * k, gDy * k).rgb; }
float codigoEm(ivec2 c) { return floor(texelFetch(uCodigos, clamp(c, ivec2(0), ivec2(uMapa) - 1), 0).r * 255.0 + 0.5); }
/** Pares de pegada largados pelo chao gasto: um sorteio por ladrilho, uns indo e outros vindo. */
float pisadas(vec2 w, float quanto) {
  float m = 0.0;
  for (int i = 0; i < 2; i++) {
    vec2 g = w * (i == 0 ? 3.1 : 2.3) + float(i) * 17.3; vec2 c = floor(g);
    vec4 s = textureLod(uRuido, (c * 37.0 + 0.5) / 256.0, 0.0);
    if (s.r * 0.5 + s.b * 0.5 > 0.30 + 0.26 * quanto) continue;
    float a = (s.g - 0.5) * 9.0 + (s.a > 0.5 ? 1.5708 : 0.0);
    vec2 q = (fract(g) - 0.5) / (i == 0 ? 3.1 : 2.3); q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    for (int k = 0; k < 3; k++) { vec2 d = (q - vec2(k == 1 ? 0.028 : -0.028, (float(k) - 1.0) * 0.105)) / vec2(0.020, 0.040); m = max(m, 1.0 - smoothstep(0.55, 1.1, length(d))); }
  }
  return m;
}
/** Chao em pecas tortas (laje, placa de barro, seixo): a distancia ate a junta, o sorteio da peca e o vetor ate o meio dela. */
vec4 ladrilho(vec2 q, float solto) {
  vec2 ic = floor(q); float d1 = 9.0; float d2 = 9.0; vec3 de = vec3(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec4 s = textureLod(uRuido, ((ic + vec2(i, j)) * 53.0 + 0.5) / 256.0, 0.0);
    vec2 dd = vec2(i, j) + clamp((s.xy - 0.5) * solto + 0.5, 0.05, 0.95) - fract(q); float d = dot(dd, dd);
    if (d < d1) { d2 = d1; d1 = d; de = vec3(s.b, dd); } else if (d < d2) d2 = d;
  }
  return vec4(sqrt(d2) - sqrt(d1), de);
}
/** Mistura pela altura do grao: a pedra aparece antes da areia, e nao vira sopa. */
float entra(float peso, float alto) { return smoothstep(0.0, 1.0, clamp(peso * 2.2 - 0.6 + (alto - 0.5) * 0.9, 0.0, 1.0)); }
`,
  superficie: /* glsl */`
  vec2 w = vMundo.xz;
  gDx = dFdx(w); gDy = dFdy(w);
  vec4 r1 = texture2D(uRuido, w * 0.031); vec4 r2 = texture2D(uRuido, w * 0.17); vec4 r3 = texture2D(uRuido, w * 0.0083);
  vec2 torto = w + (r2.xy - 0.5) * 1.1 + (r1.xy - 0.5) * 0.7 - 0.5;
  ivec2 c0 = ivec2(floor(torto)); vec2 f = smoothstep(0.12, 0.88, fract(torto));
  float pedra = 0.0; float serra = 0.0; float lodo = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 d = ivec2(i & 1, i >> 1);
    float p = (d.x == 1 ? f.x : 1.0 - f.x) * (d.y == 1 ? f.y : 1.0 - f.y);
    float c = codigoEm(c0 + d);
    if (c == 3.0) lodo += p; else if (c >= 4.0) { pedra += p; if (c >= 5.0) serra += p; }
  }
  float pedraDaRegra = pedra;
  // a areia e a terra boa vem com a beira ja torta (formas.ts): a distancia, em celulas, e nao o quadrado da regra
  vec4 beiras = (0.5 - texture2D(uBeiras, w / uMapa)) * 3.0;
  float areia = 1.0 - smoothstep(-0.34, 0.34, beiras.r + (r2.r - 0.5) * 0.5);
  float barro = 1.0 - smoothstep(-0.60, 0.50, beiras.g);
  // a terra boa de plantar nao tem quina: entra em lingua, com capim no meio
  vec4 r5 = texture2D(uRuido, w * 0.43 + 0.37); vec4 r4 = texture2D(uRuido, w * 0.61);
  barro = smoothstep(0.30, 0.88, barro + ((r2.r - 0.5) * 0.9 + (r5.g - 0.5) * 0.7) * smoothstep(0.02, 0.35, barro) - 0.06);
  // a terra e o fundo de tudo; o capim entra em manchas e segue a estacao
  cor = fotoDa(0.0, w, 0.37); vec3 rel = relevoDa(0.0, w, 0.37);
  cor *= vec3(0.97, 0.93, 0.99);
  cor = mix(cor, cor * vec3(1.10, 0.93, 0.80), smoothstep(0.35, 0.75, r3.b));
  // o chao do sertao nao e um pano so: areia lavada nas baixas, barro gretado onde a agua secou
  float lavada = smoothstep(0.52, 0.72, r3.g * 0.7 + r1.r * 0.45 - 0.05);
  cor = mix(cor, fotoDa(2.0, w, 0.31) * vec3(0.84, 0.80, 0.76), lavada * 0.42);
  float greta = smoothstep(0.60, 0.74, r3.a * 0.6 + r1.g * 0.5) * (1.0 - uVerde);
  cor = mix(cor, fotoDa(1.0, w, 0.30) * vec3(1.55, 1.34, 1.14), greta * 0.55); rel = mix(rel, relevoDa(1.0, w, 0.30), greta * 0.8);
  // com o mapa afastado a mancha miuda vira camuflagem: quem desenha o campo passa a ser a mancha larga, de beira mansa
  float afasta = deLonge(); float mansa = 0.06 * afasta;
  float mancha = mix(r1.b * 0.55 + r2.a * 0.30 + r3.r * 0.35, r1.b * 0.16 + 0.04 + r3.r * 0.92, afasta);
  float cobre = smoothstep(0.50 - mansa, 0.74 + mansa, mancha + (uVerde - 0.5) * 0.42 + uVico * 0.30) * (1.0 - areia) * (1.0 - pedra) * (1.0 - barro * 0.45);
  if (cobre > 0.01) {
    vec3 capim = fotoDa(3.0, w, 0.41);
    vec3 seco = dot(capim, vec3(0.30, 0.59, 0.11)) * vec3(1.62, 1.22, 0.60);
    capim = mix(seco, capim * vec3(1.0, 1.02, 0.92), smoothstep(0.1, 0.9, uVerde + (r1.g - 0.5) * 0.5));
    capim *= mix(vec3(1.0), vec3(0.66, 0.92, 0.58), uVico);
    // Palha nos altos e verde nas baixadas mesmo depois da primeira chuva.
    float crista = smoothstep(0.38, 0.66, r3.r * 0.7 + r1.g * 0.3);
    capim = mix(capim, seco, crista * uChuva * 0.48 * (1.0 - 0.62 * uVico));
    // touceira faz sombra: o miolo da mancha e fundo, a beira e palha clara
    capim *= mix(1.10, 0.62, mix(smoothstep(0.42, 0.68, r2.r * 0.6 + r1.a * 0.4), 0.45, 0.80 * afasta) * smoothstep(0.2, 0.9, cobre));
    float k = entra(cobre, dot(capim, vec3(0.9)) + 0.3) * 0.92;
    cor = mix(cor, capim, k); rel = mix(rel, relevoDa(3.0, w, 0.41), k);
  }
  if (barro > 0.01) { vec3 b = fotoDa(1.0, w, 0.33) * vec3(1.42, 1.16, 0.95) * (0.84 + 0.34 * r5.r); float k = entra(barro, b.r * 1.6) * mix(0.74, 0.40, smoothstep(0.46, 0.64, r5.b * 0.6 + r2.b * 0.4)); cor = mix(cor, b, k); rel = mix(rel, relevoDa(1.0, w, 0.33), k); }
  if (areia > 0.01) { vec3 a = fotoDa(2.0, w, 0.31); float k = entra(areia, a.r); cor = mix(cor, a, k); rel = mix(rel, relevoDa(2.0, w, 0.31), k); }
  if (pedra > 0.01) {
    vec3 a = fotoDa(4.0, w, 0.29);
    a *= mix(0.72, 1.12, smoothstep(0.0, 1.4, vMundo.y - r1.r * 0.8));
    a = mix(a, a * vec3(1.18, 0.96, 0.78), smoothstep(0.45, 0.7, r1.a));
    // o lajedo e rente ao chao: laje escura de sol e chuva, aberta em fendas com terra e capim dentro. A serra, alta, fica clara
    float laje = 1.0 - smoothstep(0.25, 0.75, serra / max(0.001, pedraDaRegra));
    if (laje > 0.01) {
      vec4 pc = ladrilho(w * 0.72 + (r2.zw - 0.5) * 0.9 + (r4.xy - 0.5) * 0.35, 2.2);
      float beiraDaLaje = pc.x; float qual = pc.y;
      float fenda = 1.0 - smoothstep(0.02, 0.10 + 0.10 * r2.g, beiraDaLaje);
      vec3 l = a * mix(0.74, 1.02, smoothstep(0.30, 0.70, qual)) * vec3(0.96, 0.98, 1.02);
      // o liquen pinta de claro o meio da laje, e a beira dela pega luz
      l = mix(l, l * 1.32, smoothstep(0.56, 0.70, r5.a * 0.6 + r2.r * 0.4) * 0.7);
      l *= 1.0 + 0.22 * smoothstep(0.10, 0.17, beiraDaLaje) * (1.0 - smoothstep(0.17, 0.32, beiraDaLaje));
      l = mix(l, mix(vec3(0.085, 0.062, 0.042), vec3(0.070, 0.088, 0.036), uVerde * smoothstep(0.45, 0.6, r1.g)), fenda * 0.88);
      a = mix(a, l, laje);
    }
    // a serra tem corpo: a grota escura, a crista clara de sol e o mato onde ela e mansa. Sem isso, de cima, a faixa dela parece calcamento
    if (laje < 0.99) {
      float aqui = alturaDoChao(w);
      float volta = 0.25 * (alturaDoChao(w + vec2(0.9, 0.0)) + alturaDoChao(w - vec2(0.9, 0.0)) + alturaDoChao(w + vec2(0.0, 0.9)) + alturaDoChao(w - vec2(0.0, 0.9))) - aqui;
      float torta = volta + (r2.g - 0.5) * 0.14 + (r4.r - 0.5) * 0.06;
      float grota = smoothstep(0.00, 0.16, torta); float crista = smoothstep(0.00, 0.18, -torta);
      vec3 s = a * vec3(0.98, 0.84, 0.70) * mix(1.0, 1.26, crista) * mix(1.0, 0.46, grota);
      float manso = smoothstep(0.40, 0.58, r2.r * 0.55 + r1.g * 0.45) * (1.0 - 0.75 * crista) * smoothstep(0.55, 0.85, (vec4(normal, 0.0) * viewMatrix).y);
      vec3 m = fotoDa(3.0, w, 0.41); m = mix(dot(m, vec3(0.30, 0.59, 0.11)) * vec3(1.30, 1.02, 0.56), m * vec3(0.72, 0.84, 0.58), smoothstep(0.1, 0.8, max(uVerde, uVico))) * 0.78;
      a = mix(a, mix(s, m, manso * 0.86), 1.0 - laje);
    }
    float k = entra(pedra, a.r * 1.4); cor = mix(cor, a, k); rel = mix(rel, relevoDa(4.0, w, 0.29), k);
  }
  // margem: a terra escurece e vira lodo perto da agua
  vec2 ha = chaoEAgua(w);
  float acima = ha.r - ha.g;
  float beira = 1.0 - smoothstep(0.01, 0.08 + r2.g * 0.13, acima + (r4.b - 0.5) * 0.09);
  // A faixa de sedimento entre o lodo e a terra seca segue a altura da água.
  float sedimento = smoothstep(0.08, 0.18, acima) * (1.0 - smoothstep(0.20, 0.42, acima + (r2.g - 0.5) * 0.16));
  // o barro clareia em faixas conforme seca: a agua recuou aos poucos e deixou a marca de cada parada
  float faixa = 1.0 - smoothstep(0.06, 0.52, acima + (r2.a - 0.5) * 0.16);
  float parada = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(acima * 58.0 + r2.r * 5.0)) * faixa * (1.0 - beira);
  lodo = max(lodo * 0.75, max(beira * 0.85, faixa * 0.55));
  if (lodo > 0.01) { vec3 a = fotoDa(1.0, w, 0.36) * mix(vec3(1.50, 1.30, 1.08), vec3(1.05, 0.98, 0.92), beira) * (1.0 - 0.16 * parada); float k = clamp(lodo, 0.0, 1.0) * 0.9; cor = mix(cor, a, k); rel = mix(rel, relevoDa(1.0, w, 0.36), k); }
  // e o unico lugar que fica verde o ano todo
  float vivo = smoothstep(0.03, 0.12, acima) * (1.0 - smoothstep(0.18, 0.62, acima)) * smoothstep(0.46, 0.62, r2.b * 0.55 + r1.r * 0.5);
  if (vivo > 0.01) { vec3 a = fotoDa(3.0, w, 0.41) * vec3(0.86, 1.04, 0.70); cor = mix(cor, a, vivo * 0.80); }

  vec4 s = texture2D(uSolo, (w + (r2.xy - 0.5) * 0.16) / uMapa);
  vec2 leira = vec2(0.0);
  // o que o chao aberto tem para ver. Tudo rente: muda a cor e a normal, nunca a altura, e some debaixo de rua, roca, terreiro e obra
  float limpo = 1.0 - smoothstep(0.10, 0.40, max(max(s.r, s.g), max(s.b, s.a)));
  // Clareiras de barro e baixios verde-oliva. Reusar as três escalas do ruído do solo.
  float capoeira = smoothstep(0.36, 0.66, dot(vec3(r3.g, r1.b, r2.r), vec3(0.30, 0.48, 0.22)));
  float campo = limpo * smoothstep(0.06, 0.27, acima);
  cor *= mix(vec3(1.0), mix(vec3(1.15, 0.95, 0.80), vec3(0.72, 0.89, 0.70), capoeira), campo);
  vec4 forma = (0.5 - texture2D(uFormas, w / uMapa)) * 3.0;
  float treme = (r2.r - 0.5) * 0.60 + (r4.g - 0.5) * 0.36;
  // barro gretado: o fundo de uma poca que secou, em placas claras de beira levantada
  float seco = (1.0 - smoothstep(-0.61, 0.38, forma.g + treme + (r1.g - 0.5) * 0.80)) * limpo;
  if (seco > 0.01) {
    vec4 p = ladrilho(w * 1.9 + (r4.xy - 0.5) * 0.5, 1.5);
    float risco = 0.05 + 0.9 / uPx;
    vec3 a = fotoDa(1.0, w, 0.30) * vec3(1.88, 1.80, 1.62) * mix(0.84, 1.14, p.y);
    a *= 1.0 + 0.20 * (1.0 - smoothstep(risco, risco + 0.22, p.x)) * smoothstep(-0.1, 0.4, p.w) - 0.10 * smoothstep(0.0, 0.4, -p.w);
    a = mix(a, vec3(0.062, 0.041, 0.027), (1.0 - smoothstep(risco * 0.5, risco + 0.05, p.x)) * 0.86);
    float k = seco * mix(0.78, 0.55, afasta); cor = mix(cor, a, k); rel = mix(rel, vec3(0.5, 0.5, 0.92), k);
  }
  // leito seco: areia lavada no fundo, barranco baixo nos dois lados e o seixo que a enxurrada largou perto da beira
  // Sedimento entre capim e seixos. A enxurrada não deixa uma borda de largura constante.
  float ravina = smoothstep(0.30, 0.69, r1.a * 0.68 + r2.b * 0.32);
  float noLeito = forma.b + treme * 1.28 + (ravina - 0.5) * 0.48;
  float aluviao = (1.0 - smoothstep(-0.22, 0.96, noLeito)) * limpo;
  cor *= mix(vec3(1.0), vec3(1.17, 1.04, 0.86), aluviao);
  float barranco = (1.0 - smoothstep(0.04, 0.52, abs(noLeito - 0.06))) * limpo;
  if (barranco > 0.01) {
    float desce = texture2D(uFormas, (w + vec2(0.0, 0.17)) / uMapa).b - texture2D(uFormas, (w - vec2(0.0, 0.17)) / uMapa).b;
    leira.y += desce * 7.0 * barranco;
    cor *= 1.0 - barranco * (0.16 - 2.25 * clamp(desce, -0.13, 0.18));
  }
  float leito = (1.0 - smoothstep(-0.44, 0.34, noLeito)) * limpo;
  if (leito > 0.01) {
    vec3 a = fotoDa(2.0, w, 0.34) * vec3(1.06, 1.02, 0.96);
    a *= 1.0 + 0.09 * sin(noLeito * 21.0 + r2.g * 7.0 + r1.r * 9.0) * (1.0 - deLonge());
    cor = mix(cor, a, leito * mix(0.77, 0.43, afasta) * (1.0 - 0.34 * ravina)); rel = mix(rel, relevoDa(2.0, w, 0.34), leito);
    for (int i = 0; i < 2; i++) {
      vec4 p = ladrilho(w * (i == 0 ? 2.3 : 4.4) + float(i) * 9.7, 1.5);
      float raio = 0.22 + 0.20 * smoothstep(0.45, 0.80, p.y);
      float fica = leito * step(mix(0.78, 0.58, smoothstep(-0.60, -0.15, noLeito)), p.y) * (1.0 - smoothstep(-0.10, 0.0, noLeito));
      float longe = length(p.zw * vec2(1.0, 1.25));
      cor *= 1.0 - 0.45 * fica * limpo * (1.0 - smoothstep(raio, raio + 0.14, length((p.zw + vec2(0.0, 0.07)) * vec2(1.0, 1.25))));
      vec3 pedrinha = mix(vec3(0.070, 0.064, 0.058), vec3(0.165, 0.146, 0.122), smoothstep(0.50, 0.72, p.y)) * (1.0 + 1.6 * clamp(p.w, -0.3, 0.3));
      cor = mix(cor, pedrinha, fica * limpo * (1.0 - smoothstep(raio - 0.06, raio + 0.02, longe)));
    }
  }
  // lajedo rente: a pedra que aflora no plano, arredondada, com fenda, liquen e capim na junta
  float naLaje = forma.r + treme * 0.75;
  float emVolta = (1.0 - smoothstep(0.0, 0.26, naLaje)) * limpo;
  if (emVolta > 0.01) {
    cor *= 1.0 - 0.19 * emVolta;
    float chapa = (1.0 - smoothstep(-0.34, 0.16, naLaje)) * limpo;
    vec4 p = ladrilho(w * 0.58 + (r2.zw - 0.5) * 0.7 + (r4.xy - 0.5) * 0.25 + 31.0, 2.0);
    vec3 a = fotoDa(4.0, w, 0.29) * mix(0.98, 1.30, smoothstep(0.30, 0.70, p.y)) * vec3(1.05, 1.0, 0.94);
    a = mix(a, a * vec3(1.24, 1.22, 1.08), smoothstep(0.54, 0.68, r5.a * 0.6 + r2.r * 0.4) * 0.7);
    a = mix(a, a * vec3(0.62, 0.58, 0.54), smoothstep(0.56, 0.72, r5.g * 0.5 + r4.a * 0.5) * 0.6);
    a *= 1.0 + 0.20 * smoothstep(-0.30, -0.08, naLaje);
    float fenda = 1.0 - smoothstep(0.02, 0.05 + 1.2 / uPx + 0.06 * r2.g, p.x);
    a = mix(a, mix(vec3(0.075, 0.056, 0.038), vec3(0.075, 0.092, 0.036), uVerde * smoothstep(0.42, 0.58, r4.g)), fenda * 0.86);
    cor = mix(cor, a, chapa); rel = mix(rel, relevoDa(4.0, w, 0.29), chapa);
  }
  // trilha de bicho: um fio de po claro no meio do capim, com a marca do casco
  float naTrilha = forma.a + (r4.r - 0.5) * 0.20 + (r2.b - 0.5) * 0.16 - 1.0 / uPx;
  float fio = (1.0 - smoothstep(-0.028, 0.16, naTrilha)) * limpo;
  if (naTrilha < 0.45) cor *= 1.0 - 0.20 * limpo * (1.0 - fio) * (1.0 - smoothstep(0.12, 0.42, naTrilha));
  if (fio > 0.01) {
    cor = mix(cor, fotoDa(0.0, w + 3.7, 0.52) * vec3(1.68, 1.49, 1.22), fio * mix(0.94, 0.82, afasta)); rel = mix(rel, vec3(0.5, 0.5, 0.92), fio * 0.7);
    vec4 p = ladrilho(w * 5.2, 1.4);
    float casco = step(0.42, p.y) * (1.0 - smoothstep(0.14, 0.24, length(p.zw * vec2(1.35, 1.0)))) * fio * (1.0 - deLonge());
    cor *= 1.0 - 0.42 * casco; leira.y -= casco * 0.12;
  }
  float batido = smoothstep(0.12, 0.85, s.b + (r2.b - 0.5) * 0.35);
  if (batido > 0.01) { vec3 a = fotoDa(0.0, w + 3.7, 0.52) * vec3(1.16, 1.20, 1.20); cor = mix(cor, a, batido * (0.64 + 0.21 * r1.b)); rel = mix(rel, vec3(0.5, 0.5, 0.92), batido * 0.6); }
  // a rua da capital: pedra miuda e torta, uma fiada de laje no eixo, a sarjeta escura e o meio-fio claro junto da soleira
  float calcada = (1.0 - smoothstep(-0.05, 0.05, beiras.b + (r4.r - 0.5) * 0.16)) * (1.0 - smoothstep(0.10, 0.40, max(max(s.r, s.g), s.a)));
  if (calcada > 0.01) {
    float noEixo = 1.0 - step(0.25 + (r4.g - 0.5) * 0.10, beiras.a);
    vec4 p = ladrilho(noEixo > 0.5 ? w * 1.7 + 7.0 : w * 3.1 + (r4.xy - 0.5) * 0.3, 1.3);
    float risco = 0.05 + 0.9 / uPx;
    vec3 a = fotoDa(4.0, w, 0.45) * mix(0.70, 1.22, p.y) * mix(vec3(1.06, 0.98, 0.88), vec3(1.42, 1.34, 1.20), noEixo);
    a *= 1.0 + 0.30 * clamp(p.w, -0.4, 0.4);
    float dentro = -beiras.b;
    float sarjeta = smoothstep(0.12, 0.17, dentro) * (1.0 - smoothstep(0.27, 0.40, dentro));
    a *= 1.0 - 0.42 * sarjeta;
    a = mix(a, fotoDa(4.0, w, 0.45) * vec3(1.62, 1.54, 1.40), (1.0 - smoothstep(0.10, 0.14, dentro)) * 0.8);
    a = mix(a, vec3(0.150, 0.105, 0.066), (1.0 - smoothstep(risco * 0.5, risco + 0.06, p.x)) * mix(0.80, 0.45, afasta));
    // onde a roda e o casco passaram demais a pedra afundou, e a terra cobriu
    float coberta = smoothstep(0.58, 0.74, r2.r * 0.5 + r1.a * 0.5) * (1.0 - noEixo);
    float k = calcada * (1.0 - 0.80 * coberta) * mix(0.94, 0.80, afasta);
    cor = mix(cor, a, k); rel = mix(rel, relevoDa(4.0, w, 0.45), k * 0.6);
    leira.y += p.w * 0.20 * k * (1.0 - afasta);
  }
  float revolto = smoothstep(0.20, 0.80, s.a + (r2.r - 0.5) * 0.3);
  if (revolto > 0.01) { vec3 a = fotoDa(1.0, w, 0.45) * vec3(1.62, 1.40, 1.14); cor = mix(cor, a, revolto * 0.82); rel = mix(rel, relevoDa(1.0, w, 0.45), revolto); }
  // a enxada vai torta: a beira da roca foge da celula ate um terco dela, e o buraco do meio perde o quadrado
  float cavado = texture2D(uSolo, (w + (r2.zw - 0.5) * 1.5 + (r5.xy - 0.5) * 0.55) / uMapa).g;
  float roca = smoothstep(0.27, 0.72, cavado + (r4.b - 0.5) * 0.34);
  if (roca > 0.01) {
    float faz = w.y * 18.849556 + (r2.g - 0.5) * 2.2 + (r1.r - 0.5) * 4.0;
    float crista = 0.5 + 0.5 * sin(faz);
    vec3 a = fotoDa(1.0, w, 0.47) * mix(mix(vec3(1.05, 0.90, 0.75), vec3(1.42, 1.15, 0.92), crista), vec3(1.24, 1.02, 0.83), 0.7 * deLonge());
    cor = mix(cor, a, roca); rel = mix(rel, relevoDa(1.0, w, 0.47), roca);
    leira.y = -cos(faz) * mix(0.29, 0.08, deLonge()) * roca;
  }
  // a beira se desfaz, o leito nao: rua e informacao, e o ramal de uma celula tem de se ver tanto quanto a rua larga
  float solta = 1.0 - 0.85 * smoothstep(0.55, 0.85, s.r);
  float rua = smoothstep(0.30, 0.56, s.r + ((r2.a - 0.5) * 0.46 + (r1.b - 0.5) * 0.20 + (r4.r - 0.5) * 0.42 + (texture2D(uRuido, w * 1.57).g - 0.5) * 0.20) * solta);
  // o pe e o vento levam o po para fora da rua, em lingua, e o capim come a beira
  float po = smoothstep(0.02, 0.48, s.r + (r2.b - 0.5) * 0.52 + (r1.a - 0.5) * 0.30) * (1.0 - rua);
  if (po > 0.01) cor = mix(cor, fotoDa(5.0, w, 0.52) * vec3(0.84, 0.76, 0.66), po * 0.46);
  // A transição de terra batida para capim permanece quando o detalhe 3D desaparece.
  float pisado = max(s.r, s.b) * (0.47 + 1.32 * r4.r);
  float franja = smoothstep(0.01, 0.13, pisado) * (1.0 - smoothstep(0.14, 0.34, pisado));
  float tufos = smoothstep(0.49, 0.70, r2.g * 0.54 + r4.b * 0.24 + r1.r * 0.22);
  cor *= mix(vec3(1.0), vec3(0.67, 0.84, 0.56), franja * tufos * (0.42 + 0.58 * uVerde) * (1.0 - max(rua, roca)));
  float cascalho = smoothstep(0.20, 0.46, s.r + (r2.a - 0.5) * 0.40) * (1.0 - rua) * smoothstep(0.44, 0.62, r4.b * 0.6 + r2.g * 0.4);
  if (cascalho > 0.01) cor = mix(cor, vec3(0.227, 0.168, 0.100) * (0.72 + r2.g * 0.6), cascalho * 0.70);
  if (rua > 0.01) {
    vec3 a = fotoDa(5.0, w, 0.52);
    a *= mix(vec3(0.74, 0.69, 0.62), vec3(1.00, 0.97, 0.91), smoothstep(0.46, 0.95, s.r + (r4.g - 0.5) * 0.3)) * (0.80 + r1.g * 0.38);
    // dois sulcos de roda de carro de boi, falhados, e o meio com terra e capim pisado
    float falha = smoothstep(0.21, 0.53, r2.r * 0.45 + r1.a * 0.62);
    // A máscara mede a distância ao eixo inclusive nos cotovelos da rua.
    float trilho = abs(s.r - 0.83 + (r2.g - 0.5) * 0.14);
    float sulco = (1.0 - smoothstep(0.045, 0.23 + 0.06 * deLonge(), trilho)) * falha * (1.0 - 0.47 * deLonge());
    a *= mix(vec3(0.73, 0.60, 0.48), vec3(1.04, 0.98, 0.90), smoothstep(0.38, 0.92, s.r));
    a *= mix(vec3(1.0), vec3(0.39, 0.32, 0.24), sulco * (0.81 + uMolhado * 0.14));
    float sujo = smoothstep(0.52, 0.80, r2.b * 0.55 + r1.r * 0.55);
    a = mix(a, fotoDa(0.0, w, 0.52) * vec3(1.12, 1.10, 1.06), sujo * 0.57);
    cor = mix(cor, a, rua); rel = mix(rel, relevoDa(5.0, w, 0.52), rua * (1.0 - sujo * 0.5));
    leira.y -= sulco * 0.12 * rua;
  }
  // Fio de drenagem e lombada clara. A faixa acompanha o campo de
  // distância da rua, inclusive nas curvas. Some no terreiro e na roça.
  float passagem = (1.0 - max(roca, calcada)) * (1.0 - batido);
  float eixo = s.r + (r4.g - 0.5) * 0.11;
  float valeta = smoothstep(0.08, 0.28, eixo) * (1.0 - smoothstep(0.28, 0.46, eixo));
  float lombada = smoothstep(0.56, 0.91, eixo);
  cor *= vec3(1.0) + passagem * (vec3(0.28, 0.22, 0.13) * lombada
    - vec3(0.38, 0.42, 0.44) * valeta * (0.55 + 0.60 * r2.g));
  // Faixa de saibro avermelhado ao redor das fundações. A textura
  // continua entre as soleiras e se rompe nas bordas com o cascalho.
  float patio = smoothstep(0.04, 0.48, s.b) * (1.0 - max(max(roca, rua), calcada));
  float terra = smoothstep(0.31, 0.74, r2.g * 0.68 + r1.b * 0.32);
  cor *= mix(vec3(1.0), mix(vec3(0.71, 0.48, 0.34), vec3(1.26, 1.04, 0.77), terra), patio);
  leira.y -= valeta * passagem * 0.14;
  // por onde se passa todo dia fica a marca do pe
  float gasto = max(rua, batido * 0.8 * (1.0 - calcada)) * (1.0 - deLonge());
  if (gasto > 0.05) { float m = pisadas(w, gasto); cor *= 1.0 - 0.30 * m; leira.y -= m * 0.10; }
  // Dois comprimentos de onda quebram as manchas repetidas sem sombrear ruas.
  float manchaDePo = smoothstep(0.24, 0.76, r1.a * 0.70 + r3.g * 0.30);
  float poeira = smoothstep(0.38, 0.74, r2.r * 0.65 + r4.a * 0.35);
  cor *= mix(vec3(1.0), mix(vec3(0.76, 0.72, 0.67), vec3(1.22, 1.16, 1.06), manchaDePo) * (0.91 + 0.18 * poeira), 1.0 - rua);
  // Realça somente os declives do relevo da malha, sem mexer na altura física.
  vec3 faceDoSolo = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  // A encosta ao norte recebe mais céu que luz direta. A cota baixa conserva terra escura.
  float costa = clamp(faceDoSolo.z * 2.65, -0.50, 0.40) * limpo;
  // A areia exposta reflete luz no barranco, quebrando a faixa de sombra contínua.
  costa *= 1.0 - faixa * (0.40 + 0.52 * r2.r);
  float cota = smoothstep(0.10, 1.10, vMundo.y);
  cor *= mix(vec3(0.72, 0.78, 0.84), vec3(1.19, 1.15, 1.07), cota * limpo + (1.0 - limpo) * 0.57);
  cor *= vec3(1.0) + costa * vec3(1.0, 0.89, 0.63) * (1.0 - 0.62 * uChuva);
  // Variação de argila em escala larga, sem nova amostra e sem tingir a rua.
  cor *= mix(vec3(1.0), mix(vec3(1.06, 0.93, 0.84), vec3(0.92, 1.04, 1.08), r3.g), 1.0 - rua);
  // Argila vermelha mais visível na seca. A poeira da estrada permanece clara.
  float palhaSeca = smoothstep(0.31, 0.71, r1.b * 0.62 + r3.r * 0.38);
  vec3 tonsSecos = mix(vec3(0.82, 0.93, 1.04), vec3(1.06, 1.10, 0.79), palhaSeca);
  cor *= mix(tonsSecos, vec3(1.0), uVerde);
  // Crosta de argila em encostas expostas. Usa o declive da malha e
  // interrompe o veio nas áreas lavradas e nos caminhos.
  float crostaExposta = smoothstep(0.018, 0.11, 1.0 - faceDoSolo.y) * limpo * (1.0 - max(rua, roca));
  float veio = smoothstep(0.38, 0.70, r1.r * 0.62 + r3.a * 0.38);
  cor *= mix(vec3(1.0), mix(vec3(0.65, 0.55, 0.49), vec3(1.26, 1.12, 0.94), veio), crostaExposta);
  cor *= 1.0 + rua * 0.085;
  cor *= mix(vec3(1.0), vec3(1.24, 1.13, 0.94), sedimento * limpo * (1.0 - rua));
  // A terra baixa retém umidade no inverno. A rua e as lajes ficam de fora.
  float retida = uVerde * limpo * (1.0 - cota) * smoothstep(0.27, 0.66, r1.g * 0.62 + r2.r * 0.38);
  float encharca = max(0.52 * retida * (1.0 - pedra), max(uMolhado * (0.55 + 0.45 * r2.b), beira * (0.38 + 0.62 * r3.g)));
  cor *= mix(vec3(1.0), vec3(0.66, 0.63, 0.62), encharca * 0.8);
  aspero = mix(clamp(rel.b, 0.65, 1.0), 0.29, encharca * 0.75);
  // A água se prende nos sulcos da rua antes de cobrir o capim.
  float lama = rua * smoothstep(0.15, 0.72, uMolhado) * smoothstep(0.24, 0.67, r2.r);
  cor *= mix(vec3(1.0), vec3(0.62, 0.52, 0.46), lama);
  aspero = mix(aspero, 0.23, lama);
  // a terra batida nao bebe: a agua para na rua, no terreiro e na roca, e espelha o ceu fechado
  float baixo = 1.0 - (r2.r * 0.50 + r5.b * 0.25 + r1.g * 0.13 + r4.g * 0.12) + 0.10 * (uMolhado - 0.72);
  float junta = smoothstep(0.25, 0.60, uMolhado) * clamp(max(rua, max(batido * 0.9 * (1.0 - 0.6 * calcada), roca * 0.5)), 0.0, 1.0) * (1.0 - pedra);
  // Depressões de argila conservam umidade mesmo quando o sol voltou.
  // Nas cotas altas ou na estiagem o efeito some.
  float baixio = smoothstep(0.64, 0.96, uVerde) * (1.0 - smoothstep(0.25, 0.72, cota));
  float remanso = baixio * max(rua, batido * 0.62) * (1.0 - pedra);
  junta = max(junta, remanso * 0.78);
  baixo += 0.085 * remanso;
  // primeiro o barro mole em volta, que escurece aos poucos, e so no fundo dele a lamina de agua
  float mole = smoothstep(0.47, 0.60, baixo) * junta;
  float poca = smoothstep(0.50, 0.602, baixo + 0.036 * remanso) * junta;
  cor *= mix(vec3(1.0), vec3(0.60, 0.52, 0.44), mole); aspero = mix(aspero, 0.42, mole);
  if (poca > 0.01) {
    // agua de barro: a cor e a da terra, e o ceu aparece em lingua, tremido pela chuva
    float ceu = smoothstep(0.50, 0.66, texture2D(uRuido, vec2(w.x * 0.55, w.y * 1.9) + uVento * uTempo * 0.012).g + 0.10 * uChuva * (texture2D(uRuido, w * 2.3 + uTempo * 0.21).r - 0.5));
    cor = mix(cor, mix(vec3(0.105, 0.078, 0.052), vec3(0.27, 0.235, 0.19), 0.18 + ceu * 0.63), poca * 0.72);
    aspero = mix(aspero, 0.37, poca); leira *= 1.0 - poca; rel = mix(rel, vec3(0.5, 0.5, 0.3), poca);
  }
  vec3 nm = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  nm = normalize(nm + vec3(rel.x * 2.0 - 1.0, 0.0, leira.y - (rel.y * 2.0 - 1.0)) * 1.10);
  normal = normalize((viewMatrix * vec4(nm, 0.0)).xyz);
`,
  depois: /* glsl */`
    // O sedimento aquece o reflexo difuso do céu. O reflexo da
    // fachada chega depois e conserva o matiz original das telhas.
    saida *= mix(vec3(1.0), vec3(1.12, 0.98, 0.72), poca);
    if (poca > 0.01 && uTemReflexo > 0.5) {
      // A câmera está espelhada em y=0. A altura invertida da amostra
      // desloca o plano de reflexão para a cota de cada poça.
      vec2 uvRef = (uVistaRefletida * vec4(vMundo.x, -vMundo.y, vMundo.z, 1.0)).xy * 0.5 + 0.5;
      vec2 ondas = texture2D(uRuido, w * vec2(0.61, 2.1) + uTempo * 0.054 * uVento).rg - 0.5;
      uvRef += ondas * vec2(0.0016, 0.0032) * (0.32 + uChuva);
      vec4 casa = texture2D(uReflexo, uvRef);
      float dentro = float(all(greaterThan(uvRef, vec2(0.0))) && all(lessThan(uvRef, vec2(1.0))));
      // A argila em suspensão filtra o azul do céu na lâmina rasa.
      vec3 imagem = casa.rgb * vec3(0.97, 0.99, 1.0);
      float azul = smoothstep(0.014, 0.12, imagem.b - imagem.r);
      float valor = dot(imagem, vec3(0.213, 0.715, 0.072));
      imagem = mix(imagem, vec3(1.06, 1.0, 0.90) * valor, 0.57 * azul * uChuva);
      saida = mix(saida, imagem, 0.98 * casa.a * dentro * sqrt(poca));
      float fundoAzul = smoothstep(0.005, 0.062, saida.b - saida.r);
      vec3 sedimento = vec3(1.14, 1.0, 0.83) * dot(saida, vec3(0.21, 0.72, 0.07));
      saida = mix(saida, sedimento, 0.82 * fundoAzul * sqrt(poca));
    }
`,
  naBeira: true,
};

export interface Terreno { enquadrar(v: Vista, folga: number): void; readonly setores: number; descartar(): void }

export function criarTerreno(cena: Scene, a: Ambiente, codigos: Uint8Array, largura: number, altura: number, solo: DataTexture, formas: DataTexture, beiras: DataTexture): Terreno {
  const texturaDosCodigos = new DataTexture(new Uint8Array(codigos), largura, altura, RedFormat, UnsignedByteType);
  texturaDosCodigos.magFilter = texturaDosCodigos.minFilter = NearestFilter;
  texturaDosCodigos.unpackAlignment = 1;
  texturaDosCodigos.needsUpdate = true;
  const plano = new PlaneGeometry(SETOR, SETOR, SUBDIVISAO, SUBDIVISAO).rotateX(-Math.PI / 2).translate(SETOR / 2, 0, SETOR / 2);
  const colunas = Math.ceil(largura / SETOR); const linhas = Math.ceil(altura / SETOR);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', plano.getAttribute('position'));
  g.setAttribute('normal', plano.getAttribute('normal'));
  g.setIndex(plano.index);
  const lugar = new InstancedBufferAttribute(new Float32Array(colunas * linhas * 2), 2);
  g.setAttribute('iSetor', lugar);
  g.instanceCount = 0;
  const extras: Record<string, IUniform> = { uCodigos: { value: texturaDosCodigos }, uSolo: { value: solo }, uFormas: { value: formas }, uBeiras: { value: beiras } };
  const material = criarMaterial('chao', a, TRECHOS, {}, extras);
  const malha = new Mesh(g, material);
  malha.frustumCulled = false;
  malha.receiveShadow = true;
  cena.add(malha);
  let ultimo = '';
  return {
    enquadrar(v, folga) {
      const r = retanguloVisto(v);
      const c0 = Math.max(0, Math.floor((r.x0 - folga) / SETOR)); const c1 = Math.min(colunas - 1, Math.floor((r.x1 + folga) / SETOR));
      const l0 = Math.max(0, Math.floor((r.z0 - folga) / SETOR)); const l1 = Math.min(linhas - 1, Math.floor((r.z1 + folga) / SETOR));
      const chave = `${c0},${c1},${l0},${l1}`;
      if (chave === ultimo) return;
      ultimo = chave;
      let n = 0;
      for (let l = l0; l <= l1; l += 1) for (let c = c0; c <= c1; c += 1) { lugar.setXY(n, c * SETOR, l * SETOR); n += 1; }
      g.instanceCount = n;
      lugar.needsUpdate = true;
    },
    get setores() { return g.instanceCount; },
    descartar() { malha.removeFromParent(); g.dispose(); plano.dispose(); material.dispose(); texturaDosCodigos.dispose(); },
  };
}
