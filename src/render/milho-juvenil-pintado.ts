import cfg from '../../data/milho-juvenil-pintado-piloto.json';
import type { EstagioDaCultura } from './crescimento';

/** Alternativa juvenil: margem compensada sem alterar apoio, estagio ou sim. */
export function geometriaDoMilhoJuvenilPintado(
  tipo: string, quantidade: number, estagio: EstagioDaCultura | null, ativo: boolean, tilePx: number,
) {
  if (!ativo || tipo !== 'corn' || !(quantidade > 0)
    || !cfg.estados.some(s => s.estado === estagio)) return null;
  const escala = tilePx / cfg.tileBase;
  return {
    largura: cfg.tamanhoLogico[0]! * escala,
    altura: cfg.tamanhoLogico[1]! * escala,
    peX: tilePx * cfg.anchor[0]!,
    peY: tilePx + (cfg.tamanho[1]! - 1 - cfg.pe) / cfg.densidade * escala,
    emPe: true,
  };
}
export function apoioDoMilhoJuvenilPintado(x: number, y: number, altura: number): readonly [number,number] {
  return [x, y - altura + (cfg.pe + 1) * altura / cfg.tamanho[1]!];
}
