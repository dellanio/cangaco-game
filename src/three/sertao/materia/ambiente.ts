// O que todo material do sertao enxerga: o tempo, o vento, a chuva, a altura do chao e o que o lado local ja viu.
import { Color, Vector2 } from 'three';
import type { DataTexture, IUniform } from 'three';
import type { Texturas } from './texturas';

export interface Ambiente {
  readonly uCor: IUniform; readonly uRelevo: IUniform; readonly uRuido: IUniform;
  readonly uAlturas: IUniform<DataTexture | null>; readonly uNevoa: IUniform<DataTexture | null>;
  readonly uMapa: IUniform<Vector2>;
  /** Segundos de jogo e o tempo de tela, em segundos. */
  readonly uTempo: IUniform<number>; readonly uTela: IUniform<number>;
  /** De onde e com que forca sopra: um vento so para capim, copa, bandeira, fumaca e agua. */
  readonly uVento: IUniform<Vector2>;
  /** 0 na seca, 1 no inverno: o verde do capim e da copa. */
  readonly uVerde: IUniform<number>;
  /** Quanto o lugar e verde por natureza: 0 na caatinga, 1 no brejo. Fixo na fase. */
  readonly uVico: IUniform<number>;
  /** 0 seco, 1 encharcado: escurece e lustra o chao. */
  readonly uMolhado: IUniform<number>;
  /** 0 sem chuva, 1 pancada forte. */
  readonly uChuva: IUniform<number>;
  readonly uCorDaNevoa: IUniform<Color>;
  /** Pixels por celula: de longe a tropa cresce e ganha a cor do bando, e o risco do chao se apaga. */
  readonly uPx: IUniform<number>;
}

export function criarAmbiente(t: Texturas, largura: number, altura: number): Ambiente {
  return {
    uCor: { value: t.cor }, uRelevo: { value: t.relevo }, uRuido: { value: t.ruido },
    uAlturas: { value: null }, uNevoa: { value: null }, uMapa: { value: new Vector2(largura, altura) },
    uTempo: { value: 0 }, uTela: { value: 0 }, uVento: { value: new Vector2(0.82, 0.35) },
    uVerde: { value: 0.6 }, uVico: { value: 0 }, uMolhado: { value: 0 }, uChuva: { value: 0 }, uCorDaNevoa: { value: new Color('#2a221b') }, uPx: { value: 44 },
  };
}

/** Cabecalho comum aos dois estagios. */
export const GLSL_AMBIENTE = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uCor; uniform sampler2DArray uRelevo; uniform sampler2D uRuido;
uniform sampler2D uAlturas; uniform sampler2D uNevoa; uniform vec2 uMapa;
uniform float uTempo; uniform float uTela; uniform vec2 uVento; uniform float uVerde; uniform float uVico; uniform float uMolhado; uniform float uChuva; uniform vec3 uCorDaNevoa; uniform float uPx;
varying vec3 vMundo;
// duas amostras por celula, com a amostra NO canto da celula
vec2 chaoEAgua(vec2 p) { return texture2D(uAlturas, (p * 2.0 + 0.5) / (uMapa * 2.0 + 1.0)).rg; }
float alturaDoChao(vec2 p) { return chaoEAgua(p).r; }
/** 0 no zoom de trabalho, 1 com a vila inteira na tela. */
float deLonge() { return 1.0 - smoothstep(24.0, 42.0, uPx); }
`;

/** O balanco do vento num ponto: rajadas que atravessam o mapa, mais fortes no alto da planta. */
export const GLSL_VENTO = /* glsl */`
vec3 balanco(vec3 mundo, float quanto) {
  float rajada = textureLod(uRuido, (mundo.xz - uVento * uTela * 1.6) * 0.021, 0.0).r;
  float treme = sin(uTela * 2.3 + mundo.x * 1.7 + mundo.z * 1.3) * 0.5 + sin(uTela * 3.9 + mundo.x * 3.1) * 0.25;
  return vec3(uVento.x, 0.0, uVento.y) * (rajada * rajada * 1.5 + treme * 0.22) * quanto;
}
`;

/** A nevoa: o que ninguem viu e papel escuro; o que ja se viu fica palido e sem sombra viva. */
export const GLSL_NEVOA = /* glsl */`
vec3 comNevoa(vec3 cor) {
  vec2 n = texture2D(uNevoa, vMundo.xz / uMapa).rg;
  float grao = texture2D(uRuido, vMundo.xz * 0.11).g - 0.5;
  float visto = smoothstep(0.18, 0.82, n.r + grao * 0.35);
  // a borda fica do lado de dentro do que se conhece: a celula de fora nao entrega costa nem serra
  float sabido = smoothstep(0.42, 0.76, n.g + grao * 0.16);
  float cinza = dot(cor, vec3(0.2126, 0.7152, 0.0722));
  vec3 lembranca = mix(vec3(cinza), cor, 0.45) * vec3(0.50, 0.47, 0.44);
  // Transição de pigmento na margem interna. O lado desconhecido continua opaco.
  vec3 margem = mix(uCorDaNevoa, vec3(0.19, 0.128, 0.076), 0.40 + 0.18 * grao);
  vec3 mapa = mix(lembranca, cor, visto);
  mapa = mix(margem, mapa, smoothstep(0.34, 0.96, n.g + grao * 0.12));
  return mix(uCorDaNevoa * (0.85 + grao * 0.35), mapa, sabido);
}
/** O mapa acaba no mesmo papel escuro, e nao num corte reto. So o chao e a agua desbotam: gente, casa e marca na ultima celula ficam inteiras. */
vec3 naBeira(vec3 cor) {
  vec2 d = min(vMundo.xz, uMapa - vMundo.xz);
  float grao = texture2D(uRuido, vMundo.xz * 0.11).g - 0.5;
  return mix(uCorDaNevoa * (0.85 + grao * 0.35), cor, smoothstep(0.0, 1.0, min(d.x, d.y) * (1.5 + grao * 1.8)));
}
`;
