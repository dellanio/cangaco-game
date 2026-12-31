// A faixa da vida que resta, de 0 a 1: a mesma no chao do sertao e nos retratos da barra da tropa.
export type FaixaDaVida = 'boa' | 'meia' | 'pouca';
export const faixaDaVida = (resta: number): FaixaDaVida => (resta <= 0.25 ? 'pouca' : resta <= 0.5 ? 'meia' : 'boa');
