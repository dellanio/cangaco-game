// K-TELA-RESPOSTA-AOS-CONTROLES (parte da simulacao): o desenho da formacao que a tela mostra antes da ordem e o que a ordem faz.
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import type { GameState } from '../src/sim/state';
import { desenhoDaMarcha } from '../src/sim/systems/grupos';
import { step } from '../src/sim/tick';
import { criarRecorte, naVila } from '../src/three/sertao/recorte';

const s0 = step(criarRecorte(7), []);
const tropa = s0.unidades.ordem.filter((id) => { const u = s0.unidades.porId[id]!; return u.lado === 0 && ['militia', 'bowman', 'knight'].includes(u.tipo); });
const campo = naVila(48, 44);
const bandoDe = (s: GameState, id: string): string => s.grupos!.lista.find((g) => g.membros.includes(id))!.id;
const linha = (id: string, t: { gx: number; gy: number }): string => `${bandoDe(s0, id)} ${String(t.gx)},${String(t.gy)}`;

describe('K-COMBATE-DESENHO-DA-MARCHA', () => {
  it('cada lugar mostrado e do bando que vai para ele, nas oito frentes e com colunas escolhidas', () => {
    for (let direcao = 0; direcao < 8; direcao += 1) for (const colunas of [undefined, 2, 4]) {
      const desenho = desenhoDaMarcha(s0, tropa, campo, direcao, colunas, gameData);
      const depois = step(s0, [{ type: 'MoveUnits', unidades: tropa, destino: campo, direcao, ...(colunas === undefined ? {} : { colunas }) }]);
      const alvos = tropa.map((id) => { const u = depois.unidades.porId[id]!; return linha(id, u.fsmData.alvoTile ?? { gx: u.gx, gy: u.gy }); });
      expect(desenho.map((t) => linha(t.id, t)).sort(), `frente ${String(direcao)}, colunas ${String(colunas)}`).toEqual(alvos.sort());
      expect(desenho.map((t) => t.id).sort()).toEqual([...tropa].sort());
    }
  });

  it('o desenho nao pergunta ao mapa: gente escondida no lugar nao muda nada, e a partida fica igual', () => {
    const antes = hashDoEstado(s0);
    const inimigo = s0.unidades.ordem.find((id) => s0.unidades.porId[id]!.lado === 1)!;
    const ocupado: GameState = { ...s0, unidades: { ...s0.unidades, porId: { ...s0.unidades.porId, [inimigo]: { ...s0.unidades.porId[inimigo]!, ...campo } } } };
    expect(desenhoDaMarcha(ocupado, tropa, campo, 2, undefined, gameData)).toEqual(desenhoDaMarcha(s0, tropa, campo, 2, undefined, gameData));
    expect(hashDoEstado(s0)).toBe(antes);
  });

  it('sem militar na lista nao ha desenho', () => {
    expect(desenhoDaMarcha(s0, [], campo, 2, undefined, gameData)).toEqual([]);
  });
});
