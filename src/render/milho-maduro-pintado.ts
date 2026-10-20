import cfg from '../../data/milho-maduro-pintado-piloto.json';
import type { EstagioDaCultura } from './crescimento';

/** So o milho adulto do piloto usa o novo canvas; null positivo e o milho sem relogio. */
export function geometriaDoMilhoMaduroPintado(
  tipo: string, quantidade: number, estagio: EstagioDaCultura | null, ativo: boolean, tilePx: number,
) {
  if (!ativo || tipo !== 'corn' || !(quantidade > 0) || (estagio !== null && estagio !== 'pronto')) return null;
  const escala = tilePx / cfg.tileBase;
  return {
    largura: cfg.tamanhoLogico[0]! * escala,
    altura: cfg.tamanhoLogico[1]! * escala,
    peX: tilePx * cfg.anchor[0]!,
    peY: tilePx + (cfg.tamanho[1]! - 1 - cfg.pe) / cfg.densidade * escala,
    emPe: true,
  };
}

/** A borda inferior do pixel opaco, na geometria efetivamente desenhada. */
export function apoioDoMilhoMaduroPintado(x: number, y: number, altura: number): readonly [number,number] {
  return [x, y - altura + (cfg.pe + 1) * altura / cfg.tamanho[1]!];
}
