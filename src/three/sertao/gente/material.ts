import { tabelaAnatomica, proporcoes } from './anatomia';
// A familia "gente": corpo com ossos, animado na placa. A mesma conta serve a carga nas costas, que e uma peca presa num osso.
import { GLSL_NORMAL_DA_CAMADA } from '../materia/material';
import type { Trechos } from '../materia/material';
import { GLSL_LOTE_UNICO } from '../materia/lote-unico';

/** Bits de `iPeso.z`: o que esta a vista nesta pessoa agora. */
export const MOSTRA = { ferramenta: 1, projetil: 2, posto: 16, morador: 32, carregado: 64, espera: 128, saindo: 32768 } as const;

/** Os bits 8 e 9 escolhem o corte do traje. A mesma unidade mantém
 * a roupa ao mudar de clipe, grupo, nível de detalhe ou equipamento. */
export function trajeDe(id: string): number {
  let h = 0;
  // O sufixo decimal continua a sequência na passagem de u19 para u20.
  for (let i = 0; i < id.length; i++) {
    const c = id.charCodeAt(i);
    h = (h * (c >= 48 && c <= 57 ? 10 : 31) + c) & 3;
  }
  return h << 8;
}

/** Os dois bits inferiores continuam reservados à ferramenta e ao projétil. */
export function perfilDaInfantaria(jeito: string, montado: boolean): number {
  if (montado) return 0;
  switch (jeito) {
    case 'lamina': return 4;
    case 'haste': return 8;
    case 'cano': case 'bodoque': case 'funda': return 12;
    default: return 0;
  }
}

/**
 * `iDe` e `iPara`: x, z e giro no comeco e no fim do passo da simulacao; o quarto numero e o acaso da pessoa e o tamanho.
 * `iClipe` e `iMescla`: linha, quadros (negativo: nao da a volta), fase no comeco e no fim do passo. `iPeso`: quanto vale o
 * primeiro clipe no comeco e no fim, o que esta a mostra e quanto afundou. `iTinta`: bando e o clarao do golpe.
 */
export const PASSO_DA_GENTE = 24;

