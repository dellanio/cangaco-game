// Os materiais do sertao: o PBR do Three com a textura em camadas, a altura do chao e a nevoa costurados no shader.
// Cada familia (peca, chao, agua, gente) entra com os seus trechos; luz, sombra e nevoa sao iguais para todas.
import { MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking } from 'three';
import type { IUniform, MeshStandardMaterialParameters } from 'three';
import { GLSL_AMBIENTE, GLSL_NEVOA, GLSL_VENTO } from './ambiente';
import type { Ambiente } from './ambiente';

export interface Trechos {
  /** Declaracoes de atributos, varyings e funcoes do vertice. */
  readonly vertice: string;
  /** Preenche `vec3 lugar` (posicao no mundo) e `vec3 virado` (normal no mundo). */
  readonly posicao: string;
  /** O que o vertice entrega ao fragmento. Fica fora de `posicao` porque a sombra nao precisa. */
  readonly varyings?: string;
  /** O que decide se o fragmento existe (folha recortada), igual no desenho e na sombra. */
  readonly recorte?: string;
  /** Declaracoes do fragmento. */
  readonly fragmento: string;
  /** Funcoes so do passe de cor: usam o que o Three nao declara na sombra. */
  readonly funcoes?: string;
  /** Preenche `vec3 cor`, `float aspero`, `float metal`, `float oclusao` e, se quiser, muda `normal` (espaco da vista). */
  readonly superficie: string;
  /** Depois da luz, antes da nevoa: `vec3 saida`, `float opaco`. */
  readonly depois?: string;
  /** Condicao em GLSL do que a nevoa nao cobre: a planta na mao do jogador, que ele ve onde quer que a ponha. */
  readonly clara?: string;
  /** O chao e a agua desbotam na beira do mapa. */
  readonly naBeira?: true;
}

const CAPA_DO_VERTICE = (t: Trechos): string => `${GLSL_AMBIENTE}${GLSL_VENTO}${t.vertice}`;

