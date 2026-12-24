// A pedra em pe da serra: onde nasce cada penha, sorteada pela celula. So conta — nada de Three e nada de estado. Penha alta engana se
// esconder o caminho atras dela: a camera olha do sul, entao cada uma confere as celulas ao norte antes de nascer.
import { daCelula } from '../nucleo/sorteio';
import { INCLINACAO_INICIAL } from '../visao/camera';

/** Celulas de chao que uma celula de altura esconde para o norte, na inclinacao inicial. */
export const SOMBRA_DA_VISTA = 1 / Math.tan((INCLINACAO_INICIAL * Math.PI) / 180);
/** O tamanho de cada modelo em escala 1: `raio` no chao, e `alcance`, ate onde ele cobre para o norte na tela. Um teste confere com o GLB. */
export const PENHAS: Readonly<Record<string, { readonly raio: number; readonly alcance: number }>> = {
  penha: { raio: 0.5, alcance: 1.2 },
  'penha-larga': { raio: 0.55, alcance: 0.82 },
};
/** Uma em cada tantas celulas de serra tenta ter penha; as outras ficam para a laje e o mato. */
const CHANCE = 0.46;
const ESCALAS = [1.25, 1, 0.8] as const;

export interface Penha { readonly modelo: string; readonly x: number; readonly z: number; readonly giro: number; readonly escala: number }
export interface Serra {
  serra(gx: number, gz: number): boolean;
  /** Celula que a penha nao pode cobrir nem pisar: onde se anda, e onde ha minerio. */
  protegida(gx: number, gz: number): boolean;
  em(x: number, z: number): number;
}

function cabe(s: Serra, x: number, z: number, raio: number, alcance: number): boolean {
  const y = s.em(x, z);
  for (let cx = Math.floor(x - raio); cx <= Math.floor(x + raio); cx += 1) {
    // o pe dela
    for (let cz = Math.floor(z - raio); cz <= Math.floor(z + raio); cz += 1) if (s.protegida(cx, cz)) return false;
    // o que ela cobre: a serra e mais alta que o caminho, e o desnivel conta a favor de esconder
    for (let cz = Math.floor(z) - 1; cz >= Math.floor(z) - 9; cz -= 1) {
      const sul = cz + 0.95;
      if (s.protegida(cx, cz) && z - sul < alcance + (y - s.em(cx + 0.5, sul)) * SOMBRA_DA_VISTA) return false;
    }
  }
  return true;
}

/** A penha desta celula, ou nada: so em serra sem veio, na maior escala que nao esconde celula de andar. */
export function penhaDaCelula(gx: number, gz: number, s: Serra): Penha | null {
  if (!s.serra(gx, gz) || s.protegida(gx, gz) || daCelula(gx, gz, 121) > CHANCE) return null;
  const x = gx + 0.5 + (daCelula(gx, gz, 122) - 0.5) * 0.3; const z = gz + 0.5 + (daCelula(gx, gz, 123) - 0.5) * 0.3;
  const altas = daCelula(gx, gz, 124) < 0.6 ? ['penha', 'penha-larga'] : ['penha-larga', 'penha'];
  const maior = Math.floor(daCelula(gx, gz, 125) * 2);
  for (const escala of ESCALAS.slice(maior)) for (const modelo of altas) {
    const { raio, alcance } = PENHAS[modelo]!;
    if (cabe(s, x, z, raio * escala, alcance * escala)) return { modelo, x, z, giro: daCelula(gx, gz, 126) * Math.PI * 2, escala };
  }
  return null;
}
