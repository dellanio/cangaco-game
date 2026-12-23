/**
 * K-OBRA-CADA-VILA-COM-SEU-OBREIRO (BUILD_PLAN.md, Fase K) — a rua e a roca tem dono, e so o obreiro do dono trabalha nelas.
 * A C7 (BUG-N1) filtrou o quadro pelo lado do PREDIO e deixou de fora a tarefa de TILE, que na epoca nao tinha lado no estado; o
 * `donoDoTile` veio depois. No KaM cada lado tem a propria lista (`src/hands/KM_HandConstructions.pas:177`).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { canPlowField } from '../src/sim/campos';
import { gameData } from '../src/sim/data';
import { reclamar, tarefasDoLaborerEmOrdem } from '../src/sim/jobs';
import { ladoDoTile } from '../src/sim/state';
import type { GameState, Tarefa, Unidade } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { doisHumanos, LADO_A, LADO_B, lugarLivre, trechoDeRua, unidadesDe } from './helpers/dois-humanos';

/** O mundo de dois lados com um obreiro ocioso de cada, na porta da propria vila. */
function comObreiros(): GameState {
  const vila = doisHumanos();
  let s: GameState = { ...vila, tiposJaConstruidos: [...new Set([...vila.tiposJaConstruidos, 'storehouse', 'schoolhouse', 'quarry', 'woodcutters', 'sawmill'])] };
  for (const lado of [LADO_A, LADO_B]) {
    const p = lugarLivre(s, 'watchtower', lado);
    const u: Unidade = { id: `obreiro-${lado}`, lado, tipo: 'laborer', gx: p.gx, gy: p.gy, fsm: 'ocioso', fsmData: {}, condicao: 9000 };
    const fora = new Set(unidadesDe(s, lado).filter((id) => s.unidades.porId[id]?.tipo === 'laborer'));
    const porId = Object.fromEntries(Object.entries(s.unidades.porId).filter(([id]) => !fora.has(id)));
    s = { ...s, unidades: { porId: { ...porId, [u.id]: u }, ordem: [...s.unidades.ordem.filter((id) => !fora.has(id)), u.id] } };
  }
  return s;
}
function roca(s: GameState, lado: number): { gx: number; gy: number }[] {
  const c = lugarLivre(s, 'farm', lado);
  for (let dy = 0; dy < 20; dy += 1) for (let dx = -10; dx < 10; dx += 1) {
    const t = [{ gx: c.gx + dx, gy: c.gy + dy }];
    if (canPlowField(s, 'corn', t, gameData).ok) return t;
  }
  throw new Error('sem chao para a roca');
}
const deTile = (s: GameState): (Tarefa & { destinoTile: { gx: number; gy: number } })[] =>
  s.jobs.tarefas.ordem.map((id) => s.jobs.tarefas.porId[id]).filter((t): t is Tarefa & { destinoTile: { gx: number; gy: number } } => t !== undefined && (t.tipo === 'assentar-estrada' || t.tipo === 'arar'));

describe('K-OBRA-CADA-VILA-COM-SEU-OBREIRO', () => {
  it.each([[LADO_A, LADO_B], [LADO_B, LADO_A]])('a roca do lado %i nao e do obreiro do lado %i, nem quando ele esta mais perto', (dono, outro) => {
    const cedo = comObreiros();
    const tiles = roca(cedo, dono);
    // a roca e marcada sem obreiro nenhum no mundo: a tarefa chega aberta a pergunta. O alheio nasce ao lado dela; o dono, na vila
    const sem = { ...cedo, unidades: { ...cedo.unidades, ordem: cedo.unidades.ordem.filter((id) => !id.startsWith('obreiro-')) } };
    let s = step(sem, [{ type: 'PlowField', recurso: 'corn', tiles, lado: dono }], gameData);
    const perto = { ...cedo.unidades.porId[`obreiro-${outro}`] as Unidade, gx: tiles[0]?.gx ?? 0, gy: (tiles[0]?.gy ?? 0) + 1 };
    const meu = cedo.unidades.porId[`obreiro-${dono}`] as Unidade;
    s = { ...s, unidades: { ordem: [perto.id, meu.id, ...s.unidades.ordem], porId: { ...s.unidades.porId, [perto.id]: perto, [meu.id]: meu } } };
    const [t] = deTile(s);
    if (t === undefined) throw new Error('fixture: a roca nao virou tarefa');
    expect(t.estado).toBe('aberta');
    expect(ladoDoTile(s, `${t.destinoTile.gx},${t.destinoTile.gy}`)).toBe(dono);
    expect(reclamar(s, t.id, perto.id, gameData)).toEqual({ ok: false, motivo: 'unidade-invalida' });
    expect(tarefasDoLaborerEmOrdem(s, perto.id, gameData)).toEqual([]);
    expect(tarefasDoLaborerEmOrdem(s, meu.id, gameData).map((x) => x.id)).toEqual([t.id]);
    for (let i = 0; i < 900 && deTile(s).length > 0; i += 1) {
      s = step(s, [], gameData);
      for (const x of deTile(s)) if (x.reclamadaPor !== null) expect(s.unidades.porId[x.reclamadaPor]?.lado, `passo ${s.tick}`).toBe(dono);
    }
    expect(deTile(s), 'o dono arou a propria roca').toEqual([]);
  });

  it.each([[LADO_A, LADO_B], [LADO_B, LADO_A]])('a rua do lado %i nao chama o obreiro do lado %i', (dono, outro) => {
    let s = comObreiros();
    s = step(s, [{ type: 'PlaceRoad', tiles: trechoDeRua(s, dono), lado: dono }], gameData);
    let viu = 0;
    for (let i = 0; i < 900 && deTile(s).length > 0; i += 1) {
      s = step(s, [], gameData);
      for (const x of deTile(s)) if (x.reclamadaPor !== null) { viu += 1; expect(s.unidades.porId[x.reclamadaPor]?.lado, `passo ${s.tick}`).toBe(dono); }
      expect(s.unidades.porId[`obreiro-${outro}`]?.fsm).toBe('ocioso');
    }
    expect(viu).toBeGreaterThan(0);
    expect(deTile(s), 'o dono assentou a propria rua').toEqual([]);
  });

  describe('na fase 1, com a primeira rua do jogador', () => {
    let fase: typeof import('../src/sim/fase');
    let passo: typeof step;
    let dados: typeof gameData;
    beforeAll(async () => {
      vi.resetModules();
      fase = await import('../src/sim/fase');
      ({ step: passo } = await import('../src/sim/tick'));
      const { rawGameData } = await import('../src/sim/data');
      dados = fase.dadosDaFase('fase-01-pianco', rawGameData);
    });
    it('os obreiros inimigos ficam na vila deles', () => {
      let s = fase.criarFase('fase-01-pianco', dados);
      const deles = s.unidades.ordem.filter((id) => { const u = s.unidades.porId[id]; return u?.lado !== LADO_A && u?.tipo === 'laborer'; });
      expect(deles.length).toBeGreaterThan(0);
      const casa = new Map(deles.map((id) => [id, s.unidades.porId[id] as Unidade]));
      s = passo(s, [{ type: 'PlaceRoad', tiles: [23, 22, 21, 20].map((gx) => ({ gx, gy: 23 })) }], dados);
      for (let i = 0; i < 300; i += 1) s = passo(s, [], dados);
      for (const id of deles) { const u = s.unidades.porId[id]; const c = casa.get(id) as Unidade; expect(Math.max(Math.abs((u?.gx ?? 0) - c.gx), Math.abs((u?.gy ?? 0) - c.gy)), id).toBeLessThan(20); }
    });
  });
});
