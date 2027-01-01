import { criarMascaraDeJuncos } from './juncos';
// O espelho d'agua: funda no meio, rala e barrenta na beira, com o vento encrespando e um fio de espuma na margem.
import { BufferAttribute, BufferGeometry, Mesh } from 'three';
import type { Scene } from 'three';
import { criarMaterial } from '../materia/material';
import type { Trechos } from '../materia/material';
import type { Ambiente } from '../materia/ambiente';
import { POR_CELULA, RECUO_DA_AGUA } from './alturas';
import type { Alturas } from './alturas';

const TRECHOS: Trechos = {
  vertice: '',
  posicao: 'lugar = position; virado = vec3(0.0, 1.0, 0.0);',
  fragmento: 'float funda; uniform sampler2D uJuncos;',
  superficie: /* glsl */`
  vec2 w = vMundo.xz;
  funda = vMundo.y - chaoEAgua(w).r;
  vec2 corre = uVento * uTela;
  vec4 o1 = texture2D(uRuido, w * 0.090 - corre * 0.021); vec4 o2 = texture2D(uRuido, w * vec2(0.23, 0.31) - corre.yx * 0.043);
  vec2 crespo = (o1.rg - 0.5) * 0.30 + (o2.ba - 0.5) * 0.24;
  float fundo = smoothstep(0.03, 0.34, funda + (o1.b - 0.5) * 0.06);
  cor = mix(vec3(0.155, 0.246, 0.204), vec3(0.071, 0.151, 0.138), fundo);
  cor = mix(cor, vec3(0.232, 0.176, 0.105), (1.0 - smoothstep(0.0, 0.16, funda)) * 0.55);
  // brilho largo do ceu nas cristas viradas para o norte
  cor += vec3(0.032, 0.045, 0.055) * smoothstep(0.10, 0.24, crespo.y) * (0.35 + 0.65 * fundo);
  // a rajada passa em manchas largas: onde ela pega a agua clareia e risca, fora dela o acude fica liso e escuro
  float rajada = texture2D(uRuido, w * 0.0137 - corre * 0.0050).g * 0.62 + texture2D(uRuido, w.yx * 0.0311 + corre * 0.0070).b * 0.38;
  float pega = smoothstep(0.42, 0.60, rajada);
  // Bolsões de água calma entre corredores de vento. A base é fixa no
  // mundo e a rajada desloca só os limites dos corredores.
  vec2 corrente = vec2(w.x - w.y * 0.26, w.y + w.x * 0.26);
  float abrigo = texture2D(uRuido, corrente * vec2(0.051, 0.105)).b;
  float ventoLocal = smoothstep(0.46, 0.64, abrigo * 0.58 + rajada * 0.29 + o1.g * 0.13);
  crespo *= mix(0.26, 1.0, ventoLocal);
  cor *= mix(0.87, 1.11, pega);
  // risquinho de vento, curto e deitado: e ele que diz agua, de longe e em cinza
  // dois desenhos girados um contra o outro: num acude grande um so se repetiria a cada poucas celulas, e a grade apareceria
  vec2 g1 = vec2(w.x * 0.970 + w.y * 0.242, w.y * 0.970 - w.x * 0.242); vec2 g2 = vec2(w.x * 0.985 - w.y * 0.174, w.y * 0.985 + w.x * 0.174);
  float o3 = texture2D(uRuido, g1 * vec2(0.422, 1.36) - corre.yx * 0.034).r; float o4 = texture2D(uRuido, g2 * vec2(0.651, 1.85) - corre.yx * 0.047 + 0.37).b;
  float risco = smoothstep(0.48, 0.66, o3 * 0.52 + o4 * 0.40 + o1.a * 0.10 + (pega - 0.5) * 0.09) * smoothstep(0.05, 0.16, funda);
  cor = mix(cor, vec3(0.44, 0.55, 0.54), risco * 0.065 * ventoLocal);
  float fio = funda + (o2.r - 0.5) * 0.045 + sin(uTela * 0.8 + o1.a * 9.0) * 0.010;
  // O espelho raso deixa aparecer a areia entre as línguas de lodo.
  float areia = (1.0 - smoothstep(0.025, 0.20, fio)) * smoothstep(0.32, 0.65, o2.a);
  cor = mix(cor, vec3(0.38, 0.27, 0.14), areia * 0.72);
  float espuma = smoothstep(0.012, 0.022, fio) * (1.0 - smoothstep(0.030, 0.050, fio)) * smoothstep(0.35, 0.60, o2.g);
  cor = mix(cor, vec3(0.610, 0.672, 0.515), espuma * (0.23 + 0.46 * ventoLocal));
  aspero = mix(0.28, 0.39, pega) + espuma * 0.6;
  vec3 nm = normalize(vec3(-crespo.x, 1.0, -crespo.y));
  normal = normalize((viewMatrix * vec4(nm, 0.0)).xyz);
  // Parcela de céu difuso à rasante. O brilho direto continua no BRDF do material.
  float rasante = pow(1.0 - clamp(normal.z, 0.0, 1.0), 5.0);
  // O céu é mais luminoso que o leito. As ondulações miúdas recortam o reflexo.
  float ceu = (0.021 + 0.979 * rasante) * smoothstep(0.03, 0.23, funda);
  float janela = smoothstep(-0.07, 0.16, crespo.y + (o3 - 0.5) * 0.19);
  cor = mix(cor, vec3(0.36, 0.58, 0.74), min(0.33, ceu * (0.42 + ventoLocal * (janela * (3.8 + 16.0 * risco) + 3.6 * risco))));
  // As ondulações deslocam a imagem das folhas, sem deslocar a sombra.
  float sombraJunco = texture2D(uJuncos, w / uMapa).r;
  vec2 tremor = vec2(crespo.x + (o3 - 0.5) * 0.34, crespo.y * 0.43);
  float folhas = texture2D(uJuncos, (w + tremor) / uMapa).g;
  float talos = smoothstep(0.18, 0.62, texture2D(uRuido, (w + tremor) * vec2(1.65, 0.14)).g);
  cor = mix(cor, vec3(0.045, 0.070, 0.026), folhas * (0.39 + 0.52 * talos) * (1.0 - risco * 0.48));
  cor *= 1.0 - sombraJunco * 0.66;
  aspero = mix(aspero, 0.47, folhas);
`,
  naBeira: true,
  depois: /* glsl */`
    // A sombra corta o sol direto, mas a lâmina ainda reflete o céu.
    // Recuperar só as baixas luzes sobre água livre, preservando os juncos.
    float luzAgua = dot(saida, vec3(0.2126, 0.7152, 0.0722));
    float espelho = smoothstep(0.015, 0.14, funda) * (1.0 - folhas) * (1.0 - sombraJunco * 0.7);
    float fria = 1.0 - smoothstep(0.025, 0.205, luzAgua);
    saida += vec3(0.047, 0.087, 0.088) * fria * espelho * (0.86 + 0.28 * o2.r + 0.22 * risco);
    opaco = smoothstep(0.0, 0.045, funda) * mix(0.72, 0.97, smoothstep(0.05, 0.35, funda));
  `,
};