/** Os `defines` separam os programas no cache do Three: sem eles duas familias iguais no papel dividiriam o shader. */
export function criarMaterial(nome: string, a: Ambiente, t: Trechos, opcoes: MeshStandardMaterialParameters = {}, extras: Record<string, IUniform> = {}): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 1, metalness: 0, ...opcoes });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, a, extras);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${CAPA_DO_VERTICE(t)}`)
      .replace('#include <beginnormal_vertex>', `vec3 lugar; vec3 virado;\n${t.posicao}\nvec3 objectNormal = virado;`)
      .replace('#include <begin_vertex>', `vec3 transformed = lugar; vMundo = lugar;\n${t.varyings ?? ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_AMBIENTE}${GLSL_NEVOA}${t.fragmento}${t.funcoes ?? ''}`)
      .replace('#include <map_fragment>', '')
      .replace('#include <roughnessmap_fragment>', '')
      .replace('#include <metalnessmap_fragment>', '')
      .replace('#include <normal_fragment_maps>', `
        ${t.recorte ?? ''}
        float aspero = 0.9; float metal = 0.0; float oclusao = 1.0; vec3 cor = vec3(1.0);
        ${t.superficie}
        diffuseColor.rgb = cor; float roughnessFactor = clamp(aspero, 0.08, 1.0); float metalnessFactor = metal;`)
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= oclusao; reflectedLight.indirectSpecular *= oclusao;
        reflectedLight.directDiffuse *= mix(1.0, oclusao, 0.35);`)
      .replace('#include <opaque_fragment>', `
        vec3 saida = outgoingLight; float opaco = diffuseColor.a;
        // Ambiente analítico do metal na ausência de mapa de reflexão.
        // Uma lâmina polida devolve o céu claro e a linha quente da terra.
        // A oxidação alarga a transição e reduz a intensidade do reflexo.
        if (metal > 0.0) {
          vec3 olho = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
          vec3 reflexo = reflect(-olho, normal);
          float acima = (vec4(reflexo, 0.0) * viewMatrix).y;
          float largura = 0.05 + 0.85 * roughnessFactor * roughnessFactor;
          float ceuFerro = smoothstep(-largura, largura, acima);
          float polimento = 1.0 - roughnessFactor;
          vec3 ambienteFerro = mix(vec3(0.29, 0.18, 0.095), vec3(0.66, 0.79, 0.96), ceuFerro);
          float faixaFerro = 1.0 - smoothstep(0.0, largura, abs(acima - 0.55));
          saida += (ambienteFerro + 0.52 * faixaFerro) * metal * polimento * polimento * oclusao;
        }
        ${t.depois ?? ''}
        // A luz difusa do céu esfria os vãos, sem tingir as áreas iluminadas.
        float sombraFria = 1.0 - smoothstep(0.024, 0.28, dot(saida, vec3(0.21, 0.72, 0.07)));
        saida *= mix(vec3(1.0), vec3(0.80, 0.98, 1.34), sombraFria);
        // o AgX guarda o matiz do barro e da telha, mas lava: a cor e o contraste voltam antes dele
        saida = pow(max(vec3(0.0), mix(vec3(dot(saida, vec3(0.2126, 0.7152, 0.0722))), saida, 1.30)), vec3(1.16)) * 1.10;
        // Clarões entre nuvens, ancorados no mundo. O plano próximo
        // recebe ocre e os fundos ficam sob luz difusa do céu.
        vec2 campoSolar = vMundo.xz * vec2(0.041, 0.062);
        float abertura = sin(campoSolar.x * 5.3 + campoSolar.y * 2.6) + 0.53 * sin(campoSolar.y * 7.7 - campoSolar.x * 3.1);
        float sol = smoothstep(-0.95, 0.78, abertura);
        vec3 luzLocal = mix(vec3(0.66, 0.76, 0.90), vec3(1.32, 1.18, 1.02), sol);
        luzLocal = mix(luzLocal, vec3(0.62, 0.85, 1.15), 0.65 * uChuva);
        saida *= mix(vec3(1.0), luzLocal, (1.0 - 0.55 * uChuva) * ${nome === 'gente' || nome === 'carga' ? '0.24' : '1.0'});
        // Extinção da luz pelo pó em espaço de câmera, antes da névoa
        // de exploração. A câmera ortográfica mira o chão a 160 unidades.
        float trajeto = max(0.0, vViewPosition.z - 158.0);
        // O ar úmido reduz o contraste progressivamente nas fachadas distantes.
        float coluna = trajeto * (0.012 + 0.012 * uMolhado) + 0.165 * smoothstep(0.5, 16.0, trajeto);
        float ar = 1.0 - exp(-coluna);
        vec3 horizonte = mix(vec3(0.345, 0.306, 0.261), vec3(0.24, 0.34, 0.43), uMolhado);
        saida = mix(saida, horizonte, min(0.42, ar) * ${nome === 'gente' || nome === 'carga' ? '0.28' : '1.0'});
        outgoingLight = ${t.clara === undefined ? 'comNevoa(saida)' : `${t.clara} ? saida : comNevoa(saida)`}; diffuseColor.a = opaco;${t.naBeira === true ? ' outgoingLight = naBeira(outgoingLight);' : ''}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sertao-${nome}`;
  return m;
}

/** O mesmo vertice no passe da sombra: sem isto a sombra teria outra pose, outro vento ou a casa inteira durante a obra. */
export function criarSombra(nome: string, a: Ambiente, t: Trechos, extras: Record<string, IUniform> = {}): MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, a, extras);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${CAPA_DO_VERTICE(t)}`)
      .replace('#include <begin_vertex>', `vec3 lugar; vec3 virado;\n${t.posicao}\nvec3 transformed = lugar; vMundo = lugar;\n${t.recorte === undefined ? '' : t.varyings ?? ''}`);
    if (t.recorte !== undefined) {
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${GLSL_AMBIENTE}${t.fragmento}`)
        .replace('#include <alphatest_fragment>', t.recorte);
    }
  };
  m.customProgramCacheKey = () => `sertao-sombra-${nome}`;
  return m;
}

/** Normal da textura em camadas, com a tangente tirada das derivadas da uv. */
export const GLSL_NORMAL_DA_CAMADA = /* glsl */`
vec3 inclinar(vec3 n, vec2 uv, vec3 rel, float forca) {
  vec3 q0 = dFdx(-vViewPosition); vec3 q1 = dFdy(-vViewPosition);
  vec2 s0 = dFdx(uv); vec2 s1 = dFdy(uv);
  vec3 q1p = cross(q1, n); vec3 q0p = cross(n, q0);
  vec3 T = q1p * s0.x + q0p * s1.x; vec3 B = q1p * s0.y + q0p * s1.y;
  float d = max(dot(T, T), dot(B, B));
  float k = d == 0.0 ? 0.0 : inversesqrt(d);
  vec2 xy = (rel.xy * 2.0 - 1.0) * forca;
  // na textura o v cresce para baixo na foto, e a normal foi gravada com o y para cima
  return normalize(T * (xy.x * k) - B * (xy.y * k) + n * sqrt(max(0.05, 1.0 - dot(xy, xy))));
}
`;
