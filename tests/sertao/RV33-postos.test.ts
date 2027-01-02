import { abrirTela, acervoDoDisco } from './apoio';
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { completarObra } from '../../src/sim/state';
import type { GameState, PredioCompleto, Unidade } from '../../src/sim/state';
import { campoAberto, campoVazio, com, soldado } from '../helpers/campo-de-batalha';

const base = campoVazio();
const canto = campoAberto(base, 18, 14);
const lugar = { gx: canto.gx + 7, gy: canto.gy + 6 };
const oficioDe = (tipo: string): string => gameData.predios.find((p) => p.id === tipo)!.trabalhador!;

/** Uma casa sozinha, com o mestre la dentro. A oficina de encomenda ja nasce com pedido de tudo. */
function casa(tipo: string, muda: Partial<PredioCompleto> = {}): GameState {
  const receita = gameData.producao.receitas[tipo]!;
  const p = completarObra({ id: 'casa', lado: 0, tipo, ...lugar, estado: 'obra', hp: gameData.predios.find((q) => q.id === tipo)!.hp, obra: { faltam: {}, nivelamento: 0 } });
  const mestre: Unidade = { ...soldado('mestre', oficioDe(tipo), 0, lugar.gx, lugar.gy), fsm: 'trabalhando' };
  const cheia: PredioCompleto = {
    ...p, ocupante: 'mestre',
    estoque: { entrada: { ...p.estoque.entrada, ...Object.fromEntries(Object.keys(receita.entra).map((m) => [m, 5])) }, saida: { ...p.estoque.saida } },
    producao: p.producao === null ? null : { ...p.producao, ...(receita.escolheSaida ? { escolha: { cota: Object.fromEntries(Object.keys(receita.sai).map((m) => [m, 9])), proxima: 0 } } : {}) },
    ...muda,
  };
  return { ...com(base, mestre), predios: { porId: { casa: cheia }, ordem: ['casa'] } };
}
const aCasa = (s: GameState): PredioCompleto => s.predios.porId['casa'] as PredioCompleto;

