// O bicho solto do cenario: so desenho, sem estado. Onde ele esta e quanto baixou a cabeca sao conta do lugar e do tempo de jogo, entao
// a mesma hora da sempre o mesmo gesto, e o jogo pausado para o bicho.

export interface AndarDoBicho {
  /** Quanto saiu de onde mora, em celulas. */
  readonly dx: number;
  readonly dz: number;
  readonly dy: number;
  /** O giro que ele tomou, ou nulo para ficar com o da peca. */
  readonly giro: number | null;
  /** 0 parado de vez; perto de 0 de cabeca erguida; 1 com o focinho ou o bico no chao. */
  readonly cabeca: number;
}
interface Jeito { readonly anda: boolean; /** Segundos de um pasto ao outro, ou de um lugar ao outro. */ readonly ritmo: number }
export const BICHOS: Readonly<Record<string, Jeito>> = {
  jumento: { anda: false, ritmo: 11 }, 'cabras-de-feira': { anda: false, ritmo: 7 }, cabra: { anda: false, ritmo: 6 }, galinha: { anda: true, ritmo: 4.5 },
};
/** Ate onde a galinha vai, a partir do meio da celula. */
const TERREIRO = 0.38;
/** Segundos da corrida entre dois lugares, e quantos pulos ela da. */
const CORRIDA = 1.1;
const PULOS = 4;
/** A menor inclinacao da cabeca de quem esta vivo: zero e o bicho parado. */
const ERGUIDA = 0.02;

const fracao = (v: number): number => v - Math.floor(v);
/** Um numero fixo do lugar e da vez, de 0 a 1. */
const acaso = (x: number, z: number, vez: number, sal: number): number => fracao(Math.sin(x * 12.9898 + z * 78.233 + vez * 37.719 + sal * 4.581) * 43758.5453);
const macio = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function andarDoBicho(nome: string, x: number, z: number, segundos: number): AndarDoBicho {
  const j = BICHOS[nome]!;
  const t = segundos / j.ritmo + acaso(x, z, 0, 1); const vez = Math.floor(t); const k = t - vez;
  if (!j.anda) {
    // baixa, pasta um tempo com a boca trabalhando, ergue e olha em volta
    const baixa = macio(0.12, 0.26, k) * (1 - macio(0.70, 0.82, k));
    return { dx: 0, dz: 0, dy: 0, giro: null, cabeca: ERGUIDA + (0.95 - ERGUIDA) * baixa + 0.05 * baixa * Math.sin(segundos * 7) };
  }
  // em cada vez ela corre para um lugar novo do terreiro e cisca ali ate a hora de sair
  const lugar = (v: number): readonly [number, number] => [(acaso(x, z, v, 2) - 0.5) * 2 * TERREIRO, (acaso(x, z, v, 3) - 0.5) * 2 * TERREIRO];
  const [ax, az] = lugar(vez); const [bx, bz] = lugar(vez + 1);
  const s = k * j.ritmo; const corre = Math.min(1, s / CORRIDA); const p = macio(0, 1, corre);
  const cisca = macio(CORRIDA, CORRIDA + 0.4, s) * (1 - macio(j.ritmo - 0.4, j.ritmo, s));
  const bica = 0.5 - 0.5 * Math.cos((s - CORRIDA) * 5.2);
  return {
    dx: ax + (bx - ax) * p, dz: az + (bz - az) * p, dy: corre < 1 ? 0.045 * Math.abs(Math.sin(corre * Math.PI * PULOS)) : 0,
    giro: Math.atan2(bx - ax, bz - az), cabeca: ERGUIDA + (1 - ERGUIDA) * cisca * bica,
  };
}
