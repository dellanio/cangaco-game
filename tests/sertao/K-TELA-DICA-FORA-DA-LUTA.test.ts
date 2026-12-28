// K-TELA-DICA-FORA-DA-LUTA — a parte pura: quando a dica se resolve sozinha, quando ela se recolhe, e o minimapa que enche a moldura.
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { condicaoCheiaDoTipo } from '../../src/sim/condicao';
import { ID_DA_ESCOLA } from '../../src/sim/state';
import type { GameState, Predio } from '../../src/sim/state';
import { estadoNovo } from '../../src/escolha-da-partida';
import { DICAS, dicaRecolhida, dicaResolvida, gatilhoDaDica } from '../../src/ui/dicas';
import { comRua, predioDoTipo } from '../helpers/vila-da-fase-i';

const s0 = estadoNovo({ modo: 'livre' });

describe('K-TELA-DICA-FORA-DA-LUTA', () => {
  it('a dica da casa parada acaba com a causa', () => {
    const escola = predioDoTipo(s0, ID_DA_ESCOLA) as Predio;
    const parada: GameState = { ...s0, treino: { [escola.id]: [{ id: 'f900', unidade: 'woodcutter', estado: 'aguardando' }] } };
    expect(gatilhoDaDica('sem-estrada', parada, gameData)).not.toBeNull();
    expect(dicaResolvida('sem-estrada', parada, gameData)).toBe(false);
    expect(dicaResolvida('sem-estrada', comRua(parada, escola, 'estradas'), gameData)).toBe(true);
  });

  it('a da fome acaba quando todos comeram', () => {
    const id = s0.unidades.ordem.find((k) => s0.unidades.porId[k]!.lado === 0)!;
    const u = s0.unidades.porId[id]!;
    const com = (condicao: number): GameState => ({ ...s0, unidades: { ...s0.unidades, porId: { ...s0.unidades.porId, [id]: { ...u, condicao } } } });
    expect(dicaResolvida('fome', com(1), gameData)).toBe(false);
    expect(dicaResolvida('fome', com(condicaoCheiaDoTipo(u.tipo, gameData)), gameData)).toBe(true);
  });

  it('as que contam o que ja aconteceu ficam ate o "Entendi"', () => {
    for (const id of DICAS.filter((d) => !['fome', 'sem-estrada', 'sem-trabalhador'].includes(d))) expect(dicaResolvida(id, s0, gameData), id).toBe(false);
  });

  it('com tropa na mao ela se recolhe; aberta a mao, fica aberta', () => {
    expect([[false, false], [true, false], [true, true], [false, true]].map(([tropa, aMao]) => dicaRecolhida(tropa!, aMao!))).toEqual([false, true, false, false]);
  });
});
