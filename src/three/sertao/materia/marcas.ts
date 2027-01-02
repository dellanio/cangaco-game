// Marcas no chao: sombra de contato, anel de selecao, planta, destino. Cada uma e um quadro deitado no relevo com a forma
// desenhada no shader, entao a borda tem sempre a mesma espessura na tela.
import { NormalBlending, PlaneGeometry, ShaderMaterial } from 'three';
import type { IUniform, Scene, DataTexture } from 'three';
import { GLSL_AMBIENTE } from './ambiente';
import type { Ambiente } from './ambiente';
import { Lote } from './lote';

export const MARCA = { mancha: 0, anel: 1, lote: 2, destino: 3, seta: 4, recusa: 5, celula: 6, cal: 7, rua: 8, sulco: 9, mira: 10, reza: 11, lado: 12, vida: 13, atirador: 14, cavalo: 15, terra: 16, classe: 17, ferro: 18 } as const;
export type TipoDeMarca = keyof typeof MARCA;

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute vec4 iDe; attribute vec4 iForma; attribute vec4 iCor; attribute vec3 iMais;
uniform float uFracao;
varying vec2 vLigacao; varying vec2 vLocal; varying vec2 vMeia; varying vec4 vTinta; varying float vTipo; varying vec2 vMais;
void main() {
  // a marcacao de rua e de roca encosta na da celula vizinha: nada dela passa da borda
  float folga = iForma.w == 0.0 ? iMais.x : iForma.w > 7.5 && iForma.w < 9.5 ? 0.0 : 0.12;
  vec2 q = position.xz * (iForma.xy + folga);
  // A mancha sem giro pode se prolongar para o norte sem aumentar o lote.
  if (iForma.w == 0.0) {
#ifdef SOMBRA_DE_CASA
    if (iMais.y > 0.0) q = position.xz * 3.0 - vec2(0.0, 1.0);
#else
    q.y -= abs(iMais.y) * (0.5 - 0.5 * position.z);
    if (iMais.y > 0.0 && iForma.x < 0.2) q.x *= 1.45;
#endif
  }
  float c = cos(iForma.z); float s = sin(iForma.z);
  vec2 centro = mix(iDe.xy, iDe.zw, uFracao);
  vec2 p = centro + vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  vMundo = vec3(p.x, alturaDoChao(p) + 0.022 + iForma.w * 0.002, p.y);
  vLigacao = vec2(0.0);
  // Base horizontal da câmera. Barras e discos ficam paralelos à tela,
  // sem girar a sombra de contato ou as marcas fixadas no chão.
  vec2 direita = vec2(viewMatrix[0][0], viewMatrix[2][0]);
  mat2 quadro = mat2(direita, vec2(-direita.y, direita.x));
  if (iForma.w == 17.0) {
    // A âncora permanece no centro. Disco e linha usam o mesmo quadro
    // horizontal à altura da âncora para a ladeira não deformar a arma.
    vec2 delta = vec2(iMais.y, iForma.z);
    q += 0.5 * (position.xz * abs(delta) - delta);
    vec2 ponta = centro + quadro * (delta + q);
    vMundo = vec3(ponta.x, alturaDoChao(centro), ponta.y);
    vLigacao = -delta / iForma.xy;
  }
  if (iForma.w == 13.0) {
    // A barra não gira. iForma.z guarda a altura do pé. O mesmo quad
    // cobre a ligação até a âncora original, sem chamada extra.
    vec2 delta = iMais.zy;
    q += 0.5 * (position.xz * abs(delta) - delta);
    vec2 barra = centro + quadro * (q + delta);
    vLigacao = -delta;
    vMundo = vec3(barra.x, iForma.z, barra.y);
  }
  vLocal = q; vMeia = iForma.xy; vTinta = iCor; vTipo = iForma.w; vMais = iMais.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.0);
}`;

const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
varying vec2 vLigacao; varying vec2 vLocal; varying vec2 vMeia; varying vec4 vTinta; varying float vTipo; varying vec2 vMais;
#ifdef SOMBRA_DE_CASA
uniform sampler2D uSilhuetas;
#endif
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
/** O monte de pedra solta: x = o quanto e pedra, y = a luz de cima nela, z = a sombra em volta. */
vec3 pedras(vec2 p, float mao) {
  vec4 lista[7] = vec4[7](vec4(-0.20, 0.10, 0.115, 0.085), vec4(0.02, 0.15, 0.125, 0.090), vec4(0.21, 0.09, 0.105, 0.080), vec4(-0.10, -0.01, 0.120, 0.090),
    vec4(0.12, -0.01, 0.115, 0.085), vec4(0.01, -0.12, 0.110, 0.080), vec4(-0.26, -0.13, 0.070, 0.055));
  vec3 r = vec3(0.0);
  for (int i = 0; i < 7; i += 1) {
    vec2 q = (p - lista[i].xy) / lista[i].zw; q += (mao - 0.5) * 0.35;
    float d = length(q); float w = max(fwidth(d), 1e-4);
    float dentroDela = 1.0 - smoothstep(1.0 - w, 1.0 + w, d);
    r.z = max(r.z, 1.0 - smoothstep(0.9, 1.7, length(q - vec2(0.0, 0.35))));
    // a de cima (mais ao norte no monte) fica por cima das outras
    r.y = mix(r.y, 1.0 - smoothstep(-0.7, 0.9, q.y + d * 0.25), dentroDela); r.x = max(r.x, dentroDela);
  }
  return r;
}
/** Quanto da volta ja correu neste ponto: 0 no norte, no sentido do relogio. */
float volta() { return fract(atan(vLocal.x, -vLocal.y) / 6.2831853 + 1.0); }
float caixa(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  int tipo = int(vTipo + 0.5);
  float a = 0.0; vec3 cor = vTinta.rgb;
  if (tipo == 0) {
    // Paredes seguem os cantos do lote. Pés e troncos mantêm a base redonda.
    float raio = min(vMeia.x, vMeia.y);
    if (vMais.y > 0.0 && vMeia.x >= 0.2) raio = min(raio, 0.085);
    float d = caixa(vLocal, vMeia, raio);
    float k = 1.0 - clamp(d / vMais.x, 0.0, 1.0);
    a = k * k * (3.0 - 2.0 * k);
    if (vMais.y < 0.0) {
      vec2 folha = (vLocal - vec2(0.0, vMais.y)) / vMeia;
      float ruido = texture2D(uRuido, vMundo.xz * 0.54).g;
      // As pontas dos galhos deixam pequenas janelas de luz na sombra.
      float dossel = texture2D(uRuido, vMundo.xz * 1.61).r;
      float dist = length(folha * vec2(1.01, 1.08)) + 0.55 * (ruido - 0.5) + 0.22 * (dossel - 0.5);
      float sol = (1.0 - smoothstep(0.47, 0.99, dist)) * (0.84 - 0.67 * uChuva);
      float raiz = 1.0 - smoothstep(0.05, 0.51, length(vLocal / vMeia));
      // A projeção do caule liga o contato à copa e afina com a altura.
      float curso = clamp(vLocal.y / vMais.y, 0.0, 1.0);
      float caule = length(vLocal - vec2(0.0, curso * vMais.y)) / vMeia.x;
      float ramo = (1.0 - smoothstep(0.08, 0.34 - 0.12 * curso, caule)) * (0.75 - 0.55 * uChuva);
      a = max(max(raiz, ramo), sol * (1.0 - 0.36 * smoothstep(0.57, 0.87, dossel)));
    }
    if (vMais.y > 0.0) {
#ifdef SOMBRA_DE_CASA
      float modelo = floor(vMais.y - 0.5);
      vec2 quadro = vec2(mod(modelo, 8.0), floor(modelo / 8.0));
      vec2 pixel = 1.0 / vec2(textureSize(uSilhuetas, 0));
      vec2 local = clamp((vLocal + vec2(3.0, 4.0)) / 6.0, 0.021, 0.979);
      vec2 uv = (quadro + local) * 96.0 * pixel;
      // Espalhar a projeção longe do apoio, mantendo as cinco amostras dentro do quadro.
      float apoio = texture2D(uSilhuetas, uv + vec2(0.0, 0.5)).r;
      pixel *= mix(1.45, 0.78, smoothstep(0.0, 0.66, apoio));
      float penumbra = texture2D(uSilhuetas, uv).r * 0.36;
      penumbra += 0.16 * (texture2D(uSilhuetas, uv + pixel).r + texture2D(uSilhuetas, uv - pixel).r
        + texture2D(uSilhuetas, uv + vec2(pixel.x, -pixel.y)).r + texture2D(uSilhuetas, uv + vec2(-pixel.x, pixel.y)).r);
      // O pé do pilar continua ancorado mesmo com o sol coberto.
      float borda = min(min(local.x, local.y), min(1.0 - local.x, 1.0 - local.y));
      // A luz do céu alcança o chão pelo vão entre os esteios.
      // Acumular a penumbra solar só na parcela que ainda recebe luz.
      float difusa = smoothstep(0.0, 1.0, apoio) * smoothstep(0.021, 0.068, borda);
      // A luz rebatida suaviza a projeção do telhado sem apagar os pés dos pilares.
      float direta = penumbra * (0.86 - 0.73 * uChuva);
      // A oclusão da luz rebatida vem da silhueta da base, com alcance
      // menor que o do sol. Limitar a leitura ao mesmo quadro do atlas.
      vec2 lado = clamp(local - vec2(0.053, -0.015), 0.021, 0.979);
      float abrigo = texture2D(uSilhuetas, (quadro + lado) * 96.0 / vec2(textureSize(uSilhuetas, 0)) + vec2(0.0, 0.5)).r;
      difusa = max(difusa, 0.46 * abrigo * smoothstep(0.021, 0.085, borda));
      a = min(1.0, difusa * (1.0 - direta) + direta);
#else
      float norte = clamp(-vLocal.y, 0.0, vMais.y);
      float curso = norte / vMais.y;
      float borda = caixa(vLocal + vec2(0.0, norte), vMeia, raio);
      // O volume dos ombros é mais largo do que o apoio junto às botas.
      bool pessoa = vMeia.x < 0.2;
      float ombros = smoothstep(0.08, 0.55, curso) * (1.0 - smoothstep(0.66, 0.91, curso));
      float aba = smoothstep(0.82, 0.99, curso);
      float volume = pessoa ? 0.13 * ombros + 0.092 * aba : 0.085 * curso;
      // A ponta da sombra recebe mais luz difusa que o pé.
      float abertura = mix(0.36, 1.13, curso);
      float penumbra = 1.0 - smoothstep(-0.022, vMais.x * abertura, borda - volume);
      float forca = pessoa ? 1.0 - 0.26 * curso : 0.91 - 0.24 * curso;
      a = max(a, penumbra * forca * (1.0 - 0.82 * uChuva));
#endif
    }
  } else if (tipo == 1) {
    // Lâmina circular, haste quadrada, tiro em losango e sela oval.
    vec2 q = abs(vLocal);
    float d = length(q) - vMeia.x;
    if (vMais.x == 2.0) d = caixa(vLocal, vMeia * 0.88, vMeia.x * 0.25);
    if (vMais.x == 3.0) d = (q.x + q.y - vMeia.x * 1.14) * 0.7071;
    if (vMais.x == 4.0) d = length(q * vec2(1.18, 0.93)) - vMeia.x;
    // de longe quem manda e a cor do bando: o branco afina, e a faixa da cor engrossa
    float longe = deLonge();
    float forte = traco(d, mix(vMais.y == 1.0 ? 1.35 : 2.4, 1.0, longe)); float fora = traco(d - fwidth(d) * mix(2.2, 2.0, longe), mix(2.0, 3.2, longe));
    a = max(forte, fora * mix(0.75, 1.0, longe)) + dentro(d) * 0.13;
    if (vMais.y == 1.0) a *= 1.0 - smoothstep(0.64, 0.88, abs(vLocal.x) / vMeia.x);
    vec3 linha = vMais.y > 1.5 ? vec3(1.0, 0.62, 0.10) : vec3(0.88, 0.97, 1.0);
    cor = mix(vTinta.rgb, linha, forte);
  } else if (tipo == 2 || tipo == 5) {
    float d = caixa(vLocal, vMeia, 0.06);
    float tracejado = tipo == 5 ? 1.0 : 1.0;
    a = traco(d, 3.0) * tracejado + dentro(d) * 0.16;
    // a recusa tem hachura: nao depende so da cor
    if (tipo == 5) a = max(a, dentro(d) * 0.42 * smoothstep(0.35, 0.65, abs(fract((vMundo.x + vMundo.z) * 2.2) * 2.0 - 1.0)));
  } else if (tipo == 3) {
    float t = vMais.x; float r = length(vLocal);
    float d = r - vMeia.x * mix(1.0, 0.45, clamp(t * 2.5, 0.0, 1.0));
    // Rosa de quatro pontas no destino. A orla escura a destaca
    // também em areia clara, sem depender só da cor do marcador.
    vec2 q = abs(vLocal);
    float pino = max(q.x, q.y) + 2.3 * min(q.x, q.y) - vMeia.x * 0.65;
    float orla = traco(d, 5.5);
    float risco = traco(d, 2.3);
    float estrela = dentro(pino);
    cor = mix(vec3(0.085, 0.033, 0.012), cor, risco);
    cor = mix(cor, vec3(1.0, 0.63, 0.16), estrela);
    a = max(orla, max(estrela, dentro(d) * 0.47)) * (1.0 - smoothstep(0.65, 1.0, t));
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
    if (qual == 0) d = max(abs(q.y - 0.38 + abs(q.x) * 0.62) - 0.25, abs(q.x) - 0.92);
    else if (qual == 1) d = max(abs(q.y - 0.52 + abs(q.x) * 1.25) - 0.42, abs(q.x) - 0.94) * 0.62;
    else if (qual == 2) d = caixa(vec2(q.x, abs(q.y) - 0.60), vec2(0.94, 0.27), 0.10);
    else d = (abs(q.x) * 0.85 + abs(q.y) - 0.92) * 0.70;
    d *= vMeia.y;
    float w = max(fwidth(vLocal.y), 1e-5);
    float miolo = 1.0 - smoothstep(-0.5, 0.5, d / w); float borda = 1.0 - smoothstep(-0.5, 0.5, (d - 0.78 * w) / w);
    cor = mix(vec3(0.86, 0.74, 0.52), vTinta.rgb, miolo * 0.92); // O traço no chão cede à roupa à medida que a figura cresce.
    a = borda * 0.55 * (1.0 - smoothstep(22.0, 38.0, uPx));
  } else if (tipo == 13) {
    // a vida que resta, da esquerda para a direita, numa caixa escura
    float d = caixa(vLocal, vMeia, 0.02); float w = max(fwidth(vLocal.y), 1e-5);
    float miolo = 1.0 - smoothstep(-0.5, 0.5, (d + 1.1 * w) / w);
    float cheia = step(vLocal.x / vMeia.x * 0.5 + 0.5, vMais.x);
    cor = mix(vec3(0.02, 0.012, 0.008), mix(vec3(0.075, 0.045, 0.030), vTinta.rgb, cheia), miolo); a = dentro(d) * (cheia * vMais.x > 0.99 ? 0.79 : 0.96);
    if (d > 0.0 && dot(vLigacao, vLigacao) > 0.00001) {
      vec2 pixel = max(fwidth(vLocal), vec2(0.00001));
      vec2 ponto = vLocal / pixel, alvo = vLigacao / pixel;
      float t = clamp(dot(ponto, alvo) / dot(alvo, alvo), 0.0, 1.0);
      float fio = length(ponto - t * alvo);
      cor = mix(vec3(0.98, 0.79, 0.44), vec3(0.025, 0.014, 0.008), smoothstep(0.24, 0.75, fio));
      a = 0.78 * (1.0 - smoothstep(0.56, 1.17, fio));
    }
  } else if (tipo == 16) {
    // a terra revolvida embaixo de quem caiu: beira torta, torrao claro
    float mao = texture2D(uRuido, vMundo.xz * 0.55).g;
    a = 1.0 - smoothstep(0.62, 0.98, length(vLocal / vMeia) + (mao - 0.5) * 0.7);
    cor = vTinta.rgb * (0.72 + 0.56 * texture2D(uRuido, vMundo.xz * 1.9).r);
  } else if (tipo == 17) {
    // o bando visto de longe: um disco na cor do lado, com a arma da maioria em claro
    vec2 q = vLocal / vMeia; float r = length(q); int qual = int(vMais.x + 0.5); float d;
    if (qual == 0) { vec2 p = mat2(0.7071, 0.7071, -0.7071, 0.7071) * q; d = min(max(abs(p.x) - 0.12 * smoothstep(-0.70, -0.42, p.y), abs(p.y + 0.18) - 0.50), min(max(abs(p.x) - 0.26, abs(p.y - 0.34) - 0.06), max(abs(p.x) - 0.08, abs(p.y - 0.52) - 0.16))); }
    else if (qual == 1) { vec2 p = mat2(0.94, 0.34, -0.34, 0.94) * q; d = min(max(abs(p.x) - 0.055, abs(p.y - 0.10) - 0.62), max(abs(p.x) - 0.20 * (p.y + 0.80) / 0.44, p.y + 0.36)); }
    else if (qual == 2) d = min(abs(r - 0.52) - 0.10, r - 0.20);
    else { vec2 p = q + vec2(0.0, 0.06); d = p.y < 0.0 ? abs(length(p) - 0.42) - 0.14 : max(abs(abs(p.x) - 0.42) - 0.14, p.y - 0.54); }
    float w = max(fwidth(q.x), 1e-5);
    cor = mix(vec3(0.030, 0.016, 0.010), vTinta.rgb, 1.0 - smoothstep(-0.5, 0.5, (r - 0.86) / w));
    cor = mix(cor, vec3(0.030, 0.016, 0.010), 1.0 - smoothstep(-0.5, 0.5, (d - 1.0 * w) / w));
    cor = mix(cor, vec3(0.95, 0.86, 0.66), 1.0 - smoothstep(-0.5, 0.5, d / w));
    // Deixar a silhueta aparecer no fundo do disco, preservando a arma e a borda.
    float tinta = max(smoothstep(0.65, 0.86, r), 1.0 - smoothstep(0.0, w, d));
    a = mix(0.87, 1.0, tinta) * (1.0 - smoothstep(-0.5, 0.5, (r - 0.97) / w));
    if (r > 0.98 && dot(vLigacao, vLigacao) > 1.0) {
      float t = clamp(dot(q, vLigacao) / dot(vLigacao, vLigacao), 0.0, 1.0);
      float fio = length(q - t * vLigacao) / w;
      cor = mix(vec3(0.92, 0.70, 0.39), vec3(0.047, 0.022, 0.012), smoothstep(0.35, 0.82, fio));
      a = (1.0 - smoothstep(0.63, 1.24, fio)) * (1.0 - smoothstep(0.62, 1.0, t)) * 0.84;
    }
  } else if (tipo == 18) {
    // quem fere de perto: a ponta virada para ele, com beira de osso e um fio escuro por fora
    vec2 q = vLocal / vMeia;
    float d = max(abs(q.x) * 1.15 + q.y * 0.85 - 0.62, -q.y - 0.62 + abs(q.x) * 0.55) * vMeia.y; float w = max(fwidth(vLocal.y), 1e-5);
    cor = mix(vec3(0.030, 0.008, 0.036), mix(vec3(0.95, 0.86, 0.66), vTinta.rgb, 1.0 - smoothstep(-0.5, 0.5, d / w)), 1.0 - smoothstep(-0.5, 0.5, (d - 1.4 * w) / w)); a = 1.0 - smoothstep(-0.5, 0.5, (d - 2.3 * w) / w);
  } else if (tipo == 14 || tipo == 15) {
    // quem ameaca de longe leva o alvo; quem vem a cavalo, a divisa dupla de bico para ele
    vec2 q = vLocal / vMeia; float r = length(q);
    float d = tipo == 14 ? min(abs(r - 0.72) - 0.17, r - 0.27)
      : max(min(abs(q.y + 0.62 - abs(q.x) * 0.85), abs(q.y - 0.08 - abs(q.x) * 0.85)) - 0.21, abs(q.x) - 0.90) * 0.76;
    d *= vMeia.y;
    float w = max(fwidth(vLocal.y), 1e-5);
    cor = mix(vec3(0.030, 0.008, 0.036), mix(vec3(0.95, 0.86, 0.66), vTinta.rgb, 1.0 - smoothstep(-0.5, 0.5, d / w)), 1.0 - smoothstep(-0.5, 0.5, (d - 1.4 * w) / w)); a = 1.0 - smoothstep(-0.5, 0.5, (d - 2.3 * w) / w);
  } else if (tipo == 7) {
    // a planta riscada a cal no chao: a linha falha onde a mao falhou
    float d = abs(caixa(vLocal, vMeia, 0.02));
    float mao = texture2D(uRuido, vMundo.xz * 0.9).g;
    a = (1.0 - smoothstep(0.022, 0.055, d)) * smoothstep(0.22, 0.52, mao + 0.12);
  } else if (tipo == 8) {
    // a rua marcada: cal tracejada nas beiras; com a pedra entregue, o monte dela; com o obreiro batendo, a calha escura que vai sendo calcada
    float mao = texture2D(uRuido, vMundo.xz * 0.9).g;
    float corre = step(0.36, fract((vMundo.x + vMundo.z) * 1.5));
    float linha = beira(int(vMais.x + 0.5), 0.09, 0.028) * corre * smoothstep(0.16, 0.42, mao + 0.12);
    cor = vec3(0.50, 0.38, 0.25); a = 0.22 * (0.75 + 0.5 * mao);
    if (vMais.y > 0.4) {
      float w = max(fwidth(vLocal.x), 1e-5);
      float cava = 1.0 - smoothstep(0.40 - w, 0.40 + w, max(abs(vLocal.x), abs(vLocal.y)) + (mao - 0.5) * 0.10);
      cor = mix(cor, vec3(0.085, 0.055, 0.032), cava); a = max(a, cava * 0.88);
      // o calcamento avanca de norte para sul, em dentes
      float feito = vMais.y > 0.75 ? 0.24 : -0.10;
      float pronto = cava * (1.0 - smoothstep(-0.02, 0.02, vLocal.y - feito + (floor(fract(vLocal.x * 3.0 + 0.5) * 2.0) - 0.5) * 0.10));
      cor = mix(cor, vec3(0.50, 0.42, 0.29) * (0.82 + 0.36 * mao), pronto); a = max(a, pronto * 0.96);
    } else if (vMais.y > 0.1) {
      vec3 p = pedras(vLocal, mao);
      cor = mix(cor, vec3(0.06, 0.045, 0.03), p.z * 0.9); a = max(a, p.z * 0.55);
      cor = mix(cor, mix(vec3(0.15, 0.145, 0.13), vec3(0.62, 0.59, 0.52), p.y), p.x); a = max(a, p.x);
    }
    cor = mix(cor, vTinta.rgb, linha); a = max(a, linha * 0.95);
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
  // o que a mao do jogador marca ele ve em qualquer lugar; o que esta no mundo, so onde ja se passou
#ifdef DA_MAO
  a *= vTinta.a;
#else
  a *= vTinta.a * smoothstep(0.22, 0.6, n.g);
#endif
  if (a < 0.004) discard;
  gl_FragColor = vec4(cor, min(a, 1.0));
  #include <colorspace_fragment>
}`;

