/**
 * K-IA-ATAQUE-EM-FORMACAO, aceite 3 — as tres dificuldades partem da mesma situacao e atacam a mesma vila parada. O resultado
 * de cada uma vai para `test-output/`; a forca cresce do facil ao dificil.
 */
import { describe, expect, it } from 'vitest';
import { criarEscaramuca } from '../src/sim/cenario';
import { classeDaUnidade } from '../src/sim/condicao';
import { gameData } from '../src/sim/data';
import { LADO_DA_IA, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { gravarEvidencia } from './helpers/evidence';

const NIVEIS = ['facil', 'normal', 'dificil'] as const;
/** A marcha entre as vilas e a luta inteira. */
const TICKS = 4000;

const militares = (s: GameState, lado: number): number => s.unidades.ordem
  .filter((id) => { const u = s.unidades.porId[id]; return u !== undefined && u.lado === lado && classeDaUnidade(u.tipo, gameData) === 'militar'; }).length;
const vidaDosPredios = (s: GameState): number => s.predios.ordem.reduce((t, id) => t + (s.predios.porId[id]?.lado === LADO_DO_JOGADOR ? s.predios.porId[id]?.hp ?? 0 : 0), 0);
const prediosDe = (s: GameState): number => s.predios.ordem.filter((id) => s.predios.porId[id]?.lado === LADO_DO_JOGADOR).length;

/** A vila do jogador sem tropa: mede-se o ataque, e nao a sorte da defesa. */
function atacada(nivel: string): Record<string, number | null> {
  const s0 = criarEscaramuca(gameData.economia.estadoInicial.semente, gameData, { nivel, pazMinBase: 0 });
  const defensores = militares(s0, LADO_DO_JOGADOR);
  const inimigos = militares(s0, LADO_DA_IA);
  let s = s0;
  let contato: number | null = null;
  for (let i = 0; i < TICKS; i += 1) {
    s = step(s, [], gameData);
    if (contato === null && (militares(s, LADO_DO_JOGADOR) < defensores || vidaDosPredios(s) < vidaDosPredios(s0))) contato = s.tick;
  }
  return {
    atacantes: gameData.combate.niveisDaIA[nivel]?.atacantes ?? 0, contato,
    baixasDoJogador: defensores - militares(s, LADO_DO_JOGADOR), baixasDaIA: inimigos - militares(s, LADO_DA_IA),
    vidaDePredioPerdida: vidaDosPredios(s0) - vidaDosPredios(s), prediosCaidos: prediosDe(s0) - prediosDe(s),
  };
}

describe('K-IA-ATAQUE-EM-FORMACAO — as tres dificuldades', () => {
  it('a forca cresce do facil ao dificil', { timeout: 240_000 }, () => {
    const tabela = Object.fromEntries(NIVEIS.map((n) => [n, atacada(n)]));
    gravarEvidencia('K-IA-DIFICULDADES-LADO-A-LADO', { ticks: TICKS, tabela });
    const dano = NIVEIS.map((n) => (tabela[n]?.baixasDoJogador ?? 0) + (tabela[n]?.vidaDePredioPerdida ?? 0));
    expect(dano[1]).toBeGreaterThanOrEqual(dano[0] as number);
    expect(dano[2]).toBeGreaterThan(dano[0] as number);
    expect(tabela['dificil']?.atacantes).toBeGreaterThan(tabela['normal']?.atacantes as number);
    expect(tabela['normal']?.atacantes).toBeGreaterThan(tabela['facil']?.atacantes as number);
  });
});
