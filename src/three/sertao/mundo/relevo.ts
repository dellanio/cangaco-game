// O relevo que se ve, tirado da geografia do mapa: a agua no baixo, a serra com o pe espalhado e o chao de andar em lombadas
// rasas. Nenhum arquivo de altura entra aqui: mapa, sala e fase nova ganham relevo sozinhos, e o mesmo mapa da sempre o mesmo.
import { suave } from './distancia';

/** Quanto sobe a lombada mais alta do chao de andar, em celulas. */
const LOMBADA = 1.05;
const PE_DE_SERRA = 1.0;
/** Ate onde a agua puxa o chao para baixo e ate onde o pe da serra se espalha, em celulas. */
export const ALCANCE_DA_AGUA = 9;
export const ALCANCE_DA_SERRA = 8;

function sementeDoMapa(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Onda mansa de 0 a 1 em qualquer ponto, sem emenda: a grade dela nao coincide com a das celulas. */
function criarOnda(semente: number): (x: number, z: number) => number {
  const no = (i: number, j: number): number => {
    let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ semente;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const quinta = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, z) => {
    // a grade gira um pouco: as lombadas nao se alinham com as ruas
    const u = x * 0.857 - z * 0.515; const v = x * 0.515 + z * 0.857;
    const i = Math.floor(u); const j = Math.floor(v);
    const fu = quinta(u - i); const fv = quinta(v - j);
    return (no(i, j) * (1 - fu) + no(i + 1, j) * fu) * (1 - fv) + (no(i, j + 1) * (1 - fu) + no(i + 1, j + 1) * fu) * fv;
  };
}

/** A altura do chao no ponto, em celulas. `daAgua` e `daSerra`: celulas ate a mancha mais perto, negativas dentro dela. */
export type Relevo = (x: number, z: number, daAgua: number, daSerra: number) => number;

export function criarRelevo(idDoMapa: string): Relevo {
  const semente = sementeDoMapa(idDoMapa);
  const larga = criarOnda(semente); const media = criarOnda(semente ^ 0x5bd1e995); const torta = criarOnda(semente ^ 0x2545f491);
  return (x, z, daAgua, daSerra) => {
    const lombada = 0.62 * larga(x / 19, z / 19) + 0.38 * media(x / 8.5 + 31, z / 8.5 - 17);
    // a beira da agua e o pe da serra nao correm em paralelo com a mancha: a onda torta entorta a distancia
    const desvio = (torta(x / 6.5, z / 6.5) - 0.5) * 3;
    const seco = suave(0.4, ALCANCE_DA_AGUA - 1.5, daAgua + desvio);
    const pe = 1 - suave(-1, ALCANCE_DA_SERRA - 1.5, daSerra + desvio);
    return LOMBADA * lombada * (0.12 + 0.88 * seco) + PE_DE_SERRA * pe * (0.35 + 0.65 * seco);
  };
}
