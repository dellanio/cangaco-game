// A familia "peca": predio, planta, mercadoria, cerca. Geometria de tools/sertao/blender, uma instancia por coisa no mapa.
import { GLSL_NORMAL_DA_CAMADA } from './material';
import type { Trechos } from './material';
import { GLSL_LOTE_UNICO } from './lote-unico';
import { RUMO_NO_PIVO } from './rumo';

/**
 * `iLugar`: x, y, z e giro. `iEstado`: obra 0..1, dano 0..1, fase do ciclo em voltas, escala. `iTinta`: a cor do bando, que so
 * pega no pano; ou, com o quarto numero em 0,5, muro caiado: o vermelho e a altura da capa; ou, de 1 a 2, planta: a cor tinge tudo e a fracao diz quanto ela seca no verao.
 */
export const TRECHOS_DA_PECA: Trechos = {
  vertice: /* glsl */`
attribute vec4 aTom; attribute vec4 aDados; attribute vec2 aMarca;
${GLSL_LOTE_UNICO(12)}
vec4 iLugar; vec4 iEstado; vec4 iTinta;
varying vec2 vUvDaCamada; varying vec4 vTom; varying float vCamada; varying vec4 vTinta; varying float vPano; varying float vDano; varying float vPlanta; varying float vCasa;
`,
  posicao: /* glsl */`
  acharCopia(); iLugar = daCopia(0); iEstado = daCopia(1); iTinta = daCopia(2);
  vec3 p = position; vec3 n = normal;
  int parte = int(aMarca.x + 0.5);
  if (parte > 0) {
    vec4 pivo = parte < 12 ? pivoDe(parte) : vec4(0.0);
    vec3 q = p - pivo.xyz;
    // ANDAR em materia/familia-de-pecas.ts: 1 a 3 dao a volta num eixo, 4 e o fole, 5 a bandeira, 6 a 8 o bicho, 9 e 10 o pano
    int andar = int(pivo.w + 0.5);
    float a = iEstado.z * 6.2831853; float c = cos(a); float s = sin(a);
    if (andar == 5) {
      // a bandeira ondula do mastro para a ponta, na mesma rajada que curva o capim: sem vento ela cai, com vento ela estica
      float solta = max(0.0, q.x);
      vec3 sopro = balanco(iLugar.xyz, 1.0); float forca = clamp(length(sopro.xz) * 1.6, 0.25, 1.0);
      float volta = uTela * 5.0 - solta * 9.0 + iLugar.x;
      q.z += (sin(volta) * 0.42 * (0.45 + 0.55 * forca) + sopro.z * 0.5) * solta; q.y -= solta * mix(0.42, 0.06, forca);
      n = normalize(n + vec3(-cos(volta) * 0.55 * forca, 0.0, 0.0) * sign(n.z));
    } else if (andar >= 6 && andar <= 8) {
      // o ciclo diz quanto a cabeca baixou; em zero o bicho esta parado, e o rabo tambem
      float r = fract(pivo.w) * ${(2 * Math.PI / RUMO_NO_PIVO).toFixed(6)};
      vec3 eixo = vec3(cos(r), 0.0, sin(r)); float baixou = iEstado.z; float v;
      // A Cocheira envia 1 + fase do criador. O focinho desce após a entrega do feixe.
      if (baixou >= 1.0) {
        float t = fract(baixou);
        baixou = 0.04 + 0.43 * smoothstep(0.49, 0.76, t) * (1.0 - smoothstep(0.80, 1.0, t));
      }
      if (andar == 8) { eixo = vec3(-eixo.z, 0.0, eixo.x); v = baixou > 0.0 ? sin(uTempo * 3.1 + iLugar.x * 7.0 + iLugar.z * 3.0) * 0.42 : 0.0; }
      else v = 1.45 * (andar == 6 || baixou == 0.0 ? baixou : 1.0 - baixou);
      float cv = cos(v); float sv = sin(v);
      q = q * cv + cross(eixo, q) * sv + eixo * dot(eixo, q) * (1.0 - cv);
      n = n * cv + cross(eixo, n) * sv + eixo * dot(eixo, n) * (1.0 - cv);
    } else if (andar == 9) {
      // o pano do toldo enche e murcha entre as varas, que ficam onde estao
      vec3 sopro = balanco(iLugar.xyz + pivo.xyz, 1.0); float forca = clamp(length(sopro.xz), 0.0, 1.2);
      float solta = max(0.0, 1.0 - q.x * q.x * 2.1);
      float onda = q.x * 5.0 + q.z * 4.0 - uTela * 4.2 + iLugar.x + pivo.x * 3.0;
      q.y += solta * (forca * 0.085 + sin(onda) * 0.030 * (0.3 + forca));
      if (q.y < -0.06) q.z += sin(onda * 1.7) * 0.05 * (0.3 + forca);
      n = normalize(n + vec3(-cos(onda) * 0.30 * solta * (0.3 + forca), 0.0, 0.0));
    } else if (andar == 10) {
      // o que pende da corda balanca de baixo para cima, preso no alto
      vec3 sopro = balanco(iLugar.xyz + pivo.xyz, 1.0); float solta = max(0.0, -q.y);
      float onda = q.x * 8.0 - uTela * 3.6 + iLugar.x * 2.0 + iLugar.z;
      float abre = clamp(sopro.z * 1.3 + sopro.x * 0.5, 0.0, 0.9) + sin(onda) * 0.16 * (0.25 + length(sopro.xz));
      q.z += solta * abre; q.x += solta * sopro.x * 0.25; q.y += solta * abre * abre * 0.35;
      n = normalize(n + vec3(-cos(onda) * 0.35, abre * 0.6, 0.0) * sign(n.z + 0.001));
    } else if (andar == 11) {
      // A massa se alarga sob as palmas e recupera o volume ao ser dobrada.
      float h = 1.0 - 0.48 * iEstado.z;
      vec3 escala = vec3(inversesqrt(h), h, 1.0);
      q *= escala; n = normalize(n / escala);
    } else if (andar == 12) {
      float t = fract(iEstado.z);
      float pega = smoothstep(0.04, 0.30, t);
      float solta = smoothstep(0.30, 0.68, t);
      float visivel = smoothstep(0.0, 0.10, t) * (1.0 - smoothstep(0.67, 0.76, t));
      q *= visivel;
      q += vec3(0.22 - 0.13 * pega - 0.09 * solta, 0.03 + 0.26 * pega - 0.30 * solta, -0.18 + 0.18 * solta);
    } else if (andar == 13) {
      float ang = 0.23 * s;
      mat2 inclina = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
      q.yz = inclina * q.yz; n.yz = inclina * n.yz;
      q.z += 0.038 * s;
    } else if (andar == 14) {
      q.x += 0.18 * (smoothstep(0.0, 0.51, iEstado.z) - smoothstep(0.62, 0.98, iEstado.z));
    } else if (andar == 15) {
      float u = clamp((iEstado.z - 0.43) / 0.29, 0.0, 1.0);
      float lado = sign(q.x);
      q *= smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.71, 1.0, u));
      q += vec3(lado * 0.21 * u, 0.64 * u * (1.0-u) - 0.15*u, 0.13*u);
    } else if (andar == 16) {
      float levanta = smoothstep(0.0, 0.28, iEstado.z) - smoothstep(0.68, 0.88, iEstado.z);
      q.y += levanta * (0.22 - 0.045 * cos(a * 4.0));
      q.z -= 0.04 * levanta;
    } else if (andar == 17) {
      float golpe = smoothstep(0.09, 0.41, iEstado.z) - smoothstep(0.49, 0.70, iEstado.z);
      q.y *= 1.0 - 0.35 * golpe;
      q.x += 0.045 * golpe;
    } else if (andar == 18) {
      float pega = smoothstep(0.0, 0.32, iEstado.z);
      float solta = smoothstep(0.32, 0.64, iEstado.z);
      q *= smoothstep(0.0, 0.12, iEstado.z) * (1.0 - smoothstep(0.65, 0.76, iEstado.z));
      q += vec3(-0.22 + 0.10 * pega + 0.12 * solta, 0.20 + 0.20 * pega - 0.40 * solta, -0.09 + 0.09 * solta);
    } else if (andar == 19) {
      // A borda superior fica presa à trave enquanto o pescador repuxa a malha.
      float puxa = smoothstep(0.49, 0.72, iEstado.z) - smoothstep(0.80, 1.0, iEstado.z);
      q.xy += vec2(0.09, 0.07) * puxa * smoothstep(0.0, 0.26, q.x) * smoothstep(0.0, 0.28, -q.y);
    } else if (andar == 20) {
      q.x -= 0.16 * (smoothstep(0.0, 0.54, iEstado.z) - smoothstep(0.66, 1.0, iEstado.z));
    } else if (andar == 21) {
      q.x += 0.035 * sin(2.0 * a);
    } else if (andar == 22) {
      float estica = smoothstep(0.32, 0.61, iEstado.z) - smoothstep(0.73, 1.0, iEstado.z);
      q.x *= 1.0 + 0.21 * estica;
      q.y += 0.045 * estica;
    } else if (andar == 23) {
      q.z += 0.018 * s;
    } else if (andar == 24 || andar == 25) {
      bool vaso = andar == 24;
      float sobe = smoothstep(0.0, 0.29, iEstado.z) - smoothstep(vaso ? 0.79 : 0.61, vaso ? 1.0 : 0.85, iEstado.z);
      float vira = smoothstep(0.29, vaso ? 0.49 : 0.61, iEstado.z) - smoothstep(vaso ? 0.64 : 0.61, vaso ? 0.79 : 0.85, iEstado.z);
      float ang = (vaso ? -0.76 : 0.29) * vira;
      mat2 rot = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
      q.xy = rot * q.xy + vec2((vaso ? 0.065 : -0.095) * vira, (vaso ? 0.175 : 0.14) * sobe);
      n.xy = rot * n.xy;
    } else if (andar == 26 || andar == 27) {
      float impacto = smoothstep(0.39, 0.43, iEstado.z) - smoothstep(0.43, 0.59, iEstado.z);
      q.y *= 1.0 - 0.15 * impacto;
      q.x += (andar == 26 ? 0.037 : -0.015) * impacto;
    } else if (andar >= 28 && andar <= 34) {
      // Atendimento civil. Fase zero é o repouso sem atendente.
      float u = 0.5 * (1.0 - c);
      if (andar == 28) q.xy += vec2(-0.045, 0.14) * u;
      if (andar == 29) q.y += 0.04 * u;
      if (andar == 30) q.yz += vec2(0.066, 0.11) * u;
      if (andar == 31) q.xyz += vec3(-0.1, 0.093, 0.04) * u;
      if (andar == 32) {
        float ang = 0.66 * s;
        mat2 oscila = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
        q.xy = oscila * q.xy; n.xy = oscila * n.xy;
      }
      if (andar == 33) q.y += 0.18 * (smoothstep(0.0, 0.33, iEstado.z) - smoothstep(0.33, 0.53, iEstado.z));
      if (andar == 34) q.yz += vec2(0.19, 0.073) * u;
    } else if (andar == 35) {
      float t = max(0.0, iEstado.z - 0.35);
      float ang = -0.34 * sin(t * 21.0) * exp(-6.5 * t) * (1.0 - smoothstep(0.51, 0.65, t));
      mat2 inclina = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
      q.xy = inclina * q.xy; n.xy = inclina * n.xy;
    } else if (andar == 1) { q.xy = mat2(c, s, -s, c) * q.xy; n.xy = mat2(c, s, -s, c) * n.xy; }
    else if (andar == 2) { q.xz = mat2(c, s, -s, c) * q.xz; n.xz = mat2(c, s, -s, c) * n.xz; }
    else if (andar == 3) { q.yz = mat2(c, s, -s, c) * q.yz; n.yz = mat2(c, s, -s, c) * n.yz; }
    // o fole enche e esvazia, com o fundo preso no cavalete
    else if (andar == 4) q.y *= 0.62 + 0.38 * c;
    p = q + pivo.xyz;
  }
  // Abertura do galho e inclinação do tronco. A transformação afim
  // preserva as junções e a raiz, inclusive no passe de profundidade.
  if (iEstado.z < 0.0 && iTinta.a >= 1.0 && iTinta.a < 2.0) {
    float abre = -iEstado.z;
    float ventoAntigo = (iTinta.a == 1.0 ? 0.36 : 0.21) * sin(3.0 * iLugar.w);
    // Porte próprio de cada planta, estável no mapa e na sombra.
    float idade = fract(dot(floor(iLugar.xz * 2.0), vec2(0.317, 0.729)));
    float porteVertical = (1.4 - 0.41 * abre) * mix(0.81, 1.16, idade);
    p.x = p.x * abre + p.y * ventoAntigo;
    p.y *= porteVertical;
    // Travessia da rajada pela copa. A base do tronco fica imóvel.
    float rajada = uTempo * 1.28 + dot(iLugar.xz, vec2(0.31, 0.54));
    float flexao = smoothstep(0.18, 1.65, p.y);
    p.xz += uVento * flexao * (0.058 * sin(rajada) + 0.022 * sin(rajada * 2.1 + p.y));
    n.x /= abre;
    n.y = (n.y - n.x * ventoAntigo) / porteVertical;
    n = normalize(n);
  }
  // A marca negativa identifica o edifício. O pé permanece no chão e a
  // cobertura sobe junto com a parede nos passes de cor e profundidade.
  if (iTinta.a < 0.0 || iTinta.a > 2.5) {
    p.y *= 1.12;
    n.y /= 1.12;
    n = normalize(n);
  }
  bool ruina = aDados.y == 0.0;
  bool caiu = iEstado.y >= 0.98;
  // a parede que caiu vira um toco de altura irregular
  if (caiu && !ruina) { float toco = fract(sin(dot(floor(p.xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453); p.y = min(p.y, 0.05 + 0.30 * toco * toco); }
  // o entulho fica por cima do telhado que desabou
  if (ruina) p.y = p.y * 1.5 + 0.04;
  float cg = cos(iLugar.w); float sg = sin(iLugar.w);
  mat3 giro = mat3(cg, 0.0, -sg, 0.0, 1.0, 0.0, sg, 0.0, cg);
  lugar = giro * p * iEstado.w + iLugar.xyz;
  virado = giro * n;
  if (parte == 10) { float k = p.y * iEstado.w; lugar += balanco(lugar, 0.075 * k * k + 0.03 * k); }
  bool some = ruina ? !caiu : (iEstado.x < aDados.y || iEstado.x > aDados.z || (caiu ? 8.0 : iEstado.y) >= aDados.w);
  if (some) lugar = vec3(0.0, -900.0, 0.0);
`,
  fragmento: /* glsl */`
uniform mat4 projectionMatrix;
varying vec2 vUvDaCamada; varying vec4 vTom; varying float vCamada; varying vec4 vTinta; varying float vPano; varying float vDano; varying float vPlanta; varying float vCasa;
`,
  funcoes: GLSL_NORMAL_DA_CAMADA,
  recorte: /* glsl */`
  float cam = floor(vCamada + 0.5);
  vec3 rel = texture(uRelevo, vec3(vUvDaCamada, cam)).rgb;
  float cobre = 1.0;
  if (cam == 18.0) {
    // a folha recortada mora no verde do relevo; de longe a media dilui o recorte, e o nivel devolve o corpo
    vec2 tx = fwidth(vUvDaCamada) * 512.0;
    float longe = max(0.0, log2(max(tx.x, tx.y)));
    cobre = rel.g * (1.0 + longe * 0.28);
    cobre = clamp((cobre - 0.5) / max(fwidth(cobre), 0.0001) + 0.5, 0.0, 1.0);
    if (cobre < 0.05) discard;
    rel = vec3(rel.r, rel.b, 0.78);
  }
`,
  varyings: 'vUvDaCamada = uv; vTom = aTom; vCamada = aDados.x; vTinta = vec4(iTinta.rgb, iLugar.y); vPano = aMarca.y; vDano = aDados.y == 0.0 ? 0.30 : iEstado.y; vPlanta = iTinta.a; vCasa = fract(dot(floor(iLugar.xz * 2.0 + 0.25), vec2(0.381966, 0.754878)) + 0.55);',
  clara: 'vPlanta > 2.5',
  superficie: /* glsl */`
  vec3 foto = texture(uCor, vec3(vUvDaCamada, cam)).rgb;
  bool neutra = cam == 17.0 || cam == 14.0;
  cor = foto * vTom.rgb * (neutra ? 4.0 : 2.0);
  // a conta do lugar e soma, sem seno: da o mesmo tom em toda placa de video
  if (cam == 11.0) {
    cor = mix(cor, vec3(dot(cor, vec3(0.30, 0.59, 0.11))), 0.09);
    // cada casa tem a fornada dela: o tom do barro e a mancha de limo e chuva saem do lugar da casa, e nao mudam mais
    vec2 q = vMundo.xz * 0.21 + vCasa * 7.0;
    float limo = smoothstep(0.47, 0.56, texture2D(uRuido, q).r * 0.55 + texture2D(uRuido, q * 3.7).g * 0.45);
    cor *= mix(vec3(0.78, 0.77, 0.81), vec3(1.15, 1.12, 1.04), vCasa);
    cor = mix(cor, cor * vec3(0.42, 0.50, 0.46), limo * (0.26 + 0.40 * fract(vCasa * 5.0)));
  }
  cor = mix(cor, vTinta.rgb * (0.45 + 1.1 * foto.r), vPano);
  // a planta na mao: o predio de verdade, vazado e tingido, para medir a altura e a porta antes de pagar
  if (vPlanta > 2.5) { if (cameraPosition.y < 0.0) discard; if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard; cor = mix(cor, vTinta.rgb, 0.60); }
  else if (vPlanta >= 1.0) {
    cor *= vTinta.rgb * 2.0;
    float murcha = (vPlanta - 1.0) * (1.0 - uVerde);
    cor = mix(cor, dot(cor, vec3(0.3, 0.55, 0.15)) * vec3(1.75, 1.25, 0.62), murcha * 0.85);
  }
  // a taipa mostra de que e feita: barro claro e gretado, reboco caido e, no buraco dele, a trama de varas em pe e deitadas
  if (cam == 6.0) {
    vec2 q = vUvDaCamada * 1.7 + vec2(vCasa, fract(vCasa * 13.0)) * 2.8; float fino = 1.0 - smoothstep(0.018, 0.046, max(fwidth(q.x), fwidth(q.y)));
    vec4 m1 = texture2D(uRuido, q * 0.11 + 0.21); vec4 m2 = texture2D(uRuido, q * 0.47);
    // barro seco e ocre claro, sem o veio nem o vermelho da madeira
    float luz = dot(cor, vec3(0.30, 0.59, 0.11));
    cor = mix(vec3(luz), vec3(0.36, 0.235, 0.125), 0.55) * vec3(1.50, 1.42, 1.28) * (0.88 + 0.24 * m1.g);
    float caiu = smoothstep(0.530, 0.560, m1.r * 0.45 + m2.g * 0.55);
    float ax = (fract(q.x / 0.19 + (m2.b - 0.5) * 0.10) - 0.5) * 0.19;
    float ay = (fract(q.y / 0.19 + (m2.r - 0.5) * 0.10) - 0.5) * 0.19;
    float emPe = 1.0 - smoothstep(0.022, 0.032, abs(ax));
    float deitada = 1.0 - smoothstep(0.022, 0.032, abs(ay));
    vec3 miolo = mix(vec3(0.050, 0.030, 0.018), vec3(0.205, 0.130, 0.072) * (1.0 + 12.0 * ax), emPe);
    miolo = mix(miolo, vec3(0.300, 0.200, 0.115) * (1.0 + 14.0 * ay), deitada);
    float greta = (1.0 - smoothstep(0.004, 0.022, abs(m2.a - 0.5))) * (1.0 - caiu) * fino;
    cor *= 1.0 - 0.42 * greta;
    cor = mix(cor, mix(cor * 0.60, miolo, fino), caiu) * (1.0 - 1.2 * caiu * (1.0 - caiu) * fino);
  }
  // o muro caiado: o reboco que caiu mostra a pedra, e da capa desce o escorrido da chuva. Pelo lugar no mundo, nunca igual
  if (vPlanta > 0.25 && vPlanta < 0.75 && cam == 7.0) {
    vec2 q = vec2(vMundo.x + vMundo.z, vMundo.y); float h = vMundo.y - vTinta.a;
    float buraco = texture2D(uRuido, q * vec2(0.13, 0.17) + 0.43).r * 0.55 + texture2D(uRuido, q * 0.61).g * 0.45;
    float caiu = smoothstep(0.540, 0.556, buraco); float beira = smoothstep(0.500, 0.540, buraco) * (1.0 - caiu);
    vec3 pedra = texture(uCor, vec3(q * 0.80, 8.0)).rgb * vec3(1.72, 1.62, 1.44);
    float fio = texture2D(uRuido, vec2(q.x * 0.83, q.y * 0.045 + 0.7)).b; float desce = clamp((vTinta.r - h) / 0.62, 0.0, 1.0);
    float escorre = smoothstep(0.44, 0.62, fio + 0.16 * (1.0 - desce)) * (1.0 - desce * desce) * step(h, vTinta.r);
    // A cal absorve umidade junto ao chão em alturas irregulares.
    float rodape = 1.0 - smoothstep(0.02, 0.22 + 0.48 * buraco, h);
    cor *= mix(vec3(1.0), vec3(0.68, 0.56, 0.46), rodape * (0.46 + 0.54 * uMolhado));
    cor = mix(cor * (1.0 + 0.10 * beira), pedra, caiu) * (1.0 - 0.52 * escorre);
    rel = mix(rel, texture(uRelevo, vec3(q * 0.80, 8.0)).rgb, caiu);
  }
  aspero = clamp(0.78 + (rel.b - 0.78) * 1.06, 0.60, 1.0); metal = cam == 15.0 ? 0.42 : 0.0; oclusao = vTom.a;
  // A coordenada U acompanha o beiral. O canal e o encaixe da fiada
  // esmaecem antes de ocupar menos de três pixels, inclusive na face oposta.
  vec2 fiada = vUvDaCamada * vec2(5.0, 2.1);
  vec2 visivel = 1.0 - smoothstep(vec2(0.18), vec2(0.37), fwidth(fiada));
  float crista = 0.5 + 0.5 * cos(6.283185 * fiada.x);
  float encaixe = fract(fiada.y);
  float junta = exp(-14.0 * min(encaixe, 1.0 - encaixe)) * visivel.y;
  float loteTelha = fract(dot(floor(fiada + vec2(0.5, 0.0)), vec2(0.618, 0.413)) + vCasa);
  float esmalte = (0.42 + 0.58 * loteTelha) * smoothstep(0.09, 0.34, encaixe) * (1.0 - smoothstep(0.58, 0.94, encaixe));
  if (cam == 11.0) {
    // A sobreposição muda a inclinação perto do fim de cada peça.
    rel.g = clamp(rel.g + visivel.y * (0.15 * junta - 0.048 * esmalte), 0.28, 0.72);
    rel.r = clamp(rel.r + (0.12 + 0.072 * esmalte) * visivel.x * sin(6.283185 * fiada.x), 0.30, 0.70);
    cor *= (1.0 + (crista - 0.5) * 0.59 * visivel.x) * (1.0 - 0.26 * junta);
  }
  // Guardar a orientação da água antes do relevo fino das telhas.
  vec3 planoDoPano = (vec4(normal, 0.0) * viewMatrix).xyz;
  normal = inclinar(normal, vUvDaCamada, rel, cam == 11.0 ? 1.66 : cam == 12.0 ? 1.68 : 1.32);
  // poeira que sobe do terreiro e mancha a barra; fuligem com o dano
  vec3 grao = texture2D(uRuido, vMundo.xz * 0.35 + vMundo.y * 0.27).rgb;
  float barra = (vPlanta > 2.5 ? 0.0 : vPlanta >= 1.0 ? 0.35 : 1.0) * (1.0 - smoothstep(0.0, 0.34, vMundo.y - vTinta.a)) * (0.35 + 0.65 * grao.r);
  // A poeira se acumula nos recessos junto ao chão, longe das bandeiras.
  float deposito = barra * (1.0 - vPano) * (1.0 - uMolhado) * (1.0 - smoothstep(0.5, 0.96, vTom.a));
  cor = mix(cor, vec3(0.30, 0.177, 0.088), barra * 0.42 + deposito * 0.35);
  cor *= 0.90 + 0.2 * grao.g;
  float queima = smoothstep(0.95 - vDano, 1.25 - vDano, grao.b * 0.7 + grao.r * 0.3 + 0.18);
  // a casa que caiu e cinza e carvao, e nao um buraco preto: o entulho tem de aparecer sobre ela
  vec3 carvao = vDano > 0.97 ? mix(cor * 0.40, vec3(0.150, 0.128, 0.108), 0.25 + 0.45 * grao.r) : cor * 0.16;
  cor = mix(cor, carvao, queima * step(0.01, vDano));
  // em chamas, a beira do queimado e brasa viva, que respira
  float brasa = vDano >= 0.5 && vDano < 0.98 ? smoothstep(0.10, 0.45, queima) * (1.0 - smoothstep(0.45, 0.95, queima)) * (0.55 + 0.45 * sin(uTempo * 5.0 + grao.g * 25.0)) : 0.0;
  // Chapa de ferro oxidada. Contém o ponto branco do sol no telheiro da oficina.
  if (cam == 15.0) {
    float ferrugem = smoothstep(0.30, 0.74, rel.b * 0.45 + grao.r * 0.55);
    // O ferro escurecido junto ao chão é mais fosco que os gumes à altura da mão.
    float usoFerro = smoothstep(0.09, 0.45, vMundo.y - vTinta.a) * (1.0 - queima);
    aspero = mix(0.84, 0.24 + 0.28 * ferrugem, usoFerro);
    // A pátina cobre o metal sem apagar o brilho do gume recém-usado.
    metal = mix(0.22, 0.84, usoFerro * (1.0 - 0.72 * ferrugem));
    cor *= mix(vec3(0.93, 1.02, 1.11), vec3(1.03, 0.64, 0.43), ferrugem);
    // Chapa exposta acumula pó na face superior, facas verticais mantêm o fio.
    float poFerro = smoothstep(0.62, 0.92, (vec4(normal, 0.0) * viewMatrix).y);
    aspero = mix(aspero, 0.69 + 0.16 * ferrugem, poFerro);
    cor *= mix(vec3(1.0), vec3(0.80, 0.66, 0.53), poFerro);
  }
  // a agua do telhado que olha para o sul devolve a luz direto para a camera: barro e palha ficam foscos, molhados ou nao
  bool cobertura = cam == 11.0 || cam == 12.0;
  if (cobertura) {
    // A cal e a poeira quebram a repetição das fiadas, sem clarear os escombros.
    // Escorrimento no sentido da telha. A mancha atravessa fiadas, mas
    // os encaixes continuam no ponto esculpido na malha.
    vec2 origem = vec2(fract(vCasa * 17.0), fract(vCasa * 31.0));
    vec3 patina = texture2D(uRuido, origem + vUvDaCamada * vec2(0.43, 0.087)).rgb;
    float desgaste = smoothstep(0.35, 0.70, patina.g * 0.5 + grao.g * 0.26 + vCasa * 0.24) * (1.0 - queima);
    float chuvaAntiga = smoothstep(0.45, 0.68, patina.b * 0.63 + grao.r * 0.37);
    cor *= mix(vec3(1.0), vec3(0.62, 0.69, 0.72), chuvaAntiga * (1.0 - queima));
    cor *= mix(vec3(0.92, 0.86, 0.80), vec3(1.10, 1.17, 1.22), desgaste);
    // A água do telhado voltada ao norte fica mais fria, mesmo longe da câmera.
    float sul = smoothstep(-0.5, 0.5, planoDoPano.z);
    // Reflexo frio do céu e quente da terra nas águas opostas.
    float lateral = clamp(planoDoPano.x * 1.45, -1.0, 1.0);
    cor *= vec3(1.0) + lateral * vec3(0.34, 0.26, 0.16);
    cor *= mix(vec3(0.72, 0.78, 0.87), vec3(1.14, 1.08, 0.98), sul);
    // Escorridos escuros nas juntas e palha dourada nas pontas expostas.
    float goteira = smoothstep(0.36, 0.73, grao.b) * (1.0 - queima);
    cor *= 1.0 - 0.27 * junta * goteira;
    if (cam == 12.0) cor *= mix(vec3(0.84, 0.72, 0.62), vec3(1.34, 1.22, 1.05), grao.r);
    // A face lisa da telha recebe um brilho largo. Palha e argamassa espalham a luz.
    float face = smoothstep(0.36, 0.76, grao.r * 0.45 + rel.b * 0.55);
    aspero = cam == 11.0 ? mix(0.48, 0.88, clamp(face * 0.56 + desgaste * 0.44, 0.0, 1.0)) : max(aspero, 0.91 + 0.08 * desgaste);
    if (cam == 11.0) {
      // Barro vitrificado na crista e poroso no canal. Preserva a cor da queima.
      float barroVivo = (1.0 - queima) * (1.0 - uMolhado);
      cor *= mix(vec3(1.0), mix(vec3(0.71, 0.58, 0.48), vec3(1.23, 1.14, 1.04), crista), barroVivo * visivel.x);
      aspero = mix(max(aspero, 0.69), 0.56 + 0.12 * desgaste, visivel.x * crista * esmalte);
      // Peças de fornadas distintas, com cal na borda inferior e
      // barro exposto nas peças que perderam esmalte.
      float lasca = (1.0 - smoothstep(0.04, 0.19, encaixe)) * smoothstep(0.4, 0.73, grao.g);
      vec3 fornada = mix(vec3(0.68, 0.58, 0.54), vec3(1.28, 1.42, 1.51), loteTelha);
      cor *= mix(vec3(1.0), fornada + esmalte * crista * 0.32, visivel.x * visivel.y);
      cor = mix(cor, vec3(0.44, 0.27, 0.14), lasca * visivel.y * 0.68);
      // As cristas esmaltadas recebem o céu. Nas juntas o barro escurece.
      float aguaTelha = smoothstep(0.12, 0.66, uMolhado) * (1.0 - queima);
      cor *= mix(vec3(1.0), vec3(0.68, 0.58, 0.50), aguaTelha * (1.0 - crista * 0.6));
      aspero = mix(aspero, 0.31, aguaTelha * crista * esmalte);
    } else {
      // Feixes ressecados quebram a linha uniforme dos beirais de palha.
      // Carreiras de palha sobrepostas, com sombra fina sob a amarração.
      float borda = fract(fiada.y * (0.61 + 0.22 * vCasa) + patina.r * 0.24 + origem.y);
      cor *= 1.0 + (0.36 * borda - 0.13 - 0.48 * exp(-10.0 * borda)) * visivel.y;
      float feixe = texture2D(uRuido, vUvDaCamada * vec2(1.7, 0.11) + vCasa).g;
      cor *= mix(vec3(0.69, 0.58, 0.51), vec3(1.28, 1.25, 1.12), smoothstep(0.31, 0.72, feixe));
    }
  } else if (vPlanta >= 1.0 && vPlanta <= 2.5) {
    // A copa recebe mais céu nas pontas do que entre os galhos.
    float copa = smoothstep(0.55, 1.28, vMundo.y - vTinta.a);
    cor *= mix(1.0, 0.52 + 0.84 * grao.g + 0.21 * vCasa, copa);
    cor *= mix(vec3(1.05, 0.95, 0.81), vec3(0.82, 1.09, 0.96), vCasa * (0.6 + 0.4 * uVerde));
  }
  // Madeira polida pelo uso nos planos horizontais. Lascas e terra nas
  // soleiras. A sombra natural das tábuas verticais permanece escura.
  if (cam == 9.0 && vPlanta < 0.25) {
    float h = vMundo.y - vTinta.a;
    float horizontal = smoothstep(0.58, 0.94, (vec4(normal, 0.0) * viewMatrix).y);
    // Madeira escurecida pelo tempo, com a fibra superior cor de mel.
    cor *= mix(vec3(0.78, 0.54, 0.36), vec3(1.24, 1.09, 0.82), horizontal);
    float uso = horizontal * smoothstep(0.01, 0.07, h) * (1.0 - smoothstep(0.46, 0.63, h));
    float veios = texture2D(uRuido, vUvDaCamada * vec2(0.21, 1.75)).g;
    float polido = uso * smoothstep(0.26, 0.65, veios + 0.16 * grao.g);
    cor = mix(cor, vec3(0.51, 0.29, 0.13), polido * 0.62 * (1.0 - queima));
    float fibra = smoothstep(0.25, 0.72, veios);
    cor *= mix(vec3(0.70, 0.60, 0.51), vec3(1.27, 1.21, 1.14), fibra);
    aspero = mix(0.94 - 0.21 * fibra, 0.42, polido);
    oclusao = mix(oclusao, max(oclusao, 0.74), uso);
  }
  if (vPlanta < 0.0 && !cobertura && vPano < 0.01) {
    // Respingo de barro sobre a cal e a taipa. A altura acompanha o embasamento local.
    if (cam == 6.0 || cam == 7.0) {
      float reboco = vMundo.y - vTinta.a + (grao.g - 0.5) * 0.46 + (grao.b - 0.5) * 0.23;
      float respingo = (1.0 - smoothstep(0.13, 0.45, reboco)) * (1.0 - queima);
      cor *= mix(vec3(1.65, 1.57, 1.39), vec3(0.84, 0.57, 0.37), respingo);
      // A cal descasca acima do rodapé em manchas interrompidas.
      // A faixa mineral clara acompanha a altura local da umidade.
      vec2 face = vec2(vMundo.x + vMundo.z, vMundo.y - vTinta.a);
      vec2 mancha = texture2D(uRuido, face * vec2(0.46, 0.83)).rg;
      float marca = face.y - 0.38 - 0.16 * uMolhado + (mancha.r - 0.5) * 0.49 + (grao.g - 0.5) * 0.21;
      float crosta = 1.0 - smoothstep(0.015, 0.056, abs(marca));
      float barro = smoothstep(0.52, 0.63, mancha.g * 0.6 + grao.r * 0.4) * (1.0 - smoothstep(-0.10, 0.52, marca));
      cor = mix(cor, vec3(0.33, 0.16, 0.063) * (0.75 + 0.48 * grao.g), barro * (1.0 - queima));
      cor *= 1.0 + crosta * 0.34 * (1.0 - queima);
      aspero = mix(aspero, 0.96, barro);
      // Demãos de cal aplicadas em passadas curtas. O tom varia de
      // casa para casa e o escorrido estreito parte do beiral.
      vec2 cal = texture2D(uRuido, face * vec2(0.23, 0.91) + vCasa).rg;
      float coberturaCal = smoothstep(0.29, 0.71, cal.r * 0.63 + mancha.g * 0.37);
      float risco = texture2D(uRuido, face * vec2(1.19, 0.13) + vCasa).b;
      float escorrido = smoothstep(0.55, 0.68, risco) * smoothstep(0.34, 1.1, face.y + 0.4 * cal.g);
      vec3 pigmento = mix(vec3(0.73, 0.54, 0.36), vec3(1.13, 1.10, 1.01), coberturaCal);
      pigmento *= 1.0 - (0.26 + 0.24 * uMolhado) * escorrido;
      cor *= mix(vec3(1.0), pigmento, (1.0 - queima) * (1.0 - barro));
      // Barrado de terra vermelha sobre a cal. Os respingos rompem a
      // faixa de tinta e deixam aparecer o fundo mais claro nas quinas.
      float baseCal = face.y - 0.69 + 0.042 * (risco - 0.5);
      float lasca = texture2D(uRuido, face * vec2(1.85, 2.76) + vCasa).r;
      float falha = smoothstep(0.56, 0.69, 0.57 * lasca + 0.43 * mancha.g);
      float limite = baseCal + falha * 0.17;
      float barrado = (1.0 - smoothstep(-0.02, 0.015, limite)) * (1.0 - falha);
      vec3 oxido = mix(vec3(0.166, 0.062, 0.024), vec3(0.49, 0.218, 0.083), coberturaCal);
      cor = mix(cor, oxido * (0.57 + 0.59 * lasca), barrado * 0.84 * (1.0 - queima));
      float umidade = 1.0 - smoothstep(-0.31, 0.14, marca + 0.18 * (lasca - 0.5));
      cor *= 1.0 - umidade * (0.17 + 0.39 * uMolhado) * (1.0 - queima);
      cor += vec3(0.25, 0.18, 0.09) * crosta * falha * (1.0 - queima);
    }
    // Relevo de fachada: quinas expostas recebem luz de céu e os
    // encaixes conservam o tom frio da oclusão gravada na malha.
    float junta = 1.0 - smoothstep(0.28, 0.90, vTom.a);
    float aresta = clamp(length(fwidth(normal)) - 0.24, 0.0, 1.0);
    cor *= mix(vec3(1.15, 1.09, 1.02), vec3(0.58, 0.64, 0.72), junta);
    cor += vec3(0.064, 0.041, 0.019) * aresta * (1.0 - junta) * (1.0 - queima);
    float rebaixo = 1.0 - smoothstep(0.25, 0.92, oclusao);
    cor *= mix(vec3(1.06, 1.01, 0.94), vec3(0.96, 1.02, 1.14), rebaixo);
    // A luz rebatida no terreiro alcança paredes sob o beiral.
    float parede = smoothstep(0.09, 0.48, vMundo.y - vTinta.a) * (1.0 - queima);
    oclusao = mix(oclusao, sqrt(max(0.0, oclusao)), 0.70);
    oclusao = mix(oclusao, 1.0, 0.36 * parede * (1.0 - rebaixo));
    // A lâmina de sombra debaixo do beiral respeita a oclusão da malha.
    float sobBeiral = smoothstep(0.64, 1.23, vMundo.y - vTinta.a)
      * (1.0 - smoothstep(0.28, 0.84, abs((vec4(normal, 0.0) * viewMatrix).y)));
    // A luz quente alcança os montantes antes do fundo das portas.
    cor *= mix(vec3(1.15, 1.10, 1.035), vec3(0.71, 0.76, 0.84), rebaixo * parede) * (1.0 - sobBeiral * (0.24 + 0.35 * rebaixo));
  }
  // A luz do céu alcança a copa e a cumeeira antes do pé da parede.
  if (vPlanta <= 2.5) {
    float alturaLocal = smoothstep(0.04, 1.45, vMundo.y - vTinta.a);
    cor *= mix(vec3(0.69, 0.73, 0.86), vec3(1.15, 1.10, 1.02), alturaLocal);
  }
  // O interior recebe menos luz rebatida nos encontros de vigas e no rodapé.
  if (vPlanta < 0.0 && vPano < 0.01) {
    float base = 1.0 - smoothstep(0.0, 0.38, vMundo.y - vTinta.a);
    float abrigo = (1.0 - clamp(vTom.a, 0.0, 1.0)) * 0.52 + 0.26 * base;
    cor *= mix(vec3(1.0), vec3(0.47, 0.55, 0.69), abrigo);
  }
  oclusao *= 1.0 - 0.32 * barra;
  aspero = mix(aspero, cobertura ? 0.78 : max(0.46, aspero * 0.62), uMolhado * smoothstep(0.35, 0.9, normalize((vec4(normal, 0.0) * viewMatrix).xyz).y));
  cor *= 1.0 - 0.22 * uMolhado;
`,
  depois: /* glsl */`
    opaco = cobre;
    // Luz refletida pela terra do poente. Modela o lado dos esteios e da
    // copa sem deslocar a sombra solar que a simulação mantém ao norte.
    if (vPlanta < 2.5 && vPano < 0.01) {
      float ladoDoSol = smoothstep(-0.52, 0.58, -normal.x);
      float volume = smoothstep(0.06, 0.78, vMundo.y - vTinta.a);
      vec3 banho = mix(vec3(0.63, 0.72, 0.87), vec3(1.40, 1.21, 0.99), ladoDoSol);
      saida *= mix(vec3(1.0), banho, volume * (1.0 - 0.42 * uChuva));
    }
    if (vPlanta >= 1.0 && vPlanta <= 2.5 && cameraPosition.y > 0.0) {
      // Perspectiva atmosférica pela distância da raiz no eixo da vista.
      // Projetar a base mantém a mesma luz no tronco e na copa.
      float linha = (projectionMatrix * viewMatrix * vec4(vMundo.x, vTinta.a, vMundo.z, 1.0)).y;
      float fundo = smoothstep(-0.26, 0.94, linha);
      float frente = 1.0 - smoothstep(-0.94, 0.15, linha);
      vec3 ar = mix(vec3(0.36, 0.314, 0.238), vec3(0.22, 0.29, 0.34), uChuva);
      float luma = dot(saida, vec3(0.213, 0.715, 0.072));
      saida = mix(saida, vec3(luma), 0.29 * fundo);
      saida = mix(saida, ar, fundo * (0.38 + 0.05 * uChuva));
      // Folhas de primeiro plano recebem uma orla quente sobre a sombra fria.
      float cimo = smoothstep(0.16, 1.15, vMundo.y - vTinta.a);
      float borda = smoothstep(0.25, 0.86, -normal.x) * cimo;
      saida *= mix(vec3(1.0), vec3(0.71, 0.81, 0.88), frente);
      saida += vec3(0.215, 0.139, 0.048) * borda * (1.0 - fundo) * (1.0 - 0.82 * uChuva);
    }
    // Comprimir só os reflexos extremos em superfícies do casario. Preserva o matiz.
    if (vPlanta < 0.0 && vPano < 0.01) {
      float pico = max(saida.r, max(saida.g, saida.b));
      float excesso = max(0.0, pico - 0.78);
      if (excesso > 0.0) saida *= (0.78 + excesso / (1.0 + 2.4 * excesso)) / pico;
    }
    // Luz rebatida pelo terreiro. Recupera o veio das vigas sob o beiral
    // sem elevar os pretos no chão, nas janelas ou na madeira carbonizada.
    if (vPlanta < 0.0 && (cam == 9.0 || cam == 10.0) && vPano < 0.01) {
      float vao = (1.0 - smoothstep(0.045, 0.28, saida.g)) * smoothstep(0.02, 0.26, vMundo.y - vTinta.a);
      saida += (vec3(0.013, 0.010, 0.008) + cor * vec3(0.62, 0.51, 0.37)) * vao * (1.0 - queima) * mix(0.52, 1.0, smoothstep(0.16, 0.75, vTom.a));
    }
    if (vPlanta < 0.0 && cam == 8.0) {
      // Reflexo quente na pedra seca. As juntas continuam em sombra.
      float cal = smoothstep(0.25, 0.88, vTom.a) * (1.0 - queima);
      saida += (vec3(0.061, 0.036, 0.017) + cor * vec3(0.63, 0.45, 0.28)) * cal;
    }
    if (vPlanta < 0.0 && (cam == 6.0 || cam == 7.0)) {
      saida += vec3(0.17, 0.126, 0.085) * (0.55 + grao.r) * (1.0 - queima) * smoothstep(0.15, 0.68, vTom.a);
    }
    if (vPlanta < 0.0 && abs(vCamada - 9.25) < 0.001) {
      // BODEGA em seis matrizes de 3 × 5, pintada sobre o veio da tábua.
      vec2 grade = (vec2(vUvDaCamada.x, 1.0 - vUvDaCamada.y) - 0.5) * vec2(27.0, 7.5) + vec2(11.5, 2.5);
      vec2 filtro = fwidth(grade);
      ivec2 cel = ivec2(floor(grade));
      int letras[6] = int[6](27566, 31599, 27502, 31143, 31087, 11245);
      int bit = 14 - 3 * clamp(cel.y, 0, 4) - (cel.x & 3);
      bool dentro = cel.x >= 0 && cel.x < 23 && cel.y >= 0 && cel.y < 5 && (cel.x & 3) < 3;
      float tinta = dentro ? float((letras[clamp(cel.x / 4, 0, 5)] >> max(0, bit)) & 1) : 0.0;
      float borda = max(abs(vUvDaCamada.x - 0.5), abs(vUvDaCamada.y - 0.5));
      float ouro = max(tinta * (1.0 - smoothstep(0.85, 1.9, max(filtro.x, filtro.y))), 0.47 * smoothstep(0.42, 0.47, borda));
      saida = mix(saida * 0.65 + vec3(0.075, 0.026, 0.007), vec3(1.0, 0.79, 0.42), ouro * (1.0 - queima));
    }
    saida += vec3(1.25, 0.26, 0.03) * brasa;
  `,
};
