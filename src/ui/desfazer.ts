// I-TELA-DESFAZER-RUA-E-OBRA — o Desfazer apaga rua e tambem obra que ainda nao terminou. A regra mora em `ui/`, e nao
// em `input/colocar.ts`, porque le o GameState (`input/` nao importa `sim/state`, F06/F07).
import type { GameData } from '../sim/data/types';
import type { GameState } from '../sim/state';
import { LADO_DO_JOGADOR } from '../sim/state';
import { caixaDoPredio } from '../sim/footprint';

/**
 * As obras do jogador que o arrasto do Desfazer toca: o footprint de cada uma tem ao menos um tile do arrasto. Cada
 * obra uma vez, na ordem de `predios.ordem`. Predio completo fica de fora (sai pelo Demolir do painel), e obra da IA
 * tambem.
 */
export function obrasNoArrasto(
  estado: GameState, tiles: readonly { readonly gx: number; readonly gy: number }[], dados: GameData, lado: number = LADO_DO_JOGADOR,
): string[] {
  const obras: string[] = [];
  for (const id of estado.predios.ordem) {
    const predio = estado.predios.porId[id];
    if (predio === undefined || predio.estado !== 'obra' || predio.lado !== lado) continue;
    const caixa = caixaDoPredio(predio, dados);
    if (caixa === null) continue;
    if (tiles.some((t) => t.gx >= caixa.x0 && t.gx < caixa.x1 && t.gy >= caixa.y0 && t.gy < caixa.y1)) obras.push(id);
  }
  return obras;
}
