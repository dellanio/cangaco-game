/**
 * K-COMBATE-FASE-COM-MARCOS (BUILD_PLAN.md, B7) — a fuga de Vicente, o portao de Joao Pessoa, o embarque de Cabedelo e os marcos em
 * que o roteiro fala. A tropa e posta no lugar pelo teste: a marcha ate la e do jogador automatico (`tools/jogar-campanha.js`).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classeDaUnidade } from '../src/sim/condicao';
import type { Command } from '../src/sim/commands';
import { chavesDoPortao, criarFase, dadosDaFase, faseDaCampanha } from '../src/sim/fase';
import type { FaseData, GameData, MarcoDaFaseData } from '../src/sim/data/types';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { buscarCaminho } from '../src/sim/pathfinding';
import { carregar, salvar } from '../src/sim/save';
import { LADO_DO_JOGADOR } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { motivoDaDerrota, resultadoDaFase, sistemaDaFase } from '../src/sim/systems/fase';
import { quemFoge } from '../src/sim/systems/marcos-da-fase';
import { step } from '../src/sim/tick';
import { validarCampanha } from '../tools/data-rules.js';
import { gravarEvidencia } from './helpers/evidence';
import { lugarPara } from './helpers/jogador-da-vila';

/** Zero no mundo comum; na passada deslocada, quanto o mapa da fase andou. */
const K = Number(process.env['CANGACO_TRANSLADO_K'] ?? 0);

type Marco = readonly [tick: number, id: string];
const LADO_INIMIGO = 1;
const ITABAIANA = 'fase-07-itabaiana';
const JOAO_PESSOA = 'fase-09-joao-pessoa';
const CABEDELO = 'fase-10-cabedelo';
const DE_CONSTRUIR = readdirSync('data/campanha').map((a) => JSON.parse(readFileSync(`data/campanha/${a}`, 'utf8')) as { id: string; modo: string }).filter((f) => f.modo === 'construir').map((f) => f.id);

const doJogador = (s: GameState, dados: GameData): Unidade[] => s.unidades.ordem.map((id) => s.unidades.porId[id])
  .filter((u): u is Unidade => u?.lado === LADO_DO_JOGADOR && classeDaUnidade(u.tipo, dados) === 'militar');
const comPosicao = (s: GameState, lugares: Readonly<Record<string, readonly [number, number]>>): GameState => {
  const porId = { ...s.unidades.porId };
  for (const [id, [gx, gy]] of Object.entries(lugares)) porId[id] = { ...(porId[id] as Unidade), gx, gy };
  return { ...s, unidades: { ...s.unidades, porId } };
};
const semUnidades = (s: GameState, sai: (u: Unidade) => boolean): GameState => {
  const ordem = s.unidades.ordem.filter((id) => !sai(s.unidades.porId[id] as Unidade));
  return { ...s, unidades: { porId: Object.fromEntries(ordem.map((id) => [id, s.unidades.porId[id] as Unidade])), ordem } };
};
const semPredios = (s: GameState, cai: (tipo: string) => boolean): GameState => {
  const ordem = s.predios.ordem.filter((id) => !(s.predios.porId[id]?.lado === LADO_INIMIGO && cai(s.predios.porId[id]?.tipo ?? '')));
  return { ...s, predios: { porId: Object.fromEntries(ordem.map((id) => [id, s.predios.porId[id]])), ordem } } as GameState;
};

/** Anda ate a fase acabar ou ate `ticks`, e diz em que passo cada marco aconteceu. */
function correr(s0: GameState, dados: GameData, ticks: number, ordens: (s: GameState) => Command[] = () => []): { readonly s: GameState; readonly marcos: readonly Marco[] } {
  let s = s0;
  const marcos: Marco[] = [];
  for (let i = 0; i < ticks && s.partida === undefined; i++) {
    s = step(s, ordens(s), dados);
    for (const e of s.events) if (e.type === 'phase-milestone') marcos.push([s.tick, e.marco]);
  }
  return { s, marcos };
}
const nomes = (marcos: readonly Marco[]): string[] => marcos.map(([, id]) => id);
const quando = (marcos: readonly Marco[], id: string): number => marcos.find(([, m]) => m === id)?.[0] ?? -1;

