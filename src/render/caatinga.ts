import type { FaseDoClima } from '../sim/clima';
import { degrauDaSecagem, especiesDoTipo, origemDoSorteio, secoNoDegrau } from '../sim/caatinga';

/** A secagem da arvore. Era `data/caatinga-visual.json`, so da tela; desde a I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE
 *  e regra de jogo (o lenhador nao corta a arvore seca) e mora em `data/resources.json: tipos.tree.especies.secagem`. */
const secagem = especiesDoTipo('tree')?.secagem ?? { degraus: 1, semente: 0 };
export const configDaCaatinga = secagem;
const origem = origemDoSorteio('tree');

/** Quantizacao de tela: nao usa relogio real e nao muda o GameState. */
export function degrauDaCaatinga(fase: FaseDoClima | null): number {
  return degrauDaSecagem(fase, secagem);
}

/** A ordem de cada tile e fixa em ambos os sentidos da transicao (a mesma regra da sim). */
export function vegetacaoSeca(gx: number, gy: number, degrau: number): boolean {
  return secoNoDegrau(gx - origem.gx, gy - origem.gy, degrau, secagem);
}

/** Sem PNG sazonal carregado, conserva o normal. */
export function texturaDaCaatinga(
  normal: string, gx: number, gy: number, degrau: number, carregada: (chave: string) => boolean,
): string {
  if (!vegetacaoSeca(gx, gy, degrau)) return normal;
  const [tipo, id, ...partes] = normal.split(':');
  const estado = partes.join(':');
  const seca = `${tipo}:${id}:${estado === 'presente' ? 'seca' : `seca:${estado}`}`;
  return carregada(seca) ? seca : normal;
}
