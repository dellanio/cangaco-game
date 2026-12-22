/**
 * K-COMBATE-GOLPE-NA-OBRA-FICA (BUILD_PLAN.md, bloco B7) — o golpe em obra nao se desfaz com o martelo.
 *
 * KaM: o esforco da obra e o dano sao duas contas (`src/houses/KM_Houses.pas:1173-1176`, `:1251`, `:1296-1325`).
 * A cena: tres obreiros nossos martelam uma obra a que falta uma pedra, e tres soldados do outro lado golpeiam a mesma obra.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { createInitialState, LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, PredioEmObra, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { canPlace } from '../src/sim/placement';
import { caixaDoPredio } from '../src/sim/footprint';
import { tileAndavel } from '../src/sim/pathfinding';
import { condicaoCheiaDoTipo } from '../src/sim/condicao';
import { alvoDeNivelamento, custoDoPredio, esforcoDaObra, hpTotalDoTipo, tetoDeHp } from '../src/sim/obra';
import { carregar, salvar } from '../src/sim/save';
import { naVila } from './helpers/ancoras';
import { gravarEvidencia } from './helpers/evidence';

const TIPO = 'woodcutters';
const INIMIGO = LADO_DO_JOGADOR + 1;
const { danoCorpoACorpo: DANO, ticksCadencia: CADENCIA } = gameData.combate.ataqueAPredio;
const DEF = gameData.predios.find((p) => p.id === TIPO);

function lugar(s: GameState): { gx: number; gy: number } {
  for (let r = 4; r < 30; r += 1) {
    for (let d = -r; d <= r; d += 1) {
      const p = naVila(d, r);
      if (canPlace(s, TIPO, p.gx, p.gy, gameData).ok) return p;
    }
  }
  throw new Error('fixture: nenhum lugar livre');
}

/** A obra nivelada, com o material todo entregue menos `falta` pedras, os obreiros e os soldados do outro lado. */
function cena(falta: number, obreiros: number, soldados: number, hp = 100): GameState {
  const s = createInitialState(1);
  const { gx, gy } = lugar(s);
  const obra: PredioEmObra = {
    lado: LADO_DO_JOGADOR, id: 'canteiro', tipo: TIPO, gx, gy, estado: 'obra', hp,
    obra: { faltam: { timber: 0, stone: falta }, nivelamento: alvoDeNivelamento(TIPO, gameData) },
  };
  const comObra: GameState = { ...s, predios: { porId: { ...s.predios.porId, canteiro: obra }, ordem: [...s.predios.ordem, 'canteiro'] } };
  const c = caixaDoPredio(obra, gameData);
  if (c === null) throw new Error('fixture: obra sem caixa');
  const porId: Record<string, Unidade> = {};
  const ordem: string[] = [];
  const nascer = (tipo: string, lado: number, quantos: number, gyDe: number): void => {
    let n = 0;
    for (let x = c.x0 - 4; x < c.x1 + 4 && n < quantos; x += 1) {
      if (!tileAndavel(comObra, { gx: x, gy: gyDe }, 'livre', gameData)) continue;
      const id = `${tipo}${n++}`;
      porId[id] = { id, lado, tipo, gx: x, gy: gyDe, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, gameData) };
      ordem.push(id);
    }
    if (n < quantos) throw new Error(`fixture: so coube ${n} ${tipo}`);
  };
  nascer('laborer', LADO_DO_JOGADOR, obreiros, c.y1 + 2);
  nascer('militia', INIMIGO, soldados, c.y1 + 4);
  return { ...comObra, unidades: { porId, ordem } };
}

const soldadosDe = (s: GameState): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]?.lado === INIMIGO);
const atacar = (s: GameState): GameState => step(s, [{ type: 'AttackBuilding', unidades: soldadosDe(s), predio: 'canteiro', lado: INIMIGO }], gameData);
const canteiro = (s: GameState): PredioEmObra | null => {
  const p = s.predios.porId['canteiro'];
  return p?.estado === 'obra' ? p : null;
};

describe('K-COMBATE-GOLPE-NA-OBRA-FICA — o golpe em obra fica', () => {
  it('(1) sem golpe, a obra nao ganha campo nenhum e acaba com a vida inteira', () => {
    let s = cena(0, 3, 0);
    for (let t = 0; t < 4000 && canteiro(s) !== null; t += 1) {
      expect(canteiro(s)?.obra).not.toHaveProperty('ferida');
      s = step(s, [], gameData);
    }
    expect(s.predios.porId['canteiro']).toMatchObject({ estado: 'completo', hp: hpTotalDoTipo(TIPO, gameData) });
  });

  it('(2) a obra ferida acaba com o material dela, e fica pronta com a vida que sobrou', () => {
    let s = atacar(cena(0, 3, 3));
    while ((canteiro(s)?.obra.ferida ?? 0) < 10) s = step(s, [], gameData);
    // os soldados somem: daqui para a frente, so o martelo
    s = { ...s, unidades: { porId: Object.fromEntries(Object.entries(s.unidades.porId).filter(([, u]) => u.lado !== INIMIGO)), ordem: s.unidades.ordem.filter((id) => s.unidades.porId[id]?.lado !== INIMIGO) } };
    const ferida = canteiro(s)?.obra.ferida ?? 0;
    for (let t = 0; t < 4000 && canteiro(s) !== null; t += 1) s = step(s, [], gameData);
    expect(s.predios.porId['canteiro']).toMatchObject({ estado: 'completo', hp: hpTotalDoTipo(TIPO, gameData) - ferida });
  });

  it('(3) com obreiros martelando, a obra golpeada cai, e a vida posta nunca passa do material menos o perdido', () => {
    let s = atacar(cena(1, 3, 3));
    const teto = tetoDeHp(canteiro(s) as PredioEmObra, gameData);
    // tres homens tiram DANO por cadencia: o material inteiro, golpe a golpe, mais a chegada
    const prazo = Math.ceil(teto / DANO / 3) * CADENCIA + 200;
    let golpes = 0;
    let martelou = false;
    let antes = canteiro(s)?.hp ?? 0;
    for (let t = 0; t < prazo && s.predios.porId['canteiro'] !== undefined; t += 1) {
      const p = canteiro(s);
      if (p !== null) {
        expect(esforcoDaObra(p)).toBeLessThanOrEqual(teto);
        martelou ||= p.hp > antes;
        antes = p.hp;
      }
      s = step(s, [], gameData);
      golpes += s.events.filter((e) => e.type === 'building-attacked').length;
    }
    expect(martelou).toBe(true);
    expect(s.predios.porId['canteiro'], `a obra segue de pe depois de ${golpes} golpes`).toBeUndefined();
    gravarEvidencia('K-COMBATE-GOLPE-NA-OBRA-FICA', { tipo: TIPO, custo: DEF === undefined ? null : custoDoPredio(DEF), teto, golpes, tickDaQueda: s.tick });
  });

  it('(4) a obra ferida atravessa salvar e carregar, e a mesma corrida da o mesmo estado', () => {
    const correr = (): GameState => { let s = atacar(cena(1, 3, 3)); for (let t = 0; t < 200; t += 1) s = step(s, [], gameData); return s; };
    const s = correr();
    expect(canteiro(s)?.obra.ferida ?? 0).toBeGreaterThan(0);
    expect(salvar(correr(), gameData)).toBe(salvar(s, gameData));
    expect(canteiro(carregar(salvar(s, gameData), gameData))?.obra).toEqual(canteiro(s)?.obra);
  });
});
