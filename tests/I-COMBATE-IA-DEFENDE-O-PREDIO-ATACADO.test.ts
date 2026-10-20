// I-COMBATE-IA-DEFENDE-O-PREDIO-ATACADO — quem golpeia um predio da IA vira alvo da defesa dela, mesmo longe de toda
// posicao: os membros de corpo a corpo da posicao e a sobra ociosa saem para ele. Parado longe, sem atacar, o inimigo
// nao tira ninguem do lugar; em paz, nada muda; a corrida e deterministica.
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { completarObra, createInitialState, LADO_DO_JOGADOR } from '../src/sim/state';
import { canPlace } from '../src/sim/placement';
import type { GameState, PosicaoDeDefesa, PredioCompleto, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { tileAndavel } from '../src/sim/pathfinding';
import { caixaDoPredio } from '../src/sim/footprint';
import { condicaoCheiaDoTipo } from '../src/sim/condicao';
import { distanciaEmTiles } from '../src/sim/combate';
import { salvar } from '../src/sim/save';
import { naVila } from './helpers/ancoras';

const IA = LADO_DO_JOGADOR + 1;
const RAIO = 6;

function unidade(id: string, tipo: string, lado: number, t: { gx: number; gy: number }): Unidade {
  return { lado, id, tipo, gx: t.gx, gy: t.gy, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo) };
}
function com(s: GameState, ...us: Unidade[]): GameState {
  const porId = { ...s.unidades.porId };
  const ordem = [...s.unidades.ordem];
  for (const u of us) { porId[u.id] = u; ordem.push(u.id); }
  return { ...s, unidades: { porId, ordem } };
}
function andar(s0: GameState, n: number, comandos: Parameters<typeof step>[1] = []): GameState {
  let s = step(s0, comandos, gameData);
  for (let i = 1; i < n; i += 1) s = step(s, [], gameData);
  return s;
}
const lutandoContra = (u: Unidade | undefined, alvo: string): boolean =>
  u !== undefined && (u.fsm === 'indo_lutar' || u.fsm === 'lutando') && u.fsmData.alvoUnidade === alvo;

describe('I-COMBATE-IA-DEFENDE-O-PREDIO-ATACADO', () => {
  const inicial: GameState = { ...createInitialState(1, gameData), unidades: { porId: {}, ordem: [] }, pazAteTick: 0 };
  // o armazem da IA entra montado, como fixture, no primeiro lote livre a 30 tiles da vila do jogador
  const lote = (() => {
    const aberto = { ...inicial, tiposJaConstruidos: gameData.predios.map((d) => d.id) };
    for (let r = 30; r < 60; r += 1) for (let d = -r; d <= r; d += 1) {
      const t = naVila(d, r);
      if (canPlace(aberto, 'storehouse', t.gx, t.gy, gameData).ok) return t;
    }
    throw new Error('fixture: sem lote para o armazem da IA');
  })();
  const def = gameData.predios.find((d) => d.id === 'storehouse');
  const armazem = completarObra({ id: 'arm-ia', lado: IA, tipo: 'storehouse', gx: lote.gx, gy: lote.gy, estado: 'obra', hp: def?.hp ?? 1, obra: { faltam: {}, nivelamento: 0 } }, gameData) as PredioCompleto;
  const base: GameState = { ...inicial, predios: { porId: { ...inicial.predios.porId, [armazem.id]: armazem }, ordem: [...inicial.predios.ordem, armazem.id] } };
  // a posicao de defesa longe do armazem da IA: perto da vila do jogador, num campo andavel
  const ponto = (() => {
    for (let r = 8; r < 40; r += 1) for (let d = -r; d <= r; d += 1) {
      const c = naVila(d, r);
      if (tileAndavel(base, c, 'livre', gameData)) return c;
    }
    throw new Error('fixture: sem ponto');
  })();
  // o tile andavel colado ao armazem, de onde a cabra do jogador golpeia
  const colado = (() => {
    const c = caixaDoPredio(armazem, gameData)!;
    for (let gx = c.x0 - 1; gx <= c.x1; gx += 1) for (const gy of [c.y0 - 1, c.y1]) if (tileAndavel(base, { gx, gy }, 'livre', gameData)) return { gx, gy };
    throw new Error('fixture: sem tile colado');
  })();
  const posicao: PosicaoDeDefesa = { id: 'p1', ponto: { gx: ponto.gx, gy: ponto.gy }, tipoDeGrupo: 'corpoACorpo', raio: RAIO, linha: 'frente', membros: [] };
  const defensores = Array.from({ length: 4 }, (_, i) => unidade(`ia${i + 1}`, 'militia', IA, { gx: ponto.gx - 2 + i, gy: ponto.gy + 2 }));
  /** a IA com a posicao guarnecida e parada; e, a mais, `sobra` militares fora de posicao */
  function cenario(paz: boolean): GameState {
    let s: GameState = { ...com(base, ...defensores), ia: { [IA]: { posicoes: [posicao] } } };
    s = andar(s, 200);
    return { ...s, pazAteTick: paz ? s.tick + 5000 : 0 };
  }

  it('o cenario: o armazem da IA esta muito alem do raio da posicao', () => {
    expect(distanciaEmTiles(ponto, colado)).toBeGreaterThan(RAIO * 3);
  });

  it('aceites 1 e 2: a cabra que golpeia o armazem tira a posicao e a sobra ociosa', () => {
    let s = cenario(false);
    const sobra = unidade('sobra1', 'militia', IA, { gx: ponto.gx + 6, gy: ponto.gy + 6 });
    s = com(s, sobra, unidade('cabra', 'militia', LADO_DO_JOGADOR, colado));
    s = andar(s, 30, [{ type: 'AttackBuilding', unidades: ['cabra'], predio: armazem.id }]);
    expect(s.unidades.porId['cabra']?.fsm).toBe('atacando');
    const membros = s.ia?.[IA]?.posicoes[0]?.membros ?? [];
    expect(membros.length).toBeGreaterThan(0);
    expect(membros.every((id) => lutandoContra(s.unidades.porId[id], 'cabra'))).toBe(true);
    expect(lutandoContra(s.unidades.porId['sobra1'], 'cabra')).toBe(true);
  });

  it('aceite 3: a cabra parada longe, sem atacar, nao tira ninguem do lugar', () => {
    let s = cenario(false);
    s = com(s, unidade('cabra', 'militia', LADO_DO_JOGADOR, colado));
    s = andar(s, 30);
    const membros = s.ia?.[IA]?.posicoes[0]?.membros ?? [];
    expect(membros.every((id) => s.unidades.porId[id]?.fsm === 'ocioso')).toBe(true);
  });

  it('aceite 4: em paz, o ataque ao armazem nao tira ninguem do lugar', () => {
    let s = cenario(true);
    s = com(s, unidade('cabra', 'militia', LADO_DO_JOGADOR, colado));
    s = andar(s, 30, [{ type: 'AttackBuilding', unidades: ['cabra'], predio: armazem.id }]);
    const membros = s.ia?.[IA]?.posicoes[0]?.membros ?? [];
    expect(membros.every((id) => s.unidades.porId[id]?.fsm === 'ocioso')).toBe(true);
  });

  it('aceite 5: a mesma corrida duas vezes da o mesmo estado', () => {
    const correr = (): GameState => {
      const s = com(cenario(false), unidade('cabra', 'militia', LADO_DO_JOGADOR, colado));
      return andar(s, 400, [{ type: 'AttackBuilding', unidades: ['cabra'], predio: armazem.id }]);
    };
    expect(salvar(correr())).toBe(salvar(correr()));
  });
});
