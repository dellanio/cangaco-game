import config from '../../data/grade-da-ferramenta.json';
import type { ModoDaFerramenta } from '../input/ferramenta';

export const estiloDaGradeDaFerramenta = config;

/** Grade global; cursor, trajeto e planta sao indicadores locais separados. */
export function alfaDaGradeDaFerramenta(modo: ModoDaFerramenta, pintado: boolean): number {
  const variante = pintado ? config.pintado : config.normal;
  return modo === 'nenhum' ? variante.repouso : variante.ferramenta;
}
