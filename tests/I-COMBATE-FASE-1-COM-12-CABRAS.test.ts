// I-COMBATE-FASE-1-COM-12-CABRAS — o jogador comeca a fase 1 com 12 cabras (`militia`), cada uma num tile andavel,
// sem duas no mesmo tile.
import { describe, expect, it } from 'vitest';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { tileAndavel } from '../src/sim/pathfinding';
import { LADO_DO_JOGADOR } from '../src/sim/state';

const ID = 'fase-01-pianco';

describe('I-COMBATE-FASE-1-COM-12-CABRAS', () => {
  it('12 cabras do jogador, em tiles andaveis e distintos', () => {
    const dados = dadosDaFase(ID);
    const s = criarFase(ID, dados);
    const cabras = s.unidades.ordem.map((id) => s.unidades.porId[id]!).filter((u) => u.lado === LADO_DO_JOGADOR && u.tipo === 'militia');
    expect(cabras).toHaveLength(12);
    const tiles = cabras.map((u) => `${u.gx},${u.gy}`);
    expect(new Set(tiles).size).toBe(12);
    for (const u of cabras) expect(tileAndavel(s, { gx: u.gx, gy: u.gy }, 'livre', dados), `${u.id} em ${u.gx},${u.gy}`).toBe(true);
  });
});
