import cfg from '../../data/cana-madura-pintada-piloto.json';
import type { EstagioDaCultura } from './crescimento';

/** A cana pronta usa o canvas pintado; juvenis conservam seu consumidor. */
export function geometriaDaCanaMaduraPintada(
  tipo: string, quantidade: number, estagio: EstagioDaCultura | null, ativo: boolean, tilePx: number,
) {
  if (!ativo || tipo !== 'grapes' || !(quantidade > 0) || (estagio !== null && estagio !== 'pronto')) return null;
  const escala = tilePx / cfg.tileBase;
  return {
    largura: cfg.tamanhoLogico[0]! * escala,
    altura: cfg.tamanhoLogico[1]! * escala,
    peX: tilePx * cfg.anchor[0]!,
    peY: tilePx + (cfg.tamanho[1]! - 1 - cfg.pe) / cfg.densidade * escala,
    emPe: true,
  };
}
export function apoioDaCanaMaduraPintada(x: number, y: number, altura: number): readonly [number,number] {
  return [x, y - altura + (cfg.pe + 1) * altura / cfg.tamanho[1]!];
}
