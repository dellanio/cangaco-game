/**
 * K-OBRA-POSTO-ONDE-SE-CHEGA (BUILD_PLAN.md) — o obreiro so escolhe posto aonde consegue chegar: um bolso entre arvores na volta da
 * obra nao a trava, e a volta toda fechada devolve o trabalho a porta.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { alcancavelAPe } from '../src/sim/alcance';
import { chaveDeTile, tilesDaPorta } from '../src/sim/estradas';
import type { TileDeGrid } from '../src/sim/estradas';
import { caixaDoPredio } from '../src/sim/footprint';
import { postoLivreDaObra, postosDaObra } from '../src/sim/jobs';
import type { GameState, PredioEmObra } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { naVila } from './helpers/ancoras';
import { gravarEvidencia } from './helpers/evidence';
import { armazemDoCenario, comEstradas, comObra, inicial, laborersDoCenario } from './helpers/jobs-cenario';
import { violacoesDaColisao, violacoesDeInvariantes } from './helpers/jobs-invariantes';
import { violacoesDaFsmDoLaborer } from './helpers/laborer-invariantes';

const evidencia: Record<string, unknown> = {};
afterAll(() => gravarEvidencia('K-OBRA-POSTO-ONDE-SE-CHEGA', evidencia));

const ID = 'obra-a';
const obraDe = (e: GameState): PredioEmObra => e.predios.porId[ID] as PredioEmObra;
const comArvores = (e: GameState, tiles: readonly TileDeGrid[]): GameState => ({
  ...e, recursos: { ...e.recursos, ...Object.fromEntries(tiles.map((t) => [chaveDeTile(t), { tipo: 'tree', quantidade: 4 }])) },
});
/** O anel de `folga` tiles em volta da obra. */
function anel(e: GameState, folga: number): TileDeGrid[] {
  const c = caixaDoPredio(obraDe(e), gameData);
  if (c === null) throw new Error('fixture: obra sem caixa');
  const r: TileDeGrid[] = [];
  for (let gy = c.y0 - folga; gy < c.y1 + folga; gy++) {
    for (let gx = c.x0 - folga; gx < c.x1 + folga; gx++) if (gx === c.x0 - folga || gx === c.x1 + folga - 1 || gy === c.y0 - folga || gy === c.y1 + folga - 1) r.push({ gx, gy });
  }
  return r;
}
/** Uma obra do zero, limpa em volta, com rua da porta dela ate a do armazem. */
function comAObra(): GameState {
  const base = comObra(inicial, ID, { ...naVila(-3, 4), faltam: { timber: 3, stone: 2 }, nivelamento: 0 });
  const perto = new Set([...anel(base, 1), ...anel(base, 2)].map(chaveDeTile));
  const e: GameState = { ...base, recursos: Object.fromEntries(Object.entries(base.recursos).filter(([k]) => !perto.has(k))) };
  const ate = tilesDaPorta(armazemDoCenario(e)).at(-1);
  if (ate === undefined) throw new Error('fixture: porta sem tile');
  // a rua sai do tile da porta mais perto do armazem: os outros da porta ficam fora dela
  const de = tilesDaPorta(obraDe(e)).reduce((m, t) => (Math.abs(t.gx - ate.gx) < Math.abs(m.gx - ate.gx) ? t : m));
  const rua: TileDeGrid[] = [];
  for (let gy = Math.min(de.gy, ate.gy); gy <= Math.max(de.gy, ate.gy); gy++) rua.push({ gx: ate.gx, gy });
  for (let gx = Math.min(de.gx, ate.gx); gx <= Math.max(de.gx, ate.gx); gx++) rua.push({ gx, gy: de.gy });
  return comEstradas(e, rua);
}
/** Roda ate a obra ficar pronta ou `teto` passos, conferindo postos, colisao e invariantes em todo passo. */
function rodar(e: GameState, teto = 3000): { readonly pronta: number; readonly postos: string[]; readonly violacoes: string[] } {
  let atual = e;
  const postos = new Set<string>();
  const violacoes: string[] = [];
  for (let i = 0; i < teto; i += 1) {
    atual = step(atual, []);
    violacoes.push(...violacoesDaColisao(atual), ...violacoesDeInvariantes(atual), ...violacoesDaFsmDoLaborer(atual));
    const agora = laborersDoCenario(atual).flatMap((id) => { const p = atual.unidades.porId[id]?.fsmData.posto; return p === undefined ? [] : [chaveDeTile(p)]; });
    if (new Set(agora).size !== agora.length) violacoes.push(`passo ${atual.tick}: posto repetido ${agora.join(' ')}`);
    for (const p of agora) postos.add(p);
    if (atual.predios.porId[ID]?.estado === 'completo') return { pronta: atual.tick, postos: [...postos], violacoes };
  }
  return { pronta: -1, postos: [...postos], violacoes };
}

