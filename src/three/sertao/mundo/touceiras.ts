import { daCelula } from '../nucleo/sorteio';

/** Manchas irregulares de capim em duas escalas. A interpolação evita
 * que o limite entre canteiros apareça quando a janela é reconstruída. */
export function manchaDeCapim(x: number, z: number): number {
  const onda = (u: number, v: number, sal: number) => {
    const i = Math.floor(u), j = Math.floor(v);
    const a = u - i, b = v - j;
    const faixa = (k: number) => daCelula(i, k, sal) * (1 - a) + daCelula(i + 1, k, sal) * a;
    return faixa(j) * (1 - b) + faixa(j + 1) * b;
  };
  return 0.63 * onda(x / 3.7, z / 3.7, 171) + 0.37 * onda((x + z) / 2.3, (z - x) / 2.3, 173);
}

/** Clareiras entre touceiras, com transição contínua e uma franja mais cheia nos terreiros. */
export function densidadeDeCapim(mata: number, vico: number, margem: boolean): number {
  const faixa = Math.min(1, Math.max(0, (mata - 0.29) / 0.44));
  return Math.min(1, faixa * faixa * (3 - 2 * faixa) * (0.88 + 0.32 * vico) + (margem ? 0.31 : 0));
}