export function trechosDaGente(carga: boolean): Trechos {
  return {
    vertice: /* glsl */`
attribute vec4 aTom; attribute vec4 aDados; attribute vec2 aMarca; ${carga ? 'uniform vec4 uPivoDaCarga; uniform float uOssoDaCarga;' : 'attribute vec3 aOssos; attribute vec4 aPerfil; attribute vec4 aNormalPerfil;'}
${GLSL_LOTE_UNICO(PASSO_DA_GENTE)}
vec4 iDe; vec4 iPara; vec4 iClipe; vec4 iMescla; vec4 iPeso; vec4 iTinta;
uniform highp sampler2D uPoses; uniform float uFracao;
varying vec2 vUvDaCamada; varying vec4 vTom; varying float vCamada; varying vec4 vTinta; varying float vPano;
${carga ? '' : 'varying vec4 vGibao; varying float vPele; varying float vFuncao;'}
vec4 fileira(int linha, int osso, int k) { return texelFetch(uPoses, ivec2(osso * 3 + k, linha), 0); }
mat3x4 ossoNoClipe(vec4 c, int osso) {
  float n = abs(c.y); float fase = mix(c.z, c.w, uFracao);
  float f = (c.y > 0.0 ? fract(fase) : clamp(fase, 0.0, 1.0)) * n;
  float i = min(floor(f), n - 1.0); float t = f - i; int a = int(c.x + i + 0.5);
  mat3x4 p = mat3x4(fileira(a, osso, 0), fileira(a, osso, 1), fileira(a, osso, 2));
  mat3x4 q = mat3x4(fileira(a + 1, osso, 0), fileira(a + 1, osso, 1), fileira(a + 1, osso, 2));
  return p * (1.0 - t) + q * t;
}
mat3x4 ossoAgora(int osso) {
  float k = mix(iPeso.x, iPeso.y, uFracao);
  mat3x4 m = ossoNoClipe(iClipe, osso);
  return k >= 0.999 ? m : m * k + ossoNoClipe(iMescla, osso) * (1.0 - k);
}
`,
    posicao: /* glsl */`
  acharCopia(); iDe = daCopia(0); iPara = daCopia(1); iClipe = daCopia(2); iMescla = daCopia(3); iPeso = daCopia(4); iTinta = daCopia(5);
  int flags = int(iPeso.z + 0.5);
  bool saindo = (flags & ${MOSTRA.saindo}) != 0;
  flags &= 32767;
  int classe = (flags >> 2) & 3;
  int traje = (flags >> 8) & 3;
  float corteDoGibao = (float(traje) + 0.5) * 0.25;
  const vec4 corpos[${proporcoes.length}] = vec4[${proporcoes.length}](${tabelaAnatomica});
  vec4 corpo = corpos[(flags >> 11) % ${proporcoes.length}];
  bool posto = (flags & ${MOSTRA.posto}) != 0;
  ${carga ? 'vec3 q = position * uPivoDaCarga.w + uPivoDaCarga.xyz; mat3x4 m = ossoAgora(int(uOssoDaCarga + 0.5));' : `
  vec3 q = position;
  vec3 normalCorpo = normal;
  int perfil = flags >> 11;
  bool forte = perfil == 0 || perfil == 5;
  vec2 delta = forte ? aPerfil.zw : aPerfil.xy;
  if ((flags & 1024) != 0 && (forte || perfil == 1 || perfil == 4) && dot(delta, delta) > 0.0) {
    q.xz += delta;
    normalCorpo.xz = forte ? aNormalPerfil.zw : aNormalPerfil.xy;
    normalCorpo.y = sign(normal.y) * sqrt(max(0.0, 1.0 - dot(normalCorpo.xz, normalCorpo.xz)));
  }
  // O terceiro perfil abre os ombros e afina a cintura, o quarto
  // concentra massa na bacia. A mesma escultura entra na sombra.
  if ((flags & 1024) != 0 && (perfil == 2 || perfil == 3) && aOssos.x == 1.0 && aDados.y == 0.0) {
    float cinta = 1.0 - smoothstep(0.0, 0.14, abs(q.y - 0.46));
    float clavicula = smoothstep(0.52, 0.67, q.y);
    vec2 talhe = perfil == 2 ? vec2(1.0 + 0.17 * clavicula - 0.15 * cinta, 1.0 - 0.08 * cinta)
                             : vec2(1.0 + 0.18 * cinta - 0.08 * clavicula, 1.0 + 0.21 * cinta);
    q.xz *= talhe;
    normalCorpo.xz /= talhe;
    normalCorpo = normalize(normalCorpo);
  }
  // Volume em repouso antes da pele. A faixa, o cabelo e a aba
  // acompanham o crânio. Punhos, ferramenta e sola ficam intactos.
  if ((flags & 1024) != 0 && aDados.y == 0.0) {
    if (aOssos.x == 2.0) {
      float maxilar = 1.0 - smoothstep(0.74, 0.84, q.y);
      q.x *= 1.0 + (corpo.z - 1.0) * (0.54 + maxilar * 0.55);
      q.z *= 1.0 + (corpo.y - 1.0) * 0.70;
      q.y += (q.y - 0.71) * (corpo.x - 1.0) * 0.45;
    }
    bool coxa = aOssos.x == 9.0 || aOssos.x == 12.0;
    bool braco = aOssos.x == 3.0 || aOssos.x == 6.0;
    if (coxa || braco) {
      float massa = (coxa ? corpo.z : corpo.w) - 1.0;
      float faixa = coxa ? smoothstep(0.18, 0.32, q.y) : smoothstep(0.47, 0.59, q.y);
      q.xz += normal.xz * (0.032 * massa * faixa);
      // Manga enrolada. O punho e a mão seguem os ossos originais.
      if (braco && classe != 0 && aMarca.y > 0.1) {
        float rolo = 1.0 - smoothstep(0.015, 0.08, abs(q.y - 0.54));
        q.xz += normal.xz * (0.018 * rolo);
      }
    }
  }
  float longe = deLonge();
  // Só reforça a espessura transversal. A arma mantém o pivô da mão e o clipe.
  if (classe != 0 && aDados.y == 1.0) {
    q.xz += normal.xz * (classe == 2 ? 0.009 : 0.012) * longe;
  }
  // Lenço do bando. A ponta cai no peito ou nas costas e as abas
  // acompanham os ombros. Preserva a gola, a fita e a manta da sela.
  if (aOssos.x == 1.0 && aMarca.y > 0.0 && q.y > 0.52) {
    float bainha = smoothstep(0.056, 0.119, abs(q.z));
    float corte = classe == 1 ? corteDoGibao : fract(iDe.w * 79.19);
    if (classe == 1 || classe == 2) {
      // Poncho curto, lenço assimétrico, manta larga ou bainha comprida.
      float beira = smoothstep(0.065, 0.145, length(q.xz));
      float queda = traje == 0 ? 0.014 : traje == 1 ? 0.11 * smoothstep(-0.13, 0.12, q.x) : traje == 2 ? 0.045 : 0.095;
      q.y -= beira * queda;
      q.x *= 1.0 + beira * (traje == 2 ? 0.21 : 0.02);
    }
    // Ponta livre do lenço. O vento não desloca a gola.
    float rajada = uTempo * 3.2 + iDe.w * 37.0 + q.x * 8.0;
    // Pala longa de haste e echarpe curta do atirador, presas à gola.
    if (classe == 2) q.y -= 0.11 * bainha;
    if (classe == 3) q.x += 0.055 * bainha;
    q.y += bainha * 0.042 * sin(rajada);
    q.xz += bainha * uVento * (0.042 + 0.036 * sin(rajada - 0.82));
    q.y -= bainha * (0.080 * corte - 0.016);
    if (classe >= 1 && classe <= 3) {
      // A ponta de trás arrasta e volta depois que o ombro avança.
      float cauda = smoothstep(0.066, 0.127, -position.z);
      // Misturar as ondas, nunca os ângulos na emenda de duas voltas.
      float atraso = 1.22 - 4.0 * position.x;
      float antes = sin(6.2831853 * mix(iMescla.z, iMescla.w, uFracao) - atraso);
      float agora = sin(6.2831853 * mix(iClipe.z, iClipe.w, uFracao) - atraso);
      float embalo = mix(antes, agora, mix(iPeso.x, iPeso.y, uFracao));
      float marcha = smoothstep(0.005, 0.12, length(iPara.xy - iDe.xy));
      // A bainha gira ao redor da costura em vez de esticar a ponta.
      // Um segundo arco, defasado, dobra o forro no sentido contrário.
      float livre = smoothstep(0.0, 0.15, 0.70 - position.y);
      float dobra = sin(rajada - 2.7 * livre + embalo * 1.8);
      float arco = 0.42 + marcha * 0.58 + 0.35 * embalo + 0.21 * dobra;
      float retorno = arco - 0.62 + 0.49 * sin(rajada - 3.5 * livre);
      float ponta = 0.26 * cauda * livre;
      q.z -= ponta * (0.57 * sin(arco) + 0.43 * sin(retorno));
      q.y += ponta * (0.42 - 0.57 * cos(arco) - 0.43 * cos(retorno));
      q.x += ponta * (0.32 * embalo + 0.16 * dobra);
      // O viés acompanha a torção e muda a luz de um lado da dobra.
      normalCorpo = normalize(normalCorpo + cauda * vec3(0.32 * dobra, 0.42 * sin(arco), -0.17));
    }
    // Recorte junto à cava deixa a manga à vista.
    if (classe > 0) q.x *= 1.0 - 0.27 * smoothstep(0.058, 0.15, abs(q.x)) * smoothstep(0.0, 0.065, 0.72 - position.y);
    q.z *= 1.0 + bainha * 0.16 * corte;
  }
  // Osso 2 é a cabeça. A aba do chapéu começa acima da testa no modelo em repouso.
  if (aOssos.x == 2.0 && aMarca.x == 0.0 && q.y > 0.80) {
    float aba = smoothstep(0.07, 0.12, length(q.xz));
    // Copa rasa, alta ou vincada. A fita e a copa usam a mesma escala.
    float copa = fract(iDe.w * 11.43);
    // Aba redonda, couro com laterais rebatidas ou pala projetada à frente.
    float modelo = classe == 1 ? corteDoGibao : fract(iDe.w * 61.79);
    if (modelo < 0.34) {
      q.xz *= 1.0 + 0.17 * aba;
      q.y -= 0.024 * aba;
    } else if (modelo < 0.68) {
      q.y += aba * max(abs(q.x) - 0.065, 0.0) * 0.84;
      q.x *= 1.0 - 0.16 * aba;
    } else {
      q.z += aba * 0.038;
      q.y -= aba * q.z * 0.19;
    }
    float topo = max(q.y - 0.846, 0.0) * (1.0 - aba);
    q.y += topo * (copa < 0.33 ? -0.24 : copa < 0.66 ? 0.36 : 0.10);
    q.xz *= 1.0 + aba * (fract(iDe.w * 43.73) - 0.5) * 0.42;
    // Lâmina de aba larga, haste curta, atirador de testa alta.
    if (classe == 1) {
      q.x *= 1.0 + 0.61 * aba * (0.45 + 0.51 * longe);
      q.y += 0.48 * abs(q.x) * aba * (0.5 + 0.5 * longe);
    }
    if (classe == 2) {
      q.xz *= 1.0 - 0.29 * aba * (0.5 + 0.5 * longe);
      q.y += topo * (0.72 + 0.48 * longe);
    }
    if (classe == 3) {
      q.z *= 1.0 + 0.48 * aba * longe;
      q.y += (0.085 + 0.26 * q.z) * aba * longe;
    }
    if (classe == 1 || classe == 2) {
      float dobra = fract(iDe.w * 73.13);
      q.y += aba * (dobra < 0.38 ? abs(q.x) * 0.55 : -0.18 * q.z);
      q.z *= 1.0 + aba * (dobra - 0.5) * 0.55;
    }
    q.y += q.x * (fract(iDe.w * 17.3) - 0.5) * 0.42;
  }
  mat3x4 m = ossoAgora(int(aOssos.x + 0.5));
  if (aOssos.z < 0.999) m = m * aOssos.z + ossoAgora(int(aOssos.y + 0.5)) * (1.0 - aOssos.z);`}
  // No zoom distante, ampliar o tronco sem alongar a passada. A fase
  // de apoio depende da distância real e do tamanho, não da câmera.
  vec3 p = (vec4(q, 1.0) * m) * iPara.w;
  float realce = 1.0 + 0.20 * deLonge() * smoothstep(0.10, 0.34, p.y);
  p *= realce;
  vec3 n = normalize(vec4(${carga ? 'normal' : 'normalCorpo'}, 0.0) * m);
  ${carga ? '' : `// Engrossar hastes e abas pela normal sem mexer no eixo do gesto.
  float arma = float(aDados.y == 1.0 && classe != 0);
  float aba = float(aOssos.x == 2.0 && aMarca.x == 0.0 && position.y > 0.80);
  float espessura = arma * (classe == 2 ? 0.008 : 0.010) + aba * 0.013;
  // Na fachada o gesto disputa poucos pixels com as vigas. Preservar pés e pivôs.
  if (posto) espessura += aDados.y == 1.0 ? 0.012 : 0.018 * smoothstep(0.1, 0.38, p.y);
  p += n * espessura * smoothstep(0.05, 0.90, deLonge());`}
  // Mesma largura na roupa, arma e carga. A passada no eixo z continua ligada à distância.
  float porte = (flags & 1024) != 0 ? mix(0.80, 0.97, fract(iDe.w * 31.7)) : mix(0.86, 1.17, fract(iDe.w * 31.7));
  // Perfis de ombros retos ou afunilados. O mesmo corte vale na
  // camisa e no gibão, sem deslocar a boca da arma do atirador.
  float ombro = smoothstep(0.42, 0.65, p.y) * (1.0 - smoothstep(0.70, 0.84, p.y));
  if (classe != 3) porte *= 1.0 + ombro * (fract(iDe.w * 8.61) - 0.40) * 0.32;
  // Ombros abertos no corpo a corpo e perfil mais estreito nas fileiras de hastes.
  if (classe == 1 || classe == 2) porte *= 1.0 + ombro * (classe == 1 ? -0.035 : -0.12);
  // O eixo do tronco varia por pessoa. O apoio fica fixo no chão e a carga acompanha.
  float apoio = (fract(iDe.w * 53.17) - 0.5) * 0.20;
  // A respiração cessa na pausa e na queda. Um pequeno giro de ombros
  // mantém o apoio e usa a mesma transformação na arma e na carga.
  float vivo = float(classe != 0) * step(0.0, iTinta.a) * (1.0 - smoothstep(0.0, 0.04, iPeso.w));
  float pulso = sin(uTempo * (2.4 + iDe.w) + iDe.w * 41.7);
  float tronco = smoothstep(0.26, 0.70, p.y);
  // O peso passa de um pé ao outro. Arma e tronco acompanham a
  // inclinação nas classes de contato, sem mover o ponto de apoio.
  float guarda = (classe == 1 || classe == 2) ? vivo * tronco : 0.0;
  // O ombro que leva a arma avança mais na guarda de haste. A
  // inclinação lateral varia entre os dois apoios da guarda de lâmina.
  float postura = fract(iDe.w * 67.41);
  // Na espera o peso alterna devagar e a coluna fica sobre a base dos pés.
  // O clipe de combate mantém a amplitude e o instante originais.
  float mescla = mix(iPeso.x, iPeso.y, uFracao);
  float espera = vivo * (saindo ? 1.0 - mescla : (flags & ${MOSTRA.espera}) != 0 ? mescla : 0.0);
  vec2 ciclo = saindo ? iMescla.zw : iClipe.zw;
  float apoioLento = sin(6.2831853 * mix(ciclo.x, ciclo.y, uFracao) + 18.0 * iDe.w);
  float impulso = mix(sin(5.2 * uTempo + 87.3 * iDe.w), apoioLento, espera);
  float baixa = guarda * (0.30 + 0.40 * postura + 0.30 * impulso) * (1.0 - 0.80 * espera);
  float largura = 1.0 + guarda * (0.52 * postura - 0.24);
  p.x *= largura;
  n.x /= largura;
  p.x += guarda * (postura - 0.5) * 0.39 * p.y;
  p.z += (classe == 2 ? 0.17 : 0.04) * guarda * p.y;
  p.y *= 1.0 - 0.23 * baixa;
  p.z += (0.19 * baixa - 0.045 * guarda) * p.y;
  p.x += guarda * 0.12 * pulso * p.y;
  p.x += espera * tronco * (0.064 * apoioLento - 0.28 * (postura - 0.5) * p.y);
  p.z -= espera * tronco * (classe == 2 ? 0.11 : 0.036) * p.y;
  // A carga e o corpo usam a mesma fase, com os pés presos ao clipe original.
  if ((flags & ${MOSTRA.morador}) != 0) {
    float marcha = smoothstep(0.01, 0.12, length(iPara.xy - iDe.xy));
    float peso = float((flags & ${MOSTRA.carregado}) != 0);
    float passo = 6.2831853 * mix(iClipe.z, iClipe.w, uFracao);
    p.x += tronco * mix(0.012 * pulso, (0.033 - 0.009 * peso) * sin(passo), marcha);
    p.z += tronco * (0.028 * marcha + 0.049 * peso);
    p.y -= tronco * (0.022 * peso + 0.014 * marcha * cos(2.0 * passo));
  }
  float angulo = guarda * (0.31 * pulso + (classe == 2 ? -0.34 : 0.23)) + (0.22 * (fract(iDe.w * 23.1) - 0.5) + 0.055 * pulso) * tronco * vivo;
  // A vigia olha para um flanco, sustenta o olhar e retorna à guarda.
  float ronda = smoothstep(0.30, 0.92, apoioLento);
  float flanco = postura < 0.5 ? -1.0 : 1.0;
  angulo += espera * tronco * (0.68 * (fract(iDe.w * 19.13) - 0.5) + 0.42 * ronda * flanco - 0.18 * pulso);
  if (classe == 1) angulo += espera * tronco * (0.23 * flanco + 0.13 * apoioLento);
  mat2 torcao = mat2(cos(angulo), -sin(angulo), sin(angulo), cos(angulo));
  p.xz = torcao * p.xz;
  n.xz = torcao * n.xz;
  // Mapeamento contínuo após a pose, comum a pele, arma e carga.
  // A sola não muda e a cabeça sobe inteira com o fim da coluna.
  if (!posto && (flags & 1024) != 0) {
    float h = p.y / iPara.w;
    float bacia = smoothstep(0.17, 0.43, h);
    float peito = smoothstep(0.46, 0.65, h);
    float pescoco = smoothstep(0.69, 0.78, h);
    // O abdome projeta-se à frente nos corpos robustos. Não inclinar
    // as pernas nem afastar o pescoço do tronco.
    // Peso à frente ou no calcanhar. O eixo passa pela bacia.
    float prumo = (corpo.x - corpo.z) * 0.26;
    p.z += prumo * max(h - 0.42, 0.0) * iPara.w;
    if (h > 0.42) n.y -= prumo * n.z;
    float ventre = bacia * (1.0 - peito);
    p.z += ventre * (corpo.z - 1.0) * 0.17 * iPara.w;
    float larguraLocal = mix(mix(1.0, corpo.z, bacia), corpo.w, peito);
    larguraLocal = mix(larguraLocal, 1.0, pescoco);
    porte *= larguraLocal;
    float espessuraLocal = mix(1.0, larguraLocal, 0.72);
    p.z *= espessuraLocal;
    n.z /= espessuraLocal;
    p.y += iPara.w * ((corpo.x - 1.0) * clamp(h - 0.10, 0.0, 0.35)
      + (corpo.y - 1.0) * clamp(h - 0.45, 0.0, 0.28));
    n.y /= h < 0.10 || h > 0.73 ? 1.0 : h < 0.45 ? corpo.x : corpo.y;
  }
  p.x = p.x * porte + apoio * p.y;
  n.x /= porte; n.y -= apoio * n.x; n = normalize(n);
  // Durante a ronda o olhar antecipa o giro do ombro. Só a cabeça
  // gira no eixo do pescoço, sem deslocar os pés nem a arma.
  ${carga ? '' : `if (classe == 1 && aOssos.x == 2.0 && espera > 0.0) {
    float olhar = espera * flanco * 0.20 * smoothstep(0.12, 0.78, apoioLento);
    mat2 orientar = mat2(cos(olhar), -sin(olhar), sin(olhar), cos(olhar));
    n.xz = orientar * n.xz;
    vec2 eixo = vec2(apoio * p.y, 0.0);
    p.xz = eixo + orientar * (p.xz - eixo);
  }`}
  float giroDele = mix(iDe.z, iPara.z, uFracao); float cg = cos(giroDele); float sg = sin(giroDele);
  mat3 giro = mat3(cg, 0.0, -sg, 0.0, 1.0, 0.0, sg, 0.0, cg);
  vec2 pe = mix(iDe.xy, iPara.xy, uFracao);
  lugar = giro * p + vec3(pe.x, alturaDoChao(pe) - iPeso.w, pe.y);
  virado = giro * n;
  ${carga ? '' : `int grupo = int(aDados.y + 0.5); int mostra = int(iPeso.z + 0.5);
  int molde = perfil == 0 || perfil == 5 ? 0 : perfil == 1 || perfil == 4 ? 1 : 2;
  if (aDados.w < 0.0 && aDados.w != -1.0 - float(molde)) lugar = vec3(0.0, -900.0, 0.0);
  if (grupo > 0 && (mostra & grupo) == 0) lugar = vec3(0.0, -900.0, 0.0);`}
`,
    varyings: /* glsl */`
  vUvDaCamada = uv; vCamada = aDados.x; vTinta = iTinta; vPano = aMarca.y; vTom = aTom;
  ${carga ? '' : `
  vFuncao = float(classe);
  vPele = float(aMarca.x == 1.0);
  vGibao = vec4(position.xy, (aOssos.x == 1.0 || aOssos.x == 3.0 || aOssos.x == 6.0) && (classe == 1 || classe == 2) ? 1.0 : 0.0, corteDoGibao);
  if (posto) {
    vTom.a = mix(vTom.a, 1.0, 0.24 + 0.26 * longe);
    vTom.rgb *= 1.09 + 0.22 * longe;
  }
  float quem = iDe.w;
  if (aOssos.x == 2.0 && aMarca.x == 0.0 && position.y > 0.80) {
    float couro = fract(quem * 29.87);
    if (classe != 0) {
      float tom = classe == 1 ? 0.12 : classe == 2 ? 0.90 : 0.50;
      couro = mix(couro, tom, 0.16 + 0.17 * longe);
    }
    // A palha clara das hastes e o couro escuro das lâminas separam
    // as funções mesmo quando a ponta da arma desaparece no zoom.
    if (classe == 2) vTom.rgb = mix(vTom.rgb, vec3(0.39, 0.244, 0.108), 0.40 + 0.43 * longe);
    if (classe == 1 && aMarca.y < 0.1) {
      float loteCouro = corteDoGibao;
      vec3 curtume = loteCouro < 0.34 ? vec3(0.037, 0.016, 0.008) :
        loteCouro < 0.67 ? vec3(0.33, 0.158, 0.048) : vec3(0.14, 0.049, 0.017);
      vTom.rgb = mix(vTom.rgb, curtume, 0.76);
    }
    vTom.rgb *= couro < 0.32 ? vec3(0.42, 0.35, 0.30) : couro < 0.67 ? vec3(1.0) : vec3(1.72, 1.58, 1.31);
  }
  if (classe != 0 && aDados.y == 1.0) vTom.rgb *= mix(1.0, aDados.x == 10.0 ? 0.36 : 2.12, longe);
  // A pelagem varia no mesmo animal do focinho aos cascos. A sela e
  // o peitoral são couro e pano, fora da camada lisa do pelo.
  if (aOssos.x >= 18.0 && aDados.x == 17.0) {
    float pelo = fract(quem * 59.47);
    vTom.rgb *= mix(vec3(0.56, 0.44, 0.39), vec3(1.32, 1.23, 1.14), pelo);
  }
  if (aOssos.x == 1.0 && aMarca.y > 0.0) {
    // A costura escura separa o lenço da camisa também à distância.
    vPano *= mix(0.56, 1.0, smoothstep(0.56, 0.78, aMarca.y));
  }
  // Índigo desbotado, linho cru ou terra. O tingimento de equipe entra depois.
  if (aMarca.x > 1.5 && aMarca.x < 2.5) {
    // Descorrelaciona fileiras consecutivas sem variar a cada passo.
    float lote = fract(quem * 17.618034);
    vTom.rgb *= lote < 0.33 ? vec3(0.57, 0.81, 1.18) : lote < 0.66 ? vec3(1.22, 0.77, 0.54) : vec3(1.13, 1.08, 0.93);
  }
  // Colete de couro aberto ou camisa de linho sob o lenço da equipe.
  // Conserva a gola, o chapéu e a faixa de identificação.
  if ((flags & 1024) != 0 && classe != 0 && aMarca.y > 0.1 && position.y < 0.69) {
    float colete = smoothstep(0.41, 0.47, position.y) * (1.0 - smoothstep(0.59, 0.69, position.y));
    if (traje == 0 || traje == 3) {
      vTom.rgb = mix(vTom.rgb, traje == 0 ? vec3(0.47, 0.34, 0.20) : vec3(0.055, 0.024, 0.011), colete);
      vPano *= 1.0 - 0.84 * colete;
    }
  }
  // Manga crua dos lanceiros e brim índigo dos atiradores. A gola
  // e a faixa do bando mantêm a tinta de equipe.
  if (aMarca.x > 1.5 && aMarca.x < 2.5 && aMarca.y < 0.1 && (flags & 1024) != 0) {
    if (classe == 2) vTom.rgb = mix(vTom.rgb, vec3(0.50, 0.38, 0.21), 0.81);
    if (classe == 3) vTom.rgb = mix(vTom.rgb, vec3(0.045, 0.085, 0.14), 0.84);
  }
  if (classe > 0 && (aOssos.x == 3.0 || aOssos.x == 6.0) && aMarca.y > 0.1) {
    vTom.rgb = mix(vTom.rgb, traje < 2 ? vec3(0.42, 0.28, 0.14) : vec3(0.056, 0.075, 0.10), 0.86);
    vPano *= 0.12;
  }
  // e a camisa toma a cor do bando: a fita do chapeu some antes de 22 px
  if (aMarca.x > 1.5 && aMarca.x < 2.5) vPano = max(vPano, (0.48 + 0.28 * fract(quem * 37.1)) * deLonge());
  if (aMarca.x > 0.5 && aMarca.x < 1.5) vTom.rgb *= mix(vec3(0.50, 0.44, 0.40), vec3(1.22, 1.20, 1.18), fract(quem * 7.31));
  else if (aMarca.x > 1.5) { float t = fract(quem * (aMarca.x < 2.5 ? 13.7 : 23.3)); vTom.rgb *= mix(vec3(0.42, 0.37, 0.30), vec3(1.53, 1.43, 1.26), t); }`}
`,
    fragmento: /* glsl */`
varying vec2 vUvDaCamada; varying vec4 vTom; varying float vCamada; varying vec4 vTinta; varying float vPano;
${carga ? '' : 'varying vec4 vGibao; varying float vPele; varying float vFuncao;'}
${GLSL_NORMAL_DA_CAMADA}
`,
    superficie: /* glsl */`
  float cam = floor(vCamada + 0.5);
  vec3 foto = texture(uCor, vec3(vUvDaCamada, cam)).rgb;
  vec3 rel = texture(uRelevo, vec3(vUvDaCamada, cam)).rgb;
  ${carga ? 'bool neutra = cam == 17.0 || cam == 14.0; cor = foto * vTom.rgb * (neutra ? 4.0 : 2.0);' : `
  // o tom do vertice e a cor; a foto so entra com o que varia em volta da media dela
  vec3 media = textureLod(uCor, vec3(0.5, 0.5, cam), 12.0).rgb;
  float trama = clamp(dot(foto, vec3(1.0)) / max(0.02, dot(media, vec3(1.0))), 0.35, 1.9);
  // o pano de quem caiu perde a cor: sobra um resto dela, sujo de terra
  vec3 tinta = mix(vTinta.rgb, mix(vec3(dot(vTinta.rgb, vec3(0.30, 0.59, 0.11))), vTinta.rgb, 0.35) * vec3(0.72, 0.64, 0.54), clamp(-vTinta.a, 0.0, 1.0));
  cor = mix(vTom.rgb * 2.0, tinta * 1.05, vPano) * mix(1.0, trama, 0.75);
  // Correia de couro no gibão. O risco acompanha a pose em vez de
  // deslizar no espaço da tela. A gola e a faixa do bando ficam livres.
  if (vGibao.z > 0.5 && vPano > 0.2) {
    // Lenço de uma ponta ou cruzado sobre o gibão. Gola e ombros
    // conservam o matiz do bando em todos os cortes.
    // Mangas de algodão cru ou de couro, mantendo o peito na cor do lado.
    float manto = smoothstep(0.55, 0.65, vGibao.y);
    float faixaCrua = 1.0 - smoothstep(0.008, 0.017, abs(vGibao.x + 0.048));
    float gola = smoothstep(0.045, 0.105, abs(vGibao.x));
    float manga = smoothstep(0.085, 0.118, abs(vGibao.x));
    vec3 tecido = vGibao.w < 0.25 ? vec3(0.82, 0.59, 0.33) : vec3(0.065, 0.026, 0.013);
    cor = mix(cor, tecido * trama, manga * 0.78);
    if (vGibao.w < 0.25) cor = mix(cor, vec3(0.76, 0.55, 0.29) * trama, manto * gola);
    else if (vGibao.w > 0.75) cor = mix(cor, vec3(0.053, 0.020, 0.008) * trama, manto * gola);
    else cor = mix(cor, vec3(0.75, 0.52, 0.27) * trama, manto * faixaCrua);
    float diagonal = 0.87 * (vGibao.y - 0.54);
    float d = abs(vGibao.x - diagonal);
    if (vGibao.w > 0.67) d = min(d, abs(vGibao.x + diagonal));
    else if (vGibao.w > 0.34) d = abs(vGibao.x + diagonal);
    float bainha = smoothstep(0.58, 0.71, vGibao.y);
    // Bordado cru ou couro escuro sobre o pano. A parte central
    // permanece na cor da equipe mesmo no nível distante.
    float ombro = smoothstep(0.072, 0.151, abs(vGibao.x));
    vec3 debrum = vGibao.w < 0.5 ? vec3(0.068, 0.032, 0.017) : vec3(0.76, 0.54, 0.29);
    cor = mix(cor, debrum * trama, ombro * 0.89);
    vec3 forro = vGibao.w < 0.34 ? vec3(0.37, 0.21, 0.09) : vec3(0.071, 0.046, 0.028);
    cor = mix(forro * trama, cor, max(bainha, 0.18 + 0.6 * vGibao.w));
    // Vincos do tecido em coordenadas de repouso. O debrum claro
    // acompanha a ponta do lenço mesmo quando a capa abre.
    float prega = vGibao.x * 84.0 + 12.0 * vGibao.y;
    float tramaVisivel = 1.0 - smoothstep(1.2, 3.1, fwidth(prega));
    cor *= 1.0 + 0.24 * cos(prega) * tramaVisivel * vPano;
    float costura = abs(vGibao.y - 0.575 - abs(vGibao.x) * 0.56);
    cor = mix(cor, vec3(0.83, 0.60, 0.32) * trama, (1.0 - smoothstep(0.005, 0.016, costura)) * vPano);
    float largura = max(fwidth(d), 0.004);
    float correia = 1.0 - smoothstep(0.028 - largura * 0.5, 0.028 + largura * 0.5, d);
    cor = mix(cor, vec3(0.092, 0.039, 0.017) * trama, correia * 0.91);
    // Fivela de latão no cruzamento da correia.
    float fivela = max(d / 0.034, abs(vGibao.y - 0.58) / 0.025);
    cor = mix(cor, vec3(0.85, 0.49, 0.12), 1.0 - smoothstep(0.7, 1.2, fivela));
  }
  // Desenho na própria trama da pala, com a gola e o centro na cor
  // do lado. O viés de linho abre em V e o de índigo cruza um ombro.
  if (vPano > 0.35 && vFuncao > 0.5 && vGibao.y > 0.52 && vGibao.y < 0.705) {
    float x = vGibao.x, y = vGibao.y;
    float linha = vFuncao < 1.5 ? abs(x + 0.83 * (y - 0.56)) :
      vFuncao < 2.5 ? abs(y - 0.585 - abs(x) * 0.53) : abs(x - 0.90 * (y - 0.58));
    float aa = clamp(fwidth(linha), 0.005, 0.025);
    float faixa = 1.0 - smoothstep(0.021 - aa, 0.021 + aa, linha);
    vec3 vies = vFuncao < 1.5 ? vec3(0.084, 0.036, 0.013) :
      vFuncao < 2.5 ? vec3(0.95, 0.77, 0.46) : vec3(0.032, 0.092, 0.18);
    // Debrum escuro no limite da pala, entre o ombro e a manga.
    float orla = smoothstep(0.081, 0.114, abs(x)) * (1.0 - smoothstep(0.65, 0.702, y));
    cor *= 1.0 - 0.51 * orla;
    cor = mix(cor, vies * trama, faixa * smoothstep(0.35, 0.65, vPano));
  }
  // de longe o claro clareia e o escuro escurece: a figura destaca do chao tambem em cinza
  cor = mix(cor, 0.16 * pow(max(cor, vec3(0.002)) / 0.16, vec3(1.32)), 0.85 * deLonge());`}
  ${carga ? '' : `
  // O pó se acumula nas perneiras. Na chuva o couro escurece e a
  // sujeira se concentra mais perto do solo, sem atingir a arma.
  if (vFuncao > 0.5 && cam != 15.0 && vPele < 0.5) {
    float altura = vGibao.y + 0.10 * (trama - 1.0);
    float po = 1.0 - smoothstep(0.04, 0.34 - 0.11 * uMolhado, altura);
    vec3 barro = mix(vec3(0.45, 0.24, 0.096), vec3(0.105, 0.052, 0.021), uMolhado);
    cor = mix(cor, barro * trama, po * (0.31 + 0.33 * rel.r));
    float gasto = smoothstep(0.98, 1.4, trama) * smoothstep(0.072, 0.15, abs(vGibao.x));
    cor = mix(cor, vec3(0.69, 0.44, 0.20), gasto * vPano * 0.54);
  }`}
  aspero = clamp(rel.b, cam == 15.0 ? 0.30 : 0.55, 1.0); metal = cam == 15.0 ? 0.68 : 0.0; oclusao = vTom.a;
  // O couro polido pega a luz rente. O algodão mantém difusão alta.
  if (cam == 15.0) aspero = mix(0.23, 0.49, rel.b);
  if (cam == 16.0) aspero = mix(aspero, 0.46, 0.62);
  if (cam == 14.0) aspero = max(0.86, aspero);
  normal = inclinar(normal, vUvDaCamada, rel, 0.5);
  cor *= 1.0 - 0.16 * uMolhado;
  ${carga ? '' : `// a beira do corpo fecha e o alto do chapeu abre: a fileira da frente se solta da de tras tambem em cinza
  // A pele recebe luz quente nas bordas. O couro conserva um reflexo
  // largo, o pano permanece fosco e o aço recebe um gume frio.
  float rasante = 1.0 - clamp(normal.z, 0.0, 1.0);
  if (cam == 14.0 && vPele > 0.5) {
    aspero = 0.62;
    cor += vec3(0.103, 0.041, 0.019) * rasante * rasante;
  } else if (cam == 16.0) {
    aspero = mix(0.29, 0.52, rel.b);
    cor += vec3(0.17, 0.091, 0.042) * rasante * rasante * vTom.a;
    cor *= mix(vec3(0.83, 0.74, 0.66), vec3(1.31, 1.22, 1.12), rel.r);
  } else if (cam == 15.0) {
    cor = mix(cor, vec3(0.63, 0.80, 0.96), 0.42 + 0.43 * rasante);
    // A aresta oposta ao reflexo do céu fecha em azul escuro.
    float fio = dot(normal, normalize(vec3(-0.56, 0.65, 0.51)));
    cor *= mix(0.24, 1.85, smoothstep(-0.23, 0.46, fio));
    aspero = 0.21;
  }
  float deLado = 1.0 - clamp(normal.z, 0.0, 1.0);
  cor *= mix(1.0, cam == 15.0 ? 0.78 : 0.34, smoothstep(0.50, 0.92, deLado) * (0.75 + 0.25 * deLonge()));
  cor *= 1.0 + 0.32 * smoothstep(0.55, 0.95, (vec4(normal, 0.0) * viewMatrix).y);`}
`,
    // quem apanha acende sem perder o corpo nem a cor do bando
    depois: 'saida = saida * (1.0 + 0.58 * max(vTinta.a, 0.0) + 0.34 * min(vTinta.a, 0.0)) + vec3(0.045, 0.012, 0.004) * max(vTinta.a, 0.0);',
  };
}
