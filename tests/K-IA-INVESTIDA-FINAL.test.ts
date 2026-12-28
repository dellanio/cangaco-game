/**
 * K-IA-INVESTIDA-FINAL (BUILD_PLAN.md, Fase K) — em Pianco, quem fica sem tropa e sem ouro para formar mais nao ganhava nem perdia: a
 * partida nao acabava. Decisao do operador (2026-12-27): o acampamento vem ate a vila.
 */
import { describe, expect, it } from 'vitest';
import { classeDaUnidade } from '../src/sim/condicao';
import type { GameData } from '../src/sim/data/types';
import { criarFase, dadosDaFase } from '../src/sim/fase';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { carregar, salvar } from '../src/sim/save';
import type { GameEvent, GameState, PredioCompleto, Unidade } from '../src/sim/state';
import { motivoDaDerrota } from '../src/sim/systems/fase';
import { semComoReagir } from '../src/sim/systems/investida-final';
import { step } from '../src/sim/tick';

const ID = 'fase-01-pianco';
const d = dadosDaFase(ID);
const fase = d.campanha.fases.find((f) => f.id === ID);
if (fase === undefined) throw new Error('fixture: sem Pianco');
const roteiro = fase.lados.find((l) => l.lado === 1)?.ia;

const tropa = (s: GameState, lado: number, dados: GameData = d): Unidade[] => s.unidades.ordem.map((id) => s.unidades.porId[id])
  .filter((u): u is Unidade => u !== undefined && u.lado === lado && classeDaUnidade(u.tipo, dados) === 'militar');
const semUnidades = (s: GameState, sai: (u: Unidade) => boolean): GameState => {
  const ficam = s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u): u is Unidade => u !== undefined && !sai(u));
  return { ...s, unidades: { ordem: ficam.map((u) => u.id), porId: Object.fromEntries(ficam.map((u) => [u.id, u])) } };
};
const armazem = (s: GameState): PredioCompleto => s.predios.ordem.map((id) => s.predios.porId[id])
  .find((p) => p?.lado === 0 && p.tipo === 'storehouse') as PredioCompleto;
const comOuro = (s: GameState, ouro: number): GameState => {
  const a = armazem(s);
  return { ...s, predios: { ...s.predios, porId: { ...s.predios.porId, [a.id]: { ...a, estoque: { ...a.estoque, saida: { ...a.estoque.saida, gold: ouro } } } } } };
};
const doJogador = (tipo: string) => (u: Unidade): boolean => u.lado === 0 && u.tipo === tipo;
/** Depois da ultima leva, sem ninguem armado e sem uma moeda. */
function indefesa(): GameState {
  let s = criarFase(ID, d);
  s = semUnidades(s, (u) => u.lado === 0 && classeDaUnidade(u.tipo, d) === 'militar');
  return comOuro({ ...s, fase: { ...(s.fase as NonNullable<GameState['fase']>), ondasDisparadas: fase?.ondas.length ?? 0 } }, 0);
}
const comecou = (s: GameState): boolean => s.ia?.['1']?.campanha?.investidaFinal !== undefined;
function correr(s0: GameState, ate: number, pare: (s: GameState) => boolean = () => false): { s: GameState; eventos: GameEvent[] } {
  let s = s0; const eventos: GameEvent[] = [];
  for (let i = 0; i < ate && s.partida === undefined && !pare(s); i += 1) { s = step(s, [], d); eventos.push(...s.events); }
  return { s, eventos };
}