describe('K-OBRA-POSTO-ONDE-SE-CHEGA', () => {
  it('aceite 1: o primeiro posto num bolso entre arvores nao trava a obra', () => {
    const limpa = comAObra();
    const [bolso] = postosDaObra(limpa, obraDe(limpa));
    if (bolso === undefined) throw new Error('fixture: obra sem posto');
    const c = caixaDoPredio(obraDe(limpa), gameData);
    if (c === null) throw new Error('fixture: obra sem caixa');
    // as vizinhas do primeiro posto, fora do lote, viram arvore: pisavel, e sem saida
    const cerca = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ gx: bolso.gx + dx, gy: bolso.gy + dy })))
      .filter((t) => !(t.gx === bolso.gx && t.gy === bolso.gy) && !(t.gx >= c.x0 && t.gx < c.x1 && t.gy >= c.y0 && t.gy < c.y1));
    const e = comArvores(limpa, cerca);
    const quem = laborersDoCenario(e)[0] as string;
    const u = e.unidades.porId[quem];
    if (u === undefined) throw new Error('fixture: sem obreiro');
    expect(postosDaObra(e, obraDe(e))[0]).toEqual(bolso);
    expect(alcancavelAPe(e, u, bolso)).toBe(false);
    const posto = postoLivreDaObra(e, ID, quem);
    expect(posto !== undefined && alcancavelAPe(e, u, posto)).toBe(true);
    const r = rodar(e);
    evidencia['bolso'] = { bolso, ...r, violacoes: r.violacoes.slice(0, 5) };
    expect(r.violacoes).toEqual([]);
    expect(r.pronta).toBeGreaterThan(0);
    expect(r.postos).not.toContain(chaveDeTile(bolso));
  });

  it('aceite 2: com a volta toda fechada, a porta serve de posto, primeiro fora da rua, e a obra fica pronta', () => {
    const limpa = comAObra();
    const porta = tilesDaPorta(obraDe(limpa)).map(chaveDeTile);
    const e = comArvores(limpa, anel(limpa, 1).filter((t) => !porta.includes(chaveDeTile(t)) && limpa.estradas[chaveDeTile(t)] === undefined));
    expect(postosDaObra(e, obraDe(e))).toEqual([]);
    const posto = postoLivreDaObra(e, ID, laborersDoCenario(e)[0] as string);
    expect(posto !== undefined && porta.includes(chaveDeTile(posto)) && e.estradas[chaveDeTile(posto)] === undefined).toBe(true);
    const r = rodar(e);
    evidencia['fechada'] = { porta, ...r, violacoes: r.violacoes.slice(0, 5) };
    expect(r.violacoes).toEqual([]);
    expect(r.pronta).toBeGreaterThan(0);
  });

  it('aceite 3: com todos os postos alcancaveis, a escolha e a de antes: o primeiro da ordem que ninguem tomou', () => {
    const e = comAObra();
    const postos = postosDaObra(e, obraDe(e));
    const quem = laborersDoCenario(e)[0] as string;
    expect(postoLivreDaObra(e, ID, quem)).toEqual(postos[0]);
    expect(postoLivreDaObra(e, ID, quem, gameData, (t) => t.gx === postos[0]?.gx && t.gy === postos[0].gy)).toEqual(postos[1]);
    const r = rodar(e);
    evidencia['aberta'] = { ...r, violacoes: r.violacoes.slice(0, 5) };
    expect(r.violacoes).toEqual([]);
    expect(r.pronta).toBeGreaterThan(0);
  });
});
