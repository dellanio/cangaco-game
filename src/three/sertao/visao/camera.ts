// A camera do sertao: ortografica, norte para cima, sem giro. So conta — nada de Three aqui, para o teste rodar em Node.
//
// Mundo: x = coluna do mapa (leste), z = linha (sul), y = altura; uma celula mede 1. Como a camera nao gira, o x de um
// ponto da tela NAO depende da altura, e achar o chao sob o cursor vira uma busca de uma variavel so (a altura).
export const INCLINACAO_INICIAL = 52;
export const INCLINACAO = { min: 45, max: 60 } as const;
/** Pixels de tela por celula, na horizontal: afastamento maximo, abertura e aproximacao maxima. */
export const PX_POR_CELULA = { min: 22, inicial: 44, max: 80 } as const;
/** Quanto a vista pode passar da borda do mapa, em celulas. */
const FOLGA = 2.5;

export interface Vista {
  /** O ponto do plano y = 0 no centro da tela. */
  readonly x: number;
  readonly z: number;
  readonly pxPorCelula: number;
  readonly inclinacao: number;
  readonly largura: number;
  readonly altura: number;
}
export interface PontoDaTela { readonly x: number; readonly y: number }
export interface PontoDoMundo { readonly x: number; readonly y: number; readonly z: number }
export type AlturaDoChao = (x: number, z: number) => number;
export const CHAO_PLANO: AlturaDoChao = () => 0;

const seno = (v: Vista): number => Math.sin((v.inclinacao * Math.PI) / 180);
const cosseno = (v: Vista): number => Math.cos((v.inclinacao * Math.PI) / 180);

/** Ponto do mundo -> pixel CSS dentro do canvas. */
export function projetar(v: Vista, x: number, y: number, z: number): PontoDaTela {
  return {
    x: v.largura / 2 + (x - v.x) * v.pxPorCelula,
    y: v.altura / 2 + ((z - v.z) * seno(v) - y * cosseno(v)) * v.pxPorCelula,
  };
}

/** O ponto da tela sobre o plano de altura `y`. */
export function noPlano(v: Vista, tela: PontoDaTela, y: number): PontoDoMundo {
  const x = v.x + (tela.x - v.largura / 2) / v.pxPorCelula;
  return { x, y, z: v.z + ((tela.y - v.altura / 2) / v.pxPorCelula + y * cosseno(v)) / seno(v) };
}

const PASSOS_DA_BUSCA = 24;

/**
 * O chao que se ve naquele pixel: a primeira superficie que o raio encontra, vindo de cima. `faixa` e a menor e a maior
 * altura do relevo. Desce em passos ate ficar abaixo do chao e refina por bissecao.
 */
export function chaoSob(v: Vista, tela: PontoDaTela, altura: AlturaDoChao = CHAO_PLANO, faixa: { readonly min: number; readonly max: number } = { min: 0, max: 0 }): PontoDoMundo {
  if (faixa.max <= faixa.min) return noPlano(v, tela, faixa.max);
  const acima = (y: number): number => { const p = noPlano(v, tela, y); return y - altura(p.x, p.z); };
  let alto = faixa.max;
  let baixo = faixa.max;
  const passo = (faixa.max - faixa.min) / PASSOS_DA_BUSCA;
  for (let i = 0; i <= PASSOS_DA_BUSCA; i += 1) {
    baixo = faixa.max - passo * i;
    if (acima(baixo) <= 0) break;
    alto = baixo;
  }
  for (let i = 0; i < 18; i += 1) {
    const meio = (alto + baixo) / 2;
    if (acima(meio) > 0) alto = meio; else baixo = meio;
  }
  return noPlano(v, tela, (alto + baixo) / 2);
}

/** Quanto da janela a interface cobre em cada beira, em pixels: a camera passa da borda do mapa mais isto, e nenhuma celula fica presa embaixo dela. */
export interface Coberto { readonly cima: number; readonly direita: number; readonly baixo: number; readonly esquerda: number }
export const NADA_COBERTO: Coberto = { cima: 0, direita: 0, baixo: 0, esquerda: 0 };

function prender(valor: number, metade: number, tamanho: number, antes: number, depois: number): number {
  const min = metade - FOLGA - antes;
  const max = tamanho - metade + FOLGA + depois;
  return min > max ? tamanho / 2 : Math.min(max, Math.max(min, valor));
}

/** A vista com o centro preso ao mapa. Mapa menor que a tela fica centrado. */
export function dentroDoMapa(v: Vista, mapa: { readonly largura: number; readonly altura: number }, coberto: Coberto = NADA_COBERTO): Vista {
  const px = v.pxPorCelula;
  return {
    ...v,
    x: prender(v.x, v.largura / 2 / px, mapa.largura, coberto.esquerda / px, coberto.direita / px),
    z: prender(v.z, v.altura / 2 / px / seno(v), mapa.altura, coberto.cima / px / seno(v), coberto.baixo / px / seno(v)),
  };
}

/** Muda o zoom sem mover o ponto do chao que esta sob `tela`. */
export function aproximar(v: Vista, tela: PontoDaTela, pxPorCelula: number, altura: AlturaDoChao = CHAO_PLANO, faixa?: { readonly min: number; readonly max: number }): Vista {
  const alvo = chaoSob(v, tela, altura, faixa);
  const px = Math.min(PX_POR_CELULA.max, Math.max(PX_POR_CELULA.min, pxPorCelula));
  const nova = { ...v, pxPorCelula: px };
  const onde = projetar(nova, alvo.x, alvo.y, alvo.z);
  return { ...nova, x: nova.x + (onde.x - tela.x) / px, z: nova.z + (onde.y - tela.y) / px / seno(nova) };
}

/** O retangulo do chao plano que a tela cobre, em celulas. */
export function retanguloVisto(v: Vista): { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number } {
  const meioX = v.largura / 2 / v.pxPorCelula;
  const meioZ = v.altura / 2 / v.pxPorCelula / seno(v);
  return { x0: v.x - meioX, z0: v.z - meioZ, x1: v.x + meioX, z1: v.z + meioZ };
}
