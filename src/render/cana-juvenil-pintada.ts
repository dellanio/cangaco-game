import cfg from '../../data/cana-juvenil-pintada-piloto.json';
import type { EstagioDaCultura } from './crescimento';

/** Estados adicionais so existem quando o piloto fornece a URL declarada. */
export function texturasAdicionaisDaCanaJuvenil(alternativas: Readonly<Record<string,string>>) {
  return cfg.estados.flatMap(s => {
    const chave = `recurso:grapes:${s.estado}`, url = alternativas[chave];
    return url ? [{ chave, url }] : [];
  });
}
export function arteDaCanaJuvenilPintada(
  tipo: string, quantidade: number, estagio: EstagioDaCultura | null,
  alternativas: Readonly<Record<string,string>>, existe: (chave: string) => boolean,
): { chave: string; juvenil: boolean } | null {
  if (tipo !== 'grapes' || !(quantidade > 0) || !cfg.estados.some(s => s.estado === estagio)) return null;
  const chave = `recurso:grapes:${estagio}`;
  return alternativas[chave] && existe(chave) ? { chave, juvenil: true } : null;
}
export function geometriaDaCanaJuvenilPintada(
  tipo: string, quantidade: number, estagio: EstagioDaCultura | null, ativo: boolean, tilePx: number,
) {
  if (!ativo || tipo !== 'grapes' || !(quantidade > 0) || !cfg.estados.some(s => s.estado === estagio)) return null;
  const escala = tilePx / cfg.tileBase;
  return {
    largura: cfg.tamanhoLogico[0]! * escala,
    altura: cfg.tamanhoLogico[1]! * escala,
    peX: tilePx * cfg.anchor[0]!,
    peY: tilePx + (cfg.tamanho[1]! - 1 - cfg.pe) / cfg.densidade * escala,
    emPe: true,
  };
}
export function apoioDaCanaJuvenilPintada(x: number, y: number, altura: number): readonly [number,number] {
  return [x, y - altura + (cfg.pe + 1) * altura / cfg.tamanho[1]!];
}