const ATRIBUTOS = { iDe: 4, iForma: 4, iCor: 4, iMais: 3 } as const;

export class Marcas {
  private readonly material: ShaderMaterial;
  private readonly plano: PlaneGeometry;
  private readonly lote: Lote;

  /** `divisoes`: quantas vezes o quadro se dobra para deitar no relevo. `ordem`: quem pinta por cima.
   *  `daMao`: marca que o jogador poe, e que por isso a nevoa nao cobre. */
  constructor(cena: Scene, a: Ambiente, fracao: IUniform<number>, teto: number, divisoes: number, ordem: number, porCima: boolean, daMao = false, silhuetas?: DataTexture) {
    this.material = new ShaderMaterial({
      defines: daMao ? { DA_MAO: 1 } : silhuetas ? { SOMBRA_DE_CASA: 1 } : {},
      vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms: { ...a, uFracao: fracao, ...(silhuetas ? { uSilhuetas: { value: silhuetas } } : {}) },
      transparent: true, depthWrite: false, depthTest: !porCima, blending: NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.plano = new PlaneGeometry(2, 2, divisoes, divisoes).rotateX(-Math.PI / 2) as PlaneGeometry;
    this.lote = new Lote(cena, this.plano, this.material, null, ATRIBUTOS, teto);
    this.lote.malha.receiveShadow = false;
    this.lote.malha.renderOrder = ordem;
  }
  get quantos(): number { return this.lote.quantos; }
  limpar(): void { this.lote.limpar(); }
  por(tipo: number, x0: number, z0: number, x1: number, z1: number, meiaX: number, meiaZ: number, giro: number, r: number, g: number, b: number, forca: number, mais = 0, jeito = 0, lateral = 0): void {
    const n = this.lote.proximo();
    if (n < 0) return;
    const i = n * 4; const { iDe, iForma, iCor, iMais } = this.lote.dados as Record<keyof typeof ATRIBUTOS, Float32Array>;
    iDe[i] = x0; iDe[i + 1] = z0; iDe[i + 2] = x1; iDe[i + 3] = z1;
    iForma[i] = meiaX; iForma[i + 1] = meiaZ; iForma[i + 2] = giro; iForma[i + 3] = tipo;
    iCor[i] = r; iCor[i + 1] = g; iCor[i + 2] = b; iCor[i + 3] = forca;
    iMais[n * 3] = mais; iMais[n * 3 + 1] = jeito; iMais[n * 3 + 2] = lateral;
  }
  enviar(): void { this.lote.enviar(); }
  descartar(): void { this.lote.descartar(); this.plano.dispose(); this.material.dispose(); }
}
