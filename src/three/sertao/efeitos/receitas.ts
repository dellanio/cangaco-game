// O tamanho e a forca de cada resposta do golpe, e a conta que diz quanto dela se ve na tela. O shader das particulas le as mesmas
// constantes: o que o teste mede e o que a placa desenha.
export const JEITO = { bafo: 0, chamine: 0.25, poeira: 1, lasca: 2, fagulha: 3, chama: 4, estrela: 5, arco: 6, talho: 7, estocada: 8, jato: 9, quebra: 10, cova: 11 } as const;

/** Vista de longe, a resposta do golpe cresce em volta do proprio lugar: ate `CRESCE` a mais, entre estes dois zooms (pontos por celula). */
export const CRESCE = 0.9;
export const CRESCE_ENTRE = [20, 80] as const;
/** Meia-largura minima da lasca e da fagulha, em pontos da tela. */
export const PISO_DO_MIUDO = 1.6;
/** Abaixo do primeiro zoom a lasca, a fagulha, o risco e a estrela nao se desenham, e no segundo ja estao inteiros: de longe a luta e fumaca
 *  de tiro, poeira e queda. */
export const MIUDO_ENTRE = [30, 36] as const;
/** Ate que parte da vida a marca fica inteira. */
export const MARCA_INTEIRA = 0.55;
/** Quanto a poeira do golpe espera pelo clarao, em segundos de jogo. */
export const DEPOIS_DO_CLARAO = 0.08;
/** A beira da nuvem e rala: da largura inteira, so esta parte se ve. */
const MIOLO_DA_NUVEM = 0.7;
/** Forca a partir da qual a nuvem conta como vista. */
const A_VISTA = 0.3;

export interface Receita {
  readonly jeito: number;
  /** Segundos de jogo. */
  readonly vida: number;
  /** Meia-largura ao nascer e ao morrer, em celulas. */
  readonly r0: number; readonly r1: number;
  readonly forca: number;
}
export const RECEITA = {
  fumacaDoTiro: { jeito: JEITO.poeira, vida: 1.3, r0: 0.12, r1: 0.46, forca: 0.95 },
  clarao: { jeito: JEITO.estrela, vida: 0.14, r0: 0.17, r1: 0.23, forca: 1 },
  pancada: { jeito: JEITO.jato, vida: 0.32, r0: 0.21, r1: 0.31, forca: 0.95 },
  /** O primeiro tempo do acerto: um clarao no ponto do contato, de poucos quadros. */
  contato: { jeito: JEITO.estrela, vida: 0.08, r0: 0.10, r1: 0.17, forca: 1 },
  /** O terceiro: a poeira que sobe do pe de quem apanhou, depois do clarao, e assenta. */
  poeiraDoGolpe: { jeito: JEITO.poeira, vida: 0.46, r0: 0.06, r1: 0.24, forca: 0.62 },
  talho: { jeito: JEITO.talho, vida: 0.26, r0: 0.27, r1: 0.31, forca: 0.95 },
  estocada: { jeito: JEITO.estocada, vida: 0.28, r0: 0.18, r1: 0.26, forca: 0.95 },
  pedrada: { jeito: JEITO.quebra, vida: 0.28, r0: 0.14, r1: 0.19, forca: 0.95 },
  saidaDoTiro: { jeito: JEITO.poeira, vida: 0.55, r0: 0.07, r1: 0.24, forca: 0.95 },
  erro: { jeito: JEITO.arco, vida: 0.30, r0: 0.13, r1: 0.17, forca: 0.9 },
  poeiraDaCarreira: { jeito: JEITO.poeira, vida: 0.95, r0: 0.14, r1: 0.44, forca: 0.95 },
  poeiraDaQueda: { jeito: JEITO.poeira, vida: 1.1, r0: 0.16, r1: 0.48, forca: 0.95 },
  lasca: { jeito: JEITO.lasca, vida: 0.5, r0: 0.045, r1: 0.03, forca: 1 },
  /** O pedaco de pedra, ou de madeira da flecha, que salta de quem apanhou e quica no chao. */
  estilhaco: { jeito: JEITO.lasca, vida: 0.9, r0: 0.045, r1: 0.035, forca: 1 },
  /** A terra que o tiro perdido arranca. */
  torrao: { jeito: JEITO.lasca, vida: 0.7, r0: 0.05, r1: 0.035, forca: 1 },
  /** O furo no chao: a vista por dois segundos de jogo, e some. */
  cova: { jeito: JEITO.cova, vida: 2.5, r0: 0.17, r1: 0.17, forca: 0.85 },
  fagulha: { jeito: JEITO.fagulha, vida: 0.22, r0: 0.05, r1: 0.02, forca: 1 },
} as const satisfies Readonly<Record<string, Receita>>;

const suave = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A forca com que ela aparece no ponto `k` da vida, de 0 a 1. */
export function forcaEm(r: Receita, k: number): number {
  if (k < 0 || k >= 1) return 0;
  if (r.jeito < 1.5) return r.forca * suave(0, 0.12, k) * (1 - k) * (1 - 0.4 * k);
  return r.forca * (1 - suave(r.jeito > 4.5 ? MARCA_INTEIRA : 0.75, 1, k));
}

/** A maior largura, em pontos da tela, enquanto ela esta a vista. */
export function diametroNaTela(r: Receita, pxPorCelula: number): number {
  const nuvem = r.jeito < 1.5 || r.jeito === JEITO.chama;
  const mostra = nuvem ? 1 : suave(MIUDO_ENTRE[0], MIUDO_ENTRE[1], pxPorCelula);
  if (mostra === 0) return 0;
  const cresce = 1 + CRESCE * (1 - suave(CRESCE_ENTRE[0], CRESCE_ENTRE[1], pxPorCelula));
  let maior = 0;
  for (let k = 0; k < 1; k += 0.01) {
    if (forcaEm(r, k) < A_VISTA) continue;
    const t = r.jeito < 1.5 ? Math.sqrt(k) : k;
    let raio = (r.r0 + (r.r1 - r.r0) * t) * cresce * pxPorCelula;
    if (r.jeito === JEITO.lasca || r.jeito === JEITO.fagulha) raio = Math.max(raio, PISO_DO_MIUDO);
    maior = Math.max(maior, raio * mostra * 2 * (r.jeito < 1.5 ? MIOLO_DA_NUVEM : 1));
  }
  return maior;
}
