// A oficina conta o que esta acontecendo: cada causa de parada tem o seu sinal, e fumaca, brasa e peca movel so andam com trabalho
// dentro da casa. A tela e comparada com a regra passo a passo, com as casas trabalhando de verdade.
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { completarObra } from '../../src/sim/state';
import type { GameState, PredioCompleto, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { oficioDoPredio } from '../../src/three/sertao/predios/estado';
import type { CausaDaParada } from '../../src/three/sertao/predios/estado';
import { PLACAS, placaDaCausa } from '../../src/three/sertao/sinais/placas';
import { campoAberto, campoVazio, com, soldado } from '../helpers/campo-de-batalha';
import { gravarEvidencia } from '../helpers/evidence';
import { abrirTela } from './apoio';

const base = campoVazio();
const canto = campoAberto(base, 18, 14);
const lugar = { gx: canto.gx + 7, gy: canto.gy + 6 };
const RECEITAS = Object.entries(gameData.producao.receitas).flatMap(([id, r]) => (r === undefined ? [] : [[id, r] as const]));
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
const mudar = (s: GameState, muda: Partial<PredioCompleto>): GameState => ({ ...s, predios: { ...s.predios, porId: { casa: { ...aCasa(s), ...muda } } } });
const causaEm = (s: GameState): CausaDaParada => oficioDoPredio(s, aCasa(s)).causa;
const placaEm = (s: GameState): string | null => { const o = oficioDoPredio(s, aCasa(s)); return placaDaCausa(o.causa, o.falta, o.cheia); };

describe('K-PRODUCAO-CICLO-VISIVEL', () => {
  it('toda casa com receita passa por cada parada, e cada parada tem o seu sinal', () => {
    const tabela: Record<string, Record<string, string | null>> = {};
    for (const [tipo, receita] of RECEITAS) {
      const linha: Record<string, string | null> = {};
      linha['pausado'] = placaEm(step(casa(tipo, { pausado: true }), []));
      const s = casa(tipo);
      linha['sem-gente'] = placaEm({ ...s, predios: { ...s.predios, porId: { casa: { ...aCasa(s), ocupante: null } } } });
      const vazia = casa(tipo, { estoque: { entrada: Object.fromEntries(Object.keys(receita.entra).map((m) => [m, 0])), saida: { ...aCasa(s).estoque.saida } } });
      // a casa de colheita nao tem o que colher: o campo da prova nao tem roca, mata nem veio
      const semNada = { ...vazia, recursos: {} };
      const soColhe = Object.entries(receita.modos?.porModo ?? {}).find(([, m]) => !m.planta)?.[0];
      // o lenhador que planta tem trabalho no chao limpo: ele so fica sem insumo no modo de so cortar
      if (soColhe !== undefined) expect(placaEm(step(semNada, [])), `${tipo} planta`).toBeNull();
      linha['sem-insumo'] = placaEm(step(soColhe === undefined ? semNada : mudar(semNada, { producao: { ...aCasa(semNada).producao!, modo: soColhe } }), []));
      const primeira = Object.keys(receita.sai)[0]!;
      const lotada = mudar(casa(tipo), { estoque: { entrada: aCasa(casa(tipo)).estoque.entrada, saida: { ...aCasa(s).estoque.saida, [primeira]: gameData.producao.estoqueInternoPorPredio.saida } }, producao: { ...aCasa(s).producao!, progresso: receita.ticksDoCiclo, ...(receita.escolheSaida ? { escolha: { ...aCasa(s).producao!.escolha!, emCurso: primeira } } : {}) } });
      if (receita.colheita === null) linha['saida-cheia'] = placaEm(step(lotada, []));
      if (receita.escolheSaida) linha['sem-encomenda'] = placaEm(step(casa(tipo, { producao: { progresso: 0, plantio: null, escolha: { cota: Object.fromEntries(Object.keys(receita.sai).map((m) => [m, 0])), proxima: 0 } } }), []));
      tabela[tipo] = linha;
      const falta = Object.keys(receita.entra)[0] ?? primeira;
      expect(linha, tipo).toMatchObject({ pausado: 'pausado', 'sem-gente': 'sem-gente', 'sem-insumo': `falta:${falta}` });
      if (receita.colheita === null) expect(linha['saida-cheia'], tipo).toBe(`cheia:${primeira}`);
      if (receita.escolheSaida) expect(linha['sem-encomenda'], tipo).toBe('sem-encomenda');
      const sinais = Object.values(linha);
      expect(new Set(sinais).size, `${tipo}: sinais repetidos`).toBe(sinais.length);
      for (const p of sinais) expect(PLACAS, tipo).toContain(p);
    }
    gravarEvidencia('K-PRODUCAO-CICLO-VISIVEL', { casas: RECEITAS.length, tabela });
  });

  it('a oficina de encomenda pede o insumo da peca pedida, e nao o primeiro da lista', () => {
    const so = (cota: Record<string, number>): GameState => casa('armory_workshop', {
      estoque: { entrada: { leather: 0, timber: 0 }, saida: {} }, producao: { progresso: 0, plantio: null, escolha: { cota, proxima: 0 } },
    });
    expect(placaEm(step(so({ leather_armor: 0, wooden_shield: 2 }), []))).toBe('falta:timber');
    expect(placaEm(step(so({ leather_armor: 2, wooden_shield: 0 }), []))).toBe('falta:leather');
  });

  it('casa com insumo anda, solta fumaca e gira; parada, nem uma coisa nem outra', () => {
    for (const [tipo, receita] of RECEITAS) {
      if (receita.colheita !== null) continue;
      const t = abrirTela(0, lugar.gx, lugar.gy);
      let s = step(casa(tipo), []);
      t.passo(s); t.quadro();
      const v = t.mundo.predios.naTela.get('casa')!;
      expect(v.anda, `${tipo} trabalhando`).toBe(true);
      const antes = { giro: v.giro, nascidas: t.mundo.efeitos.particulas.nascidas };
      for (let i = 0; i < 20; i += 1) { s = step(s, []); t.passo(s); t.quadro(); }
      expect(v.giro, tipo).not.toBe(antes.giro);
      const temChamine = t.mundo.efeitos.particulas.nascidas > antes.nascidas;
      for (const parada of [mudar(s, { pausado: true }), mudar(s, { ocupante: null })]) {
        t.passo(parada); t.quadro();
        const ali = { giro: v.giro, nascidas: t.mundo.efeitos.particulas.nascidas };
        for (let i = 0; i < 10; i += 1) t.quadro();
        expect(v.anda, `${tipo} parada`).toBe(false);
        expect({ giro: v.giro, nascidas: t.mundo.efeitos.particulas.nascidas }, `${tipo} parada`).toEqual(ali);
      }
      if (['bakery', 'metallurgists', 'iron_smithy', 'weapon_smithy', 'armor_smithy'].includes(tipo)) expect(temChamine, `${tipo} sem fumaca`).toBe(true);
    }
  });

  it('a moenda so gira com a cana em casa: no descanso e no canavial ela para', () => {
    const c = gameData.producao.receitas['wineyard']!.colheita!;
    const em = (progresso: number, fsm: string): boolean => {
      const s = casa('wineyard', { producao: { progresso, plantio: null } });
      const m = s.unidades.porId['mestre']!;
      return oficioDoPredio({ ...s, unidades: { ...s.unidades, porId: { ...s.unidades.porId, mestre: { ...m, fsm } } } }, aCasa(s)).dentro;
    };
    expect(em(0, 'trabalhando')).toBe(false);
    expect(em(c.ticksDeDescanso + 3, 'colhendo')).toBe(false);
    expect(em(c.ticksDeDescanso + c.ticksNoTile, 'trabalhando')).toBe(true);
    const mina = casa('coal_mine');
    expect(oficioDoPredio(mina, aCasa(mina)).dentro).toBe(true);
  });

  it('sem estrada a padaria assa ate encher a saida, e so entao para', () => {
    // nenhuma rua no campo da prova: nada sai da casa
    let s = casa('bakery');
    const teto = gameData.producao.estoqueInternoPorPredio.saida;
    const linha: { tick: number; saida: number; placa: string | null }[] = [];
    for (let i = 0; i < 4000 && causaEm(s) !== 'saida-cheia'; i += 1) {
      // o fuba nao acaba: a causa que sobra e a saida
      s = step(mudar(s, { estoque: { ...aCasa(s).estoque, entrada: { ...aCasa(s).estoque.entrada, flour: 5 } } }), []);
      const saida = aCasa(s).estoque.saida['loaves'] ?? 0;
      if (linha.at(-1)?.saida !== saida || linha.at(-1)?.placa !== placaEm(s)) linha.push({ tick: s.tick, saida, placa: placaEm(s) });
      if (causaEm(s) === null) expect(saida).toBeLessThanOrEqual(teto);
    }
    expect(causaEm(s)).toBe('saida-cheia');
    expect(linha.filter((l) => l.placa !== null)).toHaveLength(1);
    expect(linha.at(-1)).toMatchObject({ placa: 'cheia:loaves' });
    expect(linha.at(-1)!.saida).toBeGreaterThan(teto - 2);
    // aberto o caminho, a saida esvazia e ela volta sozinha
    s = step(mudar(s, { estoque: { ...aCasa(s).estoque, saida: { loaves: 0 } } }), []);
    for (let i = 0; i < 5 && !oficioDoPredio(s, aCasa(s)).anda; i += 1) s = step(s, []);
    expect(oficioDoPredio(s, aCasa(s))).toMatchObject({ anda: true, dentro: true, causa: null });
  });
});
