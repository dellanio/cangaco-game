// I-PRODUCAO-LENHADOR-NAO-PLANTA-NA-VILA (aceites 1 e 2) — o chao limpo recusa todo tile a `raioDaVilaTiles` ou menos do
// centro de um armazem do lado; e, pelo step, nenhuma muda nasce dentro desse raio.
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import type { ChaoLimpoDoPlantio } from '../src/sim/data/types';
import { chaoLimpoParaPlantio, tilesDeColheita } from '../src/sim/recursos';
import { caixaDoPredio } from '../src/sim/footprint';
import { chaveDeTile, tileDeChave } from '../src/sim/estradas';
import { receitaDoTipo } from '../src/sim/producao';
import { step } from '../src/sim/tick';
import { ID_DO_ARMAZEM, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, PredioCompleto, RecursoNoTile } from '../src/sim/state';
import { cenarioOraculo, comEspacoNaSaida } from './helpers/producao-cenario';
import { pausarW2 } from './helpers/mata-curta';
import { gravarEvidencia } from './helpers/evidence';

const chao = gameData.recursos.tipos.tree!.reposicao!.chaoLimpo as ChaoLimpoDoPlantio;
const colheita = receitaDoTipo('woodcutters', gameData)!.colheita!;
const centros = (s: GameState): { cx: number; cy: number }[] => s.predios.ordem.map((id) => s.predios.porId[id]!)
  .filter((p) => p.tipo === ID_DO_ARMAZEM && p.lado === LADO_DO_JOGADOR)
  .map((p) => { const c = caixaDoPredio(p, gameData)!; return { cx: (c.x0 + c.x1 - 1) / 2, cy: (c.y0 + c.y1 - 1) / 2 }; });
const naVila = (s: GameState, k: string): boolean => {
  const { gx, gy } = tileDeChave(k);
  return centros(s).some(({ cx, cy }) => (gx - cx) ** 2 + (gy - cy) ** 2 <= chao.raioDaVilaTiles ** 2);
};

describe('I-PRODUCAO-LENHADOR-NAO-PLANTA-NA-VILA', () => {
  it('aceite 1: dentro do raio de um armazem do lado nada e chao limpo; logo fora, o resto decide', () => {
    const s = cenarioOraculo(gameData);
    expect(centros(s).length).toBeGreaterThan(0);
    let dentro = 0, foraLimpo = 0;
    for (let gy = 0; gy < 128; gy++) for (let gx = 0; gx < 128; gx++) {
      const k = chaveDeTile({ gx, gy });
      if (naVila(s, k)) { dentro += 1; expect(chaoLimpoParaPlantio(s, k, chao, LADO_DO_JOGADOR, gameData), k).toBe(false); }
      else if (chaoLimpoParaPlantio(s, k, chao, LADO_DO_JOGADOR, gameData)) foraLimpo += 1;
    }
    expect(dentro).toBeGreaterThan(200);
    expect(foraLimpo).toBeGreaterThan(0);
  });

  it('aceite 2: pelo step, nenhuma muda nasce dentro do raio de um armazem', () => {
    const s0 = cenarioOraculo(gameData);
    const w1 = s0.predios.porId.w1 as PredioCompleto;
    const doW1 = new Set(tilesDeColheita(s0, w1, colheita, gameData));
    const recursos: Record<string, RecursoNoTile> = {};
    for (const [k, r] of Object.entries(s0.recursos)) if (!(r.tipo === 'tree' && doW1.has(k))) recursos[k] = r;
    let s = step({ ...s0, recursos }, [pausarW2], gameData);
    const plantados: string[] = [];
    for (let t = 0; t < 12_000; t++) {
      const antes = s;
      s = comEspacoNaSaida(step(s, [], gameData), 'w1');
      for (const [k, r] of Object.entries(s.recursos)) {
        if (r.tipo === 'tree' && r.semeadoEm !== undefined && antes.recursos[k]?.semeadoEm !== r.semeadoEm) plantados.push(k);
      }
    }
    expect(plantados.length).toBeGreaterThan(3);
    expect(plantados.filter((k) => naVila(s, k))).toEqual([]);
    gravarEvidencia('I-PRODUCAO-LENHADOR-NAO-PLANTA-NA-VILA', { plantados, raio: chao.raioDaVilaTiles });
  }, 120_000);
});
