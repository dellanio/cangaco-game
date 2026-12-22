import { centroDaVilaInicial } from '../render/mapa';
import type { GameData } from '../sim/data';
import { centroDaVila } from '../sim/selectors';
import type { GameState } from '../sim/state';

/**
 * MIG-THREE-SALA-EM-REDE — o tile em que a tela abre. Em rede, a vila do lado desta maquina: o spawn do dado e a vila do
 * lado 0, que para os outros jogadores esta sob a nevoa (tela preta). No solo, o spawn do dado, como sempre.
 */
export function centroInicialDaTela(estado: GameState, dados: GameData, lado: number, emRede: boolean): { gx: number; gy: number } {
  if (!emRede) return { gx: centroDaVilaInicial.gx, gy: centroDaVilaInicial.gy };
  const { gx, gy } = centroDaVila(estado, dados, lado);
  return { gx, gy };
}
