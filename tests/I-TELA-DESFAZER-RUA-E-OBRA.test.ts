// I-TELA-DESFAZER-RUA-E-OBRA (aceite 1) — os tiles do arrasto do Desfazer dao as obras do jogador que eles tocam, cada
// uma uma vez, na ordem de `predios.ordem`; predio completo, obra da IA e obra fora do arrasto ficam de fora.
import { describe, expect, it } from 'vitest';
import { obrasNoArrasto } from '../src/ui/desfazer';
import { gameData } from '../src/sim/data';
import { caixaDoPredio } from '../src/sim/footprint';
import type { GameState, Predio } from '../src/sim/state';

function predio(id: string, lado: number, estado: 'obra' | 'completo', gx: number, gy: number): Predio {
  return { id, lado, tipo: 'quarry', gx, gy, estado, hp: 0 } as unknown as Predio;
}

function estadoCom(lista: Predio[]): GameState {
  return { predios: { porId: Object.fromEntries(lista.map((p) => [p.id, p])), ordem: lista.map((p) => p.id) } } as unknown as GameState;
}

describe('I-TELA-DESFAZER-RUA-E-OBRA', () => {
  const lista = [
    predio('p-obra-b', 0, 'obra', 20, 10),
    predio('p-obra-a', 0, 'obra', 10, 10),
    predio('p-pronto', 0, 'completo', 30, 10),
    predio('p-da-ia', 1, 'obra', 40, 10),
    predio('p-longe', 0, 'obra', 10, 40),
  ];
  const estado = estadoCom(lista);
  const caixa = (id: string) => caixaDoPredio(estado.predios.porId[id]!, gameData)!;
  const dentro = (id: string) => ({ gx: caixa(id).x0, gy: caixa(id).y0 });
  const outroDentro = (id: string) => ({ gx: caixa(id).x1 - 1, gy: caixa(id).y1 - 1 });

  it('so as obras do jogador tocadas, cada uma uma vez, na ordem do estado', () => {
    const tiles = [dentro('p-obra-a'), outroDentro('p-obra-a'), dentro('p-obra-b'), dentro('p-pronto'), dentro('p-da-ia')];
    expect(obrasNoArrasto(estado, tiles, gameData)).toEqual(['p-obra-b', 'p-obra-a']);
  });

  it('um arrasto que nao toca nenhum footprint nao da nada', () => {
    expect(obrasNoArrasto(estado, [{ gx: 0, gy: 0 }, { gx: 1, gy: 0 }], gameData)).toEqual([]);
  });

  it('o tile logo fora do footprint (a porta, ao sul) nao conta', () => {
    const c = caixa('p-longe');
    expect(obrasNoArrasto(estado, [{ gx: c.x0, gy: c.y1 }], gameData)).toEqual([]);
  });
});