describe('K-COMBATE-FASE-COM-MARCOS', () => {
  const itabaiana = dadosDaFase(ITABAIANA);
  const fuga = faseDaCampanha(ITABAIANA, itabaiana).fuga as NonNullable<FaseData['fuga']>;

  it('aceite 2: a tropa toda pela frente assusta Vicente, ele corre e escapa, e escapar e derrota com motivo proprio', () => {
    const s0 = criarFase(ITABAIANA, itabaiana);
    const vicente = quemFoge(s0, fuga) as Unidade;
    // so um batedor na porta do oeste, na distancia do susto
    const [batedor] = doJogador(s0, itabaiana);
    const perto = { [batedor?.id ?? '']: [vicente.gx - fuga.raioDaAmeaca_tiles, vicente.gy - 2] as const };
    const { s, marcos } = correr(comPosicao(s0, perto), itabaiana, 1200);
    expect(nomes(marcos).slice(0, 2)).toEqual(['vicente-se-assusta', 'vicente-corre']);
    expect(quando(marcos, 'vicente-corre') - quando(marcos, 'vicente-se-assusta')).toBe(fuga.preparo);
    expect(s.partida?.fim).toBe('derrota');
    expect(motivoDaDerrota(s, itabaiana)?.tipo).toBe('fugir');
    // um tile antes disso, ninguem se assusta
    const longe = { [batedor?.id ?? '']: [vicente.gx - fuga.raioDaAmeaca_tiles - 1, vicente.gy - 2] as const };
    expect(sistemaDaFase(comPosicao(s0, longe), itabaiana, s0.tick + 1).state.fase?.fuga).toBeUndefined();
    gravarEvidencia('K-COMBATE-FASE-COM-MARCOS-fuga', { marcos, fim: s.tick });
  });

  it('aceite 2: com um grupo no corredor antes do susto, ele para cercado e a captura vence; o cerco aberto solta ele de novo', () => {
    const s0 = criarFase(ITABAIANA, itabaiana);
    const vicente = quemFoge(s0, fuga) as Unidade;
    const [batedor, ...outros] = doJogador(s0, itabaiana).filter((u) => u.tipo === 'scout' || u.tipo === 'axe_fighter');
    const corte = outros.slice(0, 5);
    const lugares = Object.fromEntries(corte.map((u, i) => [u.id, [116 + K, 58 + K + i] as const]));
    const armado = comPosicao(s0, { ...lugares, [batedor?.id ?? '']: [vicente.gx - fuga.raioDaAmeaca_tiles, vicente.gy - 2] });
    const prender = (s: GameState): Command[] => {
      const v = quemFoge(s, fuga);
      if (s.fase?.fuga?.momento !== 'cercada' || v === null || s.tick % 40 !== 0) return [];
      return [{ type: 'MoveUnits', unidades: [corte[2]?.id ?? ''], destino: { gx: v.gx + 1, gy: v.gy } }];
    };
    const { s, marcos } = correr(armado, itabaiana, 1200, prender);
    expect(nomes(marcos)).toEqual(expect.arrayContaining(['rota-cortada', 'vicente-se-assusta', 'vicente-corre', 'vicente-cercado']));
    expect(s.partida?.fim).toBe('vitoria');

    // sem ninguem para segura-lo, ele sai de onde parou
    const cercado = correr(armado, itabaiana, 400).s;
    expect(cercado.fase?.fuga?.momento).toBe('cercada');
    const parou = quemFoge(cercado, fuga) as Unidade;
    const solto = correr(semUnidades(cercado, (u) => corte.some((c) => c.id === u.id)), itabaiana, 600);
    expect(solto.s.partida?.fim).toBe('derrota');
    expect(motivoDaDerrota(solto.s, itabaiana)?.tipo).toBe('fugir');
    // cada marco fala uma vez so: a segunda corrida nao repete a fala
    expect(nomes(solto.marcos)).not.toContain('vicente-corre');
    expect(parou.gx).toBeLessThan(fuga.rota.at(-1)?.gx ?? 0);
  });

  it('aceite 2: Vicente morto e derrota; e a rota declarada anda pelo corredor', () => {
    const s0 = criarFase(ITABAIANA, itabaiana);
    const morto = semUnidades(s0, (u) => u.lado === fuga.lado && u.tipo === fuga.unidade);
    expect(resultadoDaFase(morto, itabaiana, s0.tick + 1)).toBe('derrota');
    expect(motivoDaDerrota(morto, itabaiana)?.unidade).toBe(fuga.unidade);
    const pontos = [quemFoge(s0, fuga) as Unidade, ...fuga.rota];
    for (let i = 1; i < pontos.length; i++) {
      const [de, para] = [pontos[i - 1] as { gx: number; gy: number }, pontos[i] as { gx: number; gy: number }];
      const caminho = buscarCaminho(s0, { gx: de.gx, gy: de.gy }, [{ gx: para.gx, gy: para.gy }], 'livre', itabaiana);
      // sem volta: a caatinga nao fecha a saida do morro
      expect(caminho?.tiles.length, `trecho ${String(i)}`).toBeLessThanOrEqual(Math.max(Math.abs(para.gx - de.gx), Math.abs(para.gy - de.gy)) + 4);
    }
  });

  it('aceite 3: o portao tranca, avisa, abre, avisa que fecha e fecha, e o caminho acompanha', () => {
    const dados = dadosDaFase(JOAO_PESSOA);
    const portao = faseDaCampanha(JOAO_PESSOA, dados).portao as NonNullable<FaseData['portao']>;
    const s0 = criarFase(JOAO_PESSOA, dados);
    const [de, para] = [{ gx: 50 + K, gy: 64 + K }, { gx: 60 + K, gy: 64 + K }];
    const passos = (s: GameState): number => buscarCaminho(s, de, [para], 'livre', dados)?.tiles.length ?? Infinity;
    // trancado: so pela passagem do norte
    expect(passos(s0)).toBeGreaterThan(60);
    expect(Number.isFinite(passos(s0))).toBe(true);
    const { s, marcos } = correr(s0, dados, portao.abre);
    expect(quando(marcos, 'portao-avisa') - s0.tick).toBe(portao.avisa);
    expect(quando(marcos, 'portao-abre') - s0.tick).toBe(portao.abre);
    expect(passos(s)).toBeLessThanOrEqual(12);

    // com gente no vao, ele espera
    const [chave] = chavesDoPortao(portao);
    const [gx, gy] = (chave ?? '0,0').split(',').map(Number) as [number, number];
    const guarda = doJogador(s, dados)[0] as Unidade;
    let t = comPosicao(s, { [guarda.id]: [gx, gy] });
    const passar = (ate: number): void => { while (t.tick - s0.tick < ate) t = sistemaDaFase({ ...t, tick: t.tick + 1 }, dados, t.tick + 1).state; };
    passar(portao.vaiFechar);
    expect(t.fase?.portao).toBe('fechando');
    passar(portao.fecha + 30);
    expect(t.fase?.portao).toBe('fechando');
    t = comPosicao(t, { [guarda.id]: [gx - 4, gy] });
    passar(portao.fecha + 31);
    expect(t.fase?.portao).toBe('fechado');
    expect(passos(t)).toBeGreaterThan(60);
    // o recurso do vao nao cresce nem some depois disso, e a fase segue possivel
    passar(portao.fecha + 100);
    expect(chavesDoPortao(portao).every((k) => t.recursos[k]?.tipo === portao.recurso)).toBe(true);
    gravarEvidencia('K-COMBATE-FASE-COM-MARCOS-portao', { marcos, trancado: passos(s0), aberto: passos(s) });
  });

  it('aceite 3: a casa grande ferida avisa antes de cair', () => {
    const dados = dadosDaFase(JOAO_PESSOA);
    const s0 = criarFase(JOAO_PESSOA, dados);
    const casa = s0.predios.ordem.map((id) => s0.predios.porId[id]).find((p) => p?.tipo === 'schoolhouse');
    const com = (hp: number): GameState => ({ ...s0, predios: { ...s0.predios, porId: { ...s0.predios.porId, [casa?.id ?? '']: { ...casa, hp } } } } as GameState);
    const falou = (s: GameState): boolean => sistemaDaFase(s, dados, s0.tick + 1).events.some((e) => e.type === 'phase-milestone' && e.marco === 'casa-grande-ferida');
    const cheia = casa?.hp ?? 0;
    expect(falou(com(Math.floor(cheia * 0.8) + 1))).toBe(false);
    expect(falou(com(Math.floor(cheia * 0.8)))).toBe(true);
  });

  it('aceite 4: Cabedelo pede o forte e o ancoradouro, e o embarque avisa antes de o navio largar', () => {
    const dados = dadosDaFase(CABEDELO);
    const s0 = criarFase(CABEDELO, dados);
    const fim = (s: GameState): string | null => resultadoDaFase(s, dados, s0.tick + 1);
    expect(fim(semPredios(s0, (t) => t !== 'storehouse'))).toBe(null);
    expect(fim(semPredios(s0, (t) => t === 'storehouse'))).toBe(null);
    expect(fim(semPredios(s0, () => true))).toBe('vitoria');
    const fase = faseDaCampanha(CABEDELO, dados);
    const prazo = fase.objetivos.derrota.find((o) => o.tipo === 'prazo')?.ticks ?? 0;
    const avisos = fase.marcos.flatMap((m) => (m.quando.tipo === 'tempo' ? [m.quando.tick] : []));
    expect(avisos.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...avisos)).toBeLessThan(prazo);
    expect(Math.min(...avisos)).toBeLessThanOrEqual(prazo / 2);
  });

  it('aceite 1: cada tipo de marco vale uma vez, no passo dele, e atravessa salvar e carregar', () => {
    const base = criarFase(ITABAIANA, itabaiana);
    const com = (marcos: readonly MarcoDaFaseData[]): GameData => ({
      ...itabaiana, campanha: { ...itabaiana.campanha, fases: itabaiana.campanha.fases.map((f) => (f.id === ITABAIANA ? { ...f, marcos } : f)) },
    });
    const dados = com([
      { id: 'tempo', quando: { tipo: 'tempo', tick: 3 } },
      { id: 'area', quando: { tipo: 'area-alcancada', lado: LADO_DO_JOGADOR, gx: 12 + K, gy: 52 + K, raio_tiles: 6 } },
      { id: 'caiu', quando: { tipo: 'predio-caido', lado: LADO_INIMIGO, predio: 'watchtower', quantos: 1 } },
    ]);
    const um = correr(base, dados, 6);
    expect(um.marcos).toEqual([[base.tick + 1, 'area'], [base.tick + 3, 'tempo']]);
    const dois = correr(semPredios(um.s, (t) => t === 'watchtower'), dados, 6);
    expect(dois.marcos).toEqual([[um.s.tick + 1, 'caiu']]);
    expect(dois.s.fase?.marcos).toEqual({ area: base.tick + 1, tempo: base.tick + 3, caiu: um.s.tick + 1 });
    const deVolta = carregar(salvar(dois.s, itabaiana), itabaiana);
    expect(deVolta.fase).toEqual(dois.s.fase);
    expect(correr(deVolta, dados, 20).marcos).toEqual([]);
  });

  it('aceite 5: a mesma fase, os mesmos passos, o mesmo hash; e a partida carregada no meio da fuga chega ao mesmo fim', () => {
    const s0 = criarFase(ITABAIANA, itabaiana);
    const vicente = quemFoge(s0, fuga) as Unidade;
    const armado = comPosicao(s0, { [doJogador(s0, itabaiana)[0]?.id ?? '']: [vicente.gx - fuga.raioDaAmeaca_tiles, vicente.gy - 2] });
    const a = correr(armado, itabaiana, 160).s;
    expect(a.fase?.fuga?.momento).toBe('correndo');
    expect(hashDoEstado(correr(armado, itabaiana, 160).s)).toBe(hashDoEstado(a));
    const inteiro = correr(a, itabaiana, 60).s;
    const carregado = correr(carregar(salvar(a, itabaiana), itabaiana), itabaiana, 60).s;
    expect(hashDoEstado(carregado)).toBe(hashDoEstado(inteiro));
  });

  it('aceite 7: toda fase de construir comeca com quem construa, e a primeira rua e a primeira obra ficam prontas', () => {
    const feitas: Record<string, number> = {};
    for (const id of DE_CONSTRUIR) {
      const dados = dadosDaFase(id);
      let s = criarFase(id, dados);
      const meus = Object.values(s.unidades.porId).filter((u) => u.lado === LADO_DO_JOGADOR).map((u) => u.tipo);
      expect(meus, id).toEqual(expect.arrayContaining(['serf', 'laborer']));
      const lugar = lugarPara(s, 'inn', dados);
      if (lugar === null) throw new Error(`${id}: a bodega nao tem lugar nem rua ate o armazem`);
      s = step(s, [{ type: 'PlaceBlueprint', buildingId: 'inn', gx: lugar.gx, gy: lugar.gy }, { type: 'PlaceRoad', tiles: lugar.rua }], dados);
      const pronta = (): boolean => Object.values(s.predios.porId).some((p) => p.gx === lugar.gx && p.gy === lugar.gy && p.estado === 'completo');
      while (!pronta() && s.tick < 2700) s = step(s, [], dados);
      feitas[id] = pronta() ? s.tick : -1;
    }
    gravarEvidencia('K-COMBATE-FASE-COM-MARCOS-obra', { feitas });
    expect(Object.entries(feitas).filter(([, t]) => t < 0)).toEqual([]);
  }, 30_000);

  it('aceite 8: nenhuma investida do inimigo pede mais homens que o teto da sobra dele', () => {
    const nuncaSaem = dadosDaFase(ITABAIANA).campanha.fases.flatMap((f) => f.lados.flatMap((l) => (l.ia?.reforco === undefined ? [] : l.ia.ataques
      .filter((a) => a.homens > (l.ia?.reforco?.maximoDaSobra ?? Infinity)).map((a) => `${f.id}: pede ${a.homens}, o teto e ${l.ia?.reforco?.maximoDaSobra}`))));
    expect(nuncaSaem).toEqual([]);
  });

  it('aceite 1: as dez fases tem marcos com nome proprio, e o validador recusa o que a fase nao tem', () => {
    const { fases } = dadosDaFase(ITABAIANA).campanha;
    expect(fases).toHaveLength(10);
    for (const f of fases) {
      expect(f.marcos.length, f.id).toBeGreaterThanOrEqual(3);
      expect(new Set(f.marcos.map((m) => m.id)).size, f.id).toBe(f.marcos.length);
    }
    const ler = (arquivo: string): unknown => JSON.parse(readFileSync(arquivo, 'utf8'));
    const cru = Object.fromEntries(readdirSync('data').filter((a) => a.endsWith('.json')).map((a) => [a.replace('.json', ''), ler(`data/${a}`)]));
    const brutas = Object.fromEntries(readdirSync('data/campanha').map((a) => [a.replace('.json', ''), ler(`data/campanha/${a}`)])) as Record<string, Record<string, unknown>>;
    const erros = (troca: Record<string, unknown>, id = ITABAIANA): string[] => validarCampanha(cru, { ...brutas, [id]: { ...brutas[id], ...troca } });
    expect(erros({})).toEqual([]);
    const marco = (q: Record<string, unknown>): Record<string, unknown> => ({ marcos: [{ id: 'x', quando: q }] });
    // a serra do corredor, como o mapa a tem
    const serra = (brutas[ITABAIANA]?.mapa as { linhas: string[] }).linhas[53 + K]!.indexOf('m');
    expect(serra).toBeGreaterThan(0);
    const ruins: [string, Record<string, unknown>][] = [
      ['tipo de fora', marco({ tipo: 'lua-cheia' })],
      ['predio que ninguem tem', marco({ tipo: 'predio-caido', lado: 1, predio: 'church', quantos: 1 })],
      ['mais predios do que ha', marco({ tipo: 'predio-caido', lado: 1, predio: 'watchtower', quantos: 2 })],
      ['onda que nao vem', marco({ tipo: 'onda-vencida', onda: 1 })],
      ['area fora do mapa', marco({ tipo: 'area-alcancada', lado: 0, gx: 400, gy: 3, raio_tiles: 4 })],
      ['portao em fase sem portao', marco({ tipo: 'portao', momento: 'aberto' })],
      ['fuga sem quem fuja', { fuga: { ...(brutas[ITABAIANA]?.fuga as object), unidade: 'priest' } }],
      ['rota pela pedra', { fuga: { ...(brutas[ITABAIANA]?.fuga as object), rota: [{ gx: serra, gy: 53 + K }] } }],
    ];
    expect(erros(ruins.at(-1)![1])).toEqual([expect.stringContaining('fora de chao livre')]);
    for (const [nome, troca] of ruins) expect(erros(troca), nome).not.toEqual([]);
    const portao = brutas[JOAO_PESSOA]?.portao as object;
    expect(erros({ portao: { ...portao, abre_segundos: 10 } }, JOAO_PESSOA)).not.toEqual([]);
    expect(erros({ portao: { ...portao, recurso: 'coal' } }, JOAO_PESSOA)).not.toEqual([]);
  });
});