export function criarAgua(cena: Scene, a: Ambiente, alturas: Alturas) {
  const { nx, nz, nivelDaAgua } = alturas;
  const pontos: number[] = [];
  const indices: number[] = [];
  const feito = new Map<number, number>();
  const ponto = (i: number, j: number): number => {
    const k = j * nx + i;
    let id = feito.get(k);
    if (id === undefined) { id = pontos.length / 3; feito.set(k, id); pontos.push(i / POR_CELULA, nivelDaAgua[k]! - RECUO_DA_AGUA, j / POR_CELULA); }
    return id;
  };
  const passo = 2;
  for (let j = 0; j + passo < nz; j += passo) for (let i = 0; i + passo < nx; i += passo) {
    const quina = [j * nx + i, j * nx + i + passo, (j + passo) * nx + i, (j + passo) * nx + i + passo];
    if (quina.some((k) => Number.isNaN(nivelDaAgua[k]!))) continue;
    // so onde algum canto esta perto do nivel: longe dele o espelho ficaria enterrado
    const perto = quina.some((k) => alturas.em((k % nx) / POR_CELULA, Math.floor(k / nx) / POR_CELULA) < nivelDaAgua[k]! + 0.02);
    if (!perto) continue;
    const [p, q, r, s] = [ponto(i, j), ponto(i + passo, j), ponto(i, j + passo), ponto(i + passo, j + passo)];
    indices.push(p, r, q, q, r, s);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pontos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pontos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(indices);
  const juncos = criarMascaraDeJuncos((nx - 1) / POR_CELULA, (nz - 1) / POR_CELULA);
  const material = criarMaterial('agua', a, TRECHOS, { transparent: true, depthWrite: false }, { uJuncos: { value: juncos.textura } });
  const malha = new Mesh(g, material);
  malha.receiveShadow = true;
  malha.renderOrder = 1;
  malha.visible = indices.length > 0;
  cena.add(malha);
  return { juncos, descartar() { juncos.textura.dispose(); malha.removeFromParent(); g.dispose(); material.dispose(); } };
}
