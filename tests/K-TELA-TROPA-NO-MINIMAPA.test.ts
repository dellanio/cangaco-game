// K-TELA-TROPA-NO-MINIMAPA — quem o minimapa pinta: os do lado sempre, os outros so a vista, ninguem de dentro de casa.
// O desenho de fato e o clique ficam no roteiro da mesa (`tools/sertao/mesa-que-abre.mjs`).
import { describe, expect, it } from 'vitest';
import { corDoBando } from '../src/render/cor-do-bando';
import { inimigosForaDaVista } from '../src/render/nevoa';
import { ladoDoPonto, unidadesNoMinimapa } from '../src/render/minimapa';
import { unidadesInvisiveis } from '../src/render/visibilidade';
import { criarEscaramuca } from '../src/sim/cenario';
import { gameData } from '../src/sim/data';
import { LADO_DA_IA, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState } from '../src/sim/state';
import { comOlheiro } from './helpers/vista';

const s0 = criarEscaramuca(gameData.economia.estadoInicial.semente);
const armazemDaIA = s0.predios.ordem.map((id) => s0.predios.porId[id]).find((p) => p?.lado === LADO_DA_IA && p.tipo === 'storehouse');
if (armazemDaIA === undefined) throw new Error('fixture: o armazem da IA');
const doLado = (s: GameState, lado: number): number => s.unidades.ordem.filter((id) => s.unidades.porId[id]?.lado === lado).length;

describe('K-TELA-TROPA-NO-MINIMAPA', () => {
  it('no comeco so ha os do lado local, na celula e na cor deles', () => {
    const pontos = unidadesNoMinimapa(s0, LADO_DO_JOGADOR);
    const fora = unidadesInvisiveis(s0);
    const nossos = s0.unidades.ordem.map((id) => s0.unidades.porId[id]!).filter((u) => u.lado === LADO_DO_JOGADOR && !fora.has(u.id));
    expect(nossos.length).toBeGreaterThan(0);
    expect(pontos).toEqual(nossos.map((u) => ({ gx: u.gx, gy: u.gy, cor: corDoBando(LADO_DO_JOGADOR) })));
  });

  it('o inimigo entra so enquanto esta a vista, e cada lado ve o seu', () => {
    const s = comOlheiro(s0, armazemDaIA);
    const escondidos = inimigosForaDaVista(s);
    const vistos = doLado(s, LADO_DA_IA) - escondidos.size;
    const pintados = unidadesNoMinimapa(s, LADO_DO_JOGADOR).filter((p) => p.cor === corDoBando(LADO_DA_IA));
    const deCasa = [...unidadesInvisiveis(s)].filter((id) => s.unidades.porId[id]?.lado === LADO_DA_IA && !escondidos.has(id)).length;
    expect(vistos).toBeGreaterThan(0);
    expect(pintados.length).toBe(vistos - deCasa);
    // a partida de um so nao guarda a nevoa da IA: com a dela, o lado local passa a ser ela, e nos e que sumimos
    const nadaVisto: GameState = { ...s0, descoberto: { ...s0.descoberto, [String(LADO_DA_IA)]: s0.descoberto![String(LADO_DO_JOGADOR)]!.map(() => 0) } };
    const dela = unidadesNoMinimapa(nadaVisto, LADO_DA_IA);
    expect(dela.length).toBeGreaterThan(0);
    expect(dela.every((p) => p.cor === corDoBando(LADO_DA_IA))).toBe(true);
  });

  it('quem esta dentro de casa nao aparece', () => {
    const casa = s0.predios.ordem.map((id) => s0.predios.porId[id]).find((p) => p?.lado === LADO_DO_JOGADOR && p.estado === 'completo');
    const nosso = s0.unidades.ordem.map((id) => s0.unidades.porId[id]).find((u) => u?.lado === LADO_DO_JOGADOR);
    if (casa === undefined || nosso === undefined) throw new Error('fixture: casa e gente do jogador');
    const comendo: GameState = { ...s0, unidades: { ...s0.unidades, porId: { ...s0.unidades.porId, [nosso.id]: { ...nosso, fsm: 'comendo' } } } };
    expect(unidadesNoMinimapa(comendo, LADO_DO_JOGADOR).length).toBe(unidadesNoMinimapa(s0, LADO_DO_JOGADOR).length - 1);
  });

  it('o ponto nunca fica menor que dois de tela', () => {
    for (const px of [0.4, 1, 1.8, 2.4, 3.7]) expect(ladoDoPonto(px)).toBeGreaterThanOrEqual(Math.max(2, px));
  });
});