describe('RV33 • trabalhadores na fachada', () => {
  it('os 30 modelos têm posto de trabalho', () => {
    const a = acervoDoDisco();
    expect(gameData.predios).toHaveLength(30);
    for (const p of gameData.predios) expect(a.predios.get(p.id)?.ancoras['posto'], p.id).toBeDefined();
  });
  it('as 30 casas mostram o gesto no próprio lado e não revelam o ocupante adversário', () => {
    const t = abrirTela(0, lugar.gx, lugar.gy);
    for (const def of gameData.predios) {
      const p = completarObra({ id: 'casa', lado: 0, tipo: def.id, ...lugar, estado: 'obra', hp: def.hp, obra: { faltam: {}, nivelamento: 0 } });
      const trabalhador = def.trabalhador;
      const unidade: Unidade = { ...soldado('mestre', trabalhador ?? 'laborer', 0, lugar.gx, lugar.gy), fsm: 'trabalhando' };
      const coleta = gameData.producao.receitas[p.tipo]?.colheita;
      const progresso = coleta ? coleta.ticksDeDescanso + coleta.ticksNoTile + 1 : 1;
      const pronta = { ...p, ocupante: trabalhador ? unidade.id : null, producao: p.producao ? { ...p.producao, progresso } : null };
      const s = { ...(trabalhador ? com(base, unidade) : base), predios: { porId: { casa: pronta }, ordem: ['casa'] } };
      t.passo(s);
      const g = t.mundo.gente;
      expect(g.postos.map(c => c.id), def.id).toEqual(def.id === 'barracks'
        ? ['posto-casa', 'instrutor-casa'] : [trabalhador ? 'mestre' : 'posto-casa']);
      expect(g.vivos.size, def.id).toBe(0);
      t.passo({ ...s, predios: { ...s.predios, porId: { casa: { ...pronta, lado: 1 } } } });
      expect(g.postos, def.id).toHaveLength(0);
    }
    t.mundo.descartar();
  });
  it.each(['watchtower', 'barracks'])('%s mantém o exercício e a vigia no desenho', (tipo) => {
    const torre = tipo === 'watchtower';
    const t = abrirTela(0, lugar.gx, lugar.gy);
    const p = completarObra({ id: 'casa', lado: 0, tipo, ...lugar, estado: 'obra', hp: 100, obra: { faltam: {}, nivelamento: 0 } });
    const vigia: Unidade = { ...soldado('vigia', 'recruit', 0, lugar.gx, lugar.gy), fsm: 'trabalhando' };
    const pronta = { ...p, ocupante: torre ? vigia.id : null };
    const s = { ...(torre ? com(base, vigia) : base), predios: { porId: { casa: pronta }, ordem: ['casa'] } };
    const g = t.mundo.gente;
    for (const tick of [0, 6, 27]) {
      t.passo({ ...s, tick });
      expect(g.vivos.size).toBe(0);
      expect(g.postos.map(c => c.nome)).toEqual(torre ? ['civil.vigiar'] : ['civil.exercitar', 'civil.instruir']);
      if (torre) {
        const sentinela = g.postos[0]!;
        expect(sentinela.afundou).toBeCloseTo(-1.94);
        expect(sentinela.g0).not.toBe(sentinela.g1);
        expect(sentinela.x0).toBe(sentinela.x1);
        expect(sentinela.z0).toBe(sentinela.z1);
      } else {
        expect(t.mundo.predios.naTela.get('casa')!.giro).toBeCloseTo(g.postos[0]!.fase0);
        expect(g.postos[0]!.fase0).toBeCloseTo((2 * g.postos[1]!.fase0) % 1);
        expect(g.postos[0]!.x0 - g.postos[1]!.x0).toBeGreaterThan(0.6);
      }
    }
    t.passo({ ...s, predios: { ...s.predios, porId: { casa: { ...pronta, pausado: true } } } });
    expect(g.postos).toHaveLength(0);
    t.passo({ ...base, predios: { ...s.predios, porId: { casa: { ...p, estado: 'obra', obra: { faltam: {}, nivelamento: 0 } } } } });
    expect(g.postos).toHaveLength(0);
    if (torre) {
      t.passo({ ...base, predios: { ...s.predios, porId: { casa: p } } });
      expect(g.postos).toHaveLength(0);
    }
    t.mundo.descartar();
  });
  it.each([
    ['storehouse', 'descarregar'],
    ['schoolhouse', 'ensinar'],
    ['inn', 'servir'],
    ['marketplace', 'oferecer'],
    ['church', 'repicar'],
    ['town_hall', 'carimbar'],
    ['reservoir', 'abastecer'],
  ] as const)('%s sincroniza o atendimento sem criar unidade ou produção', (tipo, gesto) => {
    const t = abrirTela(0, lugar.gx, lugar.gy);
    const p = completarObra({ id: 'casa', lado: 0, tipo, ...lugar, estado: 'obra', hp: 100, obra: { faltam: {}, nivelamento: 0 } });
    const s = { ...base, predios: { porId: { casa: p }, ordem: ['casa'] } };
    for (const tick of [0, 7, 35]) {
      t.passo({ ...s, tick });
      expect(t.mundo.gente.postos.map(c => c.nome)).toEqual(['civil.' + gesto]);
      expect(t.mundo.gente.vivos.size).toBe(0);
      expect(t.mundo.predios.naTela.get('casa')!.giro).toBeCloseTo(t.mundo.gente.postos[0]!.fase0, 6);
    }
    t.passo({ ...s, predios: { ...s.predios, porId: { casa: { ...p, pausado: true } } } });
    expect(t.mundo.gente.postos).toHaveLength(0);
    expect(t.mundo.predios.naTela.get('casa')!.giro).toBe(-1);
    t.passo({ ...s, predios: { ...s.predios, porId: { casa: { ...p, estado: 'obra', obra: { faltam: {}, nivelamento: 0 } } } } });
    expect(t.mundo.gente.postos).toHaveLength(0);
    t.mundo.descartar();
  });
  it.each([
    ['bakery', 'amassar'], ['stables', 'alimentar'], ['woodcutters', 'rachar'], ['sawmill', 'conduzir'],
    ['quarry', 'lavrar'], ['coal_mine', 'extrair'], ['iron_mine', 'desbastar'], ['gold_mine', 'lavar'],
    ['farm', 'debulhar'],
    ['mill', 'moer'],
    ['butchers', 'fatiar'],
    ['swine_farm', 'distribuir'],
    ['fishermans', 'remendar'],
    ['wineyard', 'prensar'],
    ['tannery', 'raspar'],
    ['armory_workshop', 'trancar'],
    ['weapons_workshop', 'serrarHaste'],
    ['metallurgists', 'verter'],
    ['iron_smithy', 'temperar'],
    ['weapon_smithy', 'forjar'],
    ['armor_smithy', 'rebater'],
  ] as const)('%s usa o mestre só durante produção interna', (tipo, gesto) => {
    const coleta = gameData.producao.receitas[tipo]?.colheita;
    const producao = aCasa(casa(tipo)).producao!;
    const s = casa(tipo, { producao: { ...producao, progresso: coleta ? coleta.ticksDeDescanso + coleta.ticksNoTile + 1 : 1 } });
    const t = abrirTela(0, lugar.gx, lugar.gy);
    const g = t.mundo.gente;
    t.passo(s); t.quadro();
    expect(g.vivos.has('mestre')).toBe(false);
    expect(g.postos.map(c => c.nome)).toEqual(['civil.' + gesto]);
    const fase = g.postos[0]!.fase0;
    const casaNaTela = t.mundo.predios.naTela.get('casa')!;
    expect(casaNaTela.giro).toBeCloseTo(fase, 6);
    t.passo({ ...s, tick: s.tick + 1 });
    expect(g.postos[0]!.fase0).not.toBe(fase);
    expect(casaNaTela.giro).toBeCloseTo(g.postos[0]!.fase0, 6);
    if (coleta && !coleta.aDistancia) {
      t.passo({ ...s, unidades: { ...s.unidades, porId: { mestre: { ...s.unidades.porId['mestre']!, fsm: 'colhendo' } } } });
      expect(g.postos).toHaveLength(0);
      expect(g.vivos.has('mestre')).toBe(true);
    }
    t.passo(casa(tipo, { pausado: true }));
    expect(casaNaTela.anda).toBe(false);
    expect(casaNaTela.giro).toBe(-1);
    expect(g.postos).toHaveLength(0);
    t.passo(casa(tipo, { ocupante: null }));
    expect(g.postos).toHaveLength(0);
    t.passo({ ...s, unidades: { ...s.unidades, porId: { mestre: { ...s.unidades.porId['mestre']!, fsm: 'esperando_insumo' } } } });
    expect(g.postos).toHaveLength(0);
    const obra = { ...aCasa(s), estado: 'obra' as const, hp: 30, obra: { faltam: {}, nivelamento: 0 } };
    t.passo({ ...s, predios: { ...s.predios, porId: { casa: obra } } });
    expect(g.postos).toHaveLength(0);
    t.mundo.descartar();
  });
});
