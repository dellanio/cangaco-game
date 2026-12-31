// I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE (aceites 1 a 4) — a especie e a arvore seca viraram regra da sim, iguais
// as da tela; o lenhador corta o juazeiro e nunca o cacto, e no pico da seca nao escolhe o juazeiro seco.
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { especieNoTile } from '../src/sim/caatinga';
import { faseNoTick, ticksDoCiclo } from '../src/sim/clima';
import { tileDeChave } from '../src/sim/estradas';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { createInitialState } from '../src/sim/state';
import type { GameState, RecursoNoTile } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { tileColhivelAgora } from '../src/sim/recursos';
import { receitaDoTipo } from '../src/sim/producao';

import { cenarioOraculo } from './helpers/producao-cenario';
import { pausarW2, tilesDeW1 } from './helpers/mata-curta';
import { gravarEvidencia } from './helpers/evidence';
const arvoresDoMapa = (s: GameState): string[] => Object.entries(s.recursos).filter(([, r]) => r.tipo === 'tree').map(([k]) => k);
/** um tick no meio de cada fase do clima, e o pico da seca (o meio dela) */
function tickNoMeioDe(id: string): number {
  for (let t = 0; t < ticksDoCiclo(gameData); t += 10) {
    const f = faseNoTick(t, gameData);
    if (f?.id === id && f.decorrido >= f.falta) return t;
  }
  throw new Error(`sem a fase ${id}`);
}

describe('I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE', () => {
  const mapa = createInitialState(1, gameData);

  describe('aceite 3: pelo step, o lenhador e a especie', () => {
    const s0 = cenarioOraculo(gameData);
    const doW1 = tilesDeW1(s0, gameData);
    const especie = (k: string): string | null => { const { gx, gy } = tileDeChave(k); return especieNoTile(gx, gy, s0.recursos[k] as RecursoNoTile); };
    const juazeiro = doW1.find((k) => especie(k) === 'presente');
    const cacto = doW1.find((k) => especie(k) === 'mandacaru' || especie(k) === 'xique-xique' || especie(k) === 'facheiro');
    /** a mata de w1 reduzida ao juazeiro e ao cacto, no tick dado */
    function soOsDois(tick: number): GameState {
      const recursos: Record<string, RecursoNoTile> = {};
      for (const [k, r] of Object.entries(s0.recursos)) if (r.tipo !== 'tree' || !doW1.includes(k) || k === juazeiro || k === cacto) recursos[k] = r;
      return step({ ...s0, tick, recursos }, [pausarW2], gameData);
    }
    function correr(s: GameState, n: number): GameState {
      let atual = s;
      for (let i = 0; i < n; i++) atual = step(atual, [], gameData);
      return atual;
    }

    it('o cenario tem um juazeiro e um cacto ao alcance do lenhador', () => {
      expect(juazeiro).toBeDefined();
      expect(cacto).toBeDefined();
    });

    it('no inverno o lenhador corta o juazeiro e nunca o cacto', () => {
      const inicio = soOsDois(tickNoMeioDe('inverno') - 2000);
      const quantidade = (s: GameState, k: string): number => s.recursos[k]?.quantidade ?? 0;
      const fim = correr(inicio, 1500);
      expect(quantidade(fim, juazeiro!)).toBeLessThan(quantidade(inicio, juazeiro!));
      expect(quantidade(fim, cacto!)).toBe(quantidade(inicio, cacto!));
      const colheita = receitaDoTipo('woodcutters', gameData)?.colheita;
      expect(tileColhivelAgora(inicio, cacto!, colheita!, 1, gameData)).toBe(false);
    });

    it('no pico da seca o juazeiro seco nao e escolhido; no inverno, e', () => {
      const colheita = receitaDoTipo('woodcutters', gameData)!.colheita!;
      const naSeca = soOsDois(tickNoMeioDe('seca') - 1500);
      expect(tileColhivelAgora(naSeca, juazeiro!, colheita, 1, gameData)).toBe(false);
      const depois = correr(naSeca, 1500);
      expect(depois.recursos[juazeiro!]?.quantidade).toBe(naSeca.recursos[juazeiro!]?.quantidade);
      const noInverno = soOsDois(tickNoMeioDe('inverno'));
      expect(tileColhivelAgora(noInverno, juazeiro!, colheita, 1, gameData)).toBe(true);
    });
  });

  it('aceite 4: quantos tiles de arvore sao cortaveis no mapa padrao e na fase 1, no inverno e no pico da seca (evidencia)', () => {
    const colheita = receitaDoTipo('woodcutters', gameData)!.colheita!;
    const contar = (s: GameState, tick: number): { arvores: number; cortaveis: number } => {
      const ss = { ...s, tick };
      const ks = arvoresDoMapa(s);
      return { arvores: ks.length, cortaveis: ks.filter((k) => tileColhivelAgora(ss, k, colheita, 1, gameData)).length };
    };
    const fase1 = criarFase('fase-01-pianco', dadosDaFase('fase-01-pianco'));
    const medido = {
      mapaPadrao: { inverno: contar(mapa, tickNoMeioDe('inverno')), picoDaSeca: contar(mapa, tickNoMeioDe('seca')) },
      fase1: { inverno: contar(fase1, tickNoMeioDe('inverno')), picoDaSeca: contar(fase1, tickNoMeioDe('seca')) },
    };
    gravarEvidencia('I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE', medido);
    expect(medido.mapaPadrao.picoDaSeca.cortaveis).toBe(0);
    expect(medido.mapaPadrao.inverno.cortaveis).toBeGreaterThan(0);
  });
});