describe('K-IA-INVESTIDA-FINAL', () => {
  it('1. so Pianco tem a regra, e o teto dela sai do dado', () => {
    expect(roteiro?.investidaFinal?.maximoDaSobra).toBeGreaterThan(0);
    expect(d.campanha.fases.filter((f) => f.lados.some((l) => l.ia?.investidaFinal !== undefined)).map((f) => f.id)).toEqual([ID]);
  });

  it('2. por tabela: qualquer jeito de ainda formar gente segura o acampamento em casa', () => {
    const base = indefesa();
    expect(semComoReagir(base, 0, d)).toBe(true);
    const cheia = criarFase(ID, d);
    expect(semComoReagir(cheia, 0, d)).toBe(false); // ha tropa
    expect(semComoReagir(comOuro(base, 1), 0, d)).toBe(false); // ha ouro e escola
    const serf = base.unidades.ordem.map((id) => base.unidades.porId[id] as Unidade).find(doJogador('serf')) as Unidade;
    const comOutro = (u: Unidade): GameState => ({ ...base, unidades: { ...base.unidades, porId: { ...base.unidades.porId, [u.id]: u } } });
    expect(semComoReagir(comOutro({ ...serf, tipo: 'recruit' }), 0, d)).toBe(false); // ha recruta andando
    expect(semComoReagir(comOutro({ ...serf, fsmData: { ...serf.fsmData, carga: 'gold' } }), 0, d)).toBe(false); // o ouro vai na mao
    const escola = base.predios.ordem.map((id) => base.predios.porId[id]).find((p) => p?.lado === 0 && p.tipo === 'schoolhouse') as PredioCompleto;
    const comFila: GameState = { ...base, treino: { ...base.treino, [escola.id]: [{ id: 'f9', unidade: 'recruit', estado: 'treinando', restam: 5 }] } };
    expect(semComoReagir(comFila, 0, d)).toBe(false); // ha recruta em treino
    // ouro sem escola: serve enquanto houver quem a levante
    const semEscola: GameState = { ...comOuro(base, 5), predios: { ...comOuro(base, 5).predios, ordem: base.predios.ordem.filter((id) => id !== escola.id) } };
    expect(semComoReagir(semEscola, 0, d)).toBe(false);
    expect(semComoReagir(semUnidades(semEscola, doJogador('laborer')), 0, d)).toBe(true);
  });

  it('2b. antes da ultima leva, ou com ouro, ninguem sai do acampamento', () => {
    const cedo = indefesa();
    const s = correr({ ...cedo, fase: { ...(cedo.fase as NonNullable<GameState['fase']>), ondasDisparadas: 0 } }, 300).s;
    expect(comecou(s)).toBe(false);
    expect(comecou(correr(comOuro(indefesa(), 3), 300).s)).toBe(false);
  });

  it('3 a 5. sem como reagir, o acampamento avisa, vem, e a vila cai: a partida acaba em derrota', () => {
    const { s, eventos } = correr(indefesa(), 12_000);
    expect(comecou(s)).toBe(true);
    expect(eventos.filter((e) => e.type === 'phase-milestone' && e.marco === 'acampamento-vem')).toHaveLength(1);
    expect(eventos.filter((e) => e.type === 'wave-arrived')).toEqual([expect.objectContaining({ atacante: 1, unidades: tropa(criarFase(ID, d), 1).length })]);
    expect(s.partida?.fim).toBe('derrota');
    expect(motivoDaDerrota(s, d)?.tipo).toBe('perder');
  }, 60_000);

  it('3b. o quartel deles continua mandando gente, ate o teto do dado', () => {
    // sobra um homem no acampamento: o resto vem do quartel
    let resta = 1;
    const quase = semUnidades(indefesa(), (u) => u.lado === 1 && classeDaUnidade(u.tipo, d) === 'militar' && resta-- <= 0);
    expect(tropa(quase, 1)).toHaveLength(1);
    let maior = 0;
    const { s } = correr(quase, 20_000, (x) => { maior = Math.max(maior, tropa(x, 1).length); return false; });
    expect(maior).toBeGreaterThan(1);
    expect(maior).toBeLessThanOrEqual(roteiro?.investidaFinal?.maximoDaSobra ?? 0);
    expect(s.partida?.fim).toBe('derrota');
  }, 60_000);

  it('7. os dois lados sem ninguem armado e sem quartel deles: a ultima leva chega de novo, e a partida acaba', () => {
    const base = semUnidades(indefesa(), (u) => u.lado === 1 && classeDaUnidade(u.tipo, d) === 'militar');
    const quartel = base.predios.ordem.find((id) => base.predios.porId[id]?.lado === 1 && base.predios.porId[id]?.tipo === 'barracks');
    const vazio: GameState = { ...base, predios: { ...base.predios, ordem: base.predios.ordem.filter((id) => id !== quartel) } };
    const daLeva = (fase.ondas.at(-1)?.tropas ?? []).reduce((n, t) => n + t.quantidade, 0);
    const primeiro = step(vazio, [], d);
    expect(tropa(primeiro, 1)).toHaveLength(daLeva);
    // com homens vivos, nenhuma outra nasce
    expect(tropa(correr(primeiro, 200).s, 1)).toHaveLength(daLeva);
    // a leva tambem acaba no caminho: vem outra
    const denovo = step(semUnidades(primeiro, (u) => u.lado === 1 && classeDaUnidade(u.tipo, d) === 'militar'), [], d);
    expect(tropa(denovo, 1)).toHaveLength(daLeva);
    const { s, eventos } = correr(vazio, 20_000);
    expect(s.partida?.fim).toBe('derrota');
    expect(eventos.filter((e) => e.type === 'wave-arrived').length).toBeGreaterThan(0);
    // com o quartel de pe ninguem nasce fora dele
    expect(tropa(step(base, [], d), 1)).toHaveLength(0);
  }, 60_000);

  it('6. salvar e carregar no meio da investida da o mesmo fim e o mesmo hash', () => {
    const meio = correr(indefesa(), 400).s;
    expect(comecou(meio)).toBe(true);
    const direto = correr(meio, 12_000).s;
    const voltou = correr(carregar(JSON.parse(JSON.stringify(salvar(meio, d))), d), 12_000).s;
    expect(voltou.tick).toBe(direto.tick);
    expect(hashDoEstado(voltou)).toBe(hashDoEstado(direto));
  }, 60_000);
});
