// O que a tela do sertao novo diz ao jogador, lido do estado real: previa da obra, motivo da recusa, causa da parada e pilhas.
import { describe, expect, it } from 'vitest';
import temaSertao from '../../data/theme-sertao.json';
import type { MotivoDeRecusaDeCampo } from '../../src/sim/campos';
import type { MotivoDeRecusaDeEstrada } from '../../src/sim/estradas';
import type { MotivoDeRecusa } from '../../src/sim/placement';
import type { GameState, PredioCompleto } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import { linhasDaPrevia, textoDaRecusa } from '../../src/three/sertao/interface/etiqueta';
import type { Mao } from '../../src/three/sertao/nucleo/camada';
import { oficioDoPredio } from '../../src/three/sertao/predios/estado';
import { pilhasDaCasa, pontoPadrao, vagasDoArmazem } from '../../src/three/sertao/predios/estoque';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { PLACAS, placaDaCausa } from '../../src/three/sertao/sinais/placas';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { lerPrevia as lerDaVisao } from '../../src/three/sertao/sinais/previa';
import type { Previa } from '../../src/three/sertao/sinais/previa';

const inicial = criarRecorte(7);
const doTipo = (s: GameState, tipo: string): PredioCompleto => {
  const p = s.predios.ordem.map((id) => s.predios.porId[id]!).find((q) => q.tipo === tipo);
  if (p?.estado !== 'completo') throw new Error(`o recorte nao tem ${tipo} pronto`);
  return p;
};
const comPredio = (s: GameState, p: PredioCompleto): GameState => ({ ...s, predios: { ...s.predios, porId: { ...s.predios.porId, [p.id]: p } } });
const mao = (ferramenta: Partial<Mao['ferramenta']>, celula: Mao['celula'], trecho: Mao['trecho'] = null): Mao => ({
  ferramenta: { modo: 'nenhum', predioAtivo: null, culturaAtiva: null, ...ferramenta }, celula, trecho, caixa: null, tropa: [], predioAberto: null, destino: null,
} as unknown as Mao);
const lerPrevia = (s: GameState, m: Mao): Previa | null => { const v = criarVisaoLocal(0); v.sincronizar(s); return lerDaVisao(s, v, m); };

describe('K-ARTE-PILOTO-RECORTE a leitura da tela', () => {
  it('nenhum motivo de recusa da regra fica sem texto', () => {
    // o tipo obriga a lista a acompanhar a regra: motivo novo na sim nao compila aqui
    const todos: Record<MotivoDeRecusa | MotivoDeRecusaDeEstrada | MotivoDeRecusaDeCampo, true> = {
      'predio-desconhecido': true, 'cultura-desconhecida': true, bloqueado: true, 'fase-trancada': true, 'fora-do-mapa': true, sobreposicao: true,
      estrada: true, 'porta-sem-saida': true, colado: true, terreno: true, recurso: true, roca: true,
    };
    for (const motivo of Object.keys(todos)) expect(textoDaRecusa(motivo), motivo).not.toBe(motivo);
    expect(Object.keys(temaSertao.plantaFantasma.recusas).sort()).toEqual(Object.keys(todos).sort());
  });

  it('a previa diz nome, preco e o motivo da regra, sem tocar na partida', () => {
    const antes = hashDoEstado(inicial);
    const cabe = lerPrevia(inicial, mao({ modo: 'predio', predioAtivo: 'inn' }, naVila(38, 35)));
    const roca = lerPrevia(inicial, mao({ modo: 'predio', predioAtivo: 'inn' }, naVila(24, 35)));
    expect(cabe).toMatchObject({ tipo: 'predio', cabe: true, motivo: null });
    expect(roca).toMatchObject({ cabe: false, motivo: 'roca' });
    expect(linhasDaPrevia(roca!)).toEqual({ titulo: temaSertao.predios.inn.nome, preco: 'Tábua 6 · Pedra 5', recusa: 'Tem roça no lugar' });
    expect(hashDoEstado(inicial)).toBe(antes);
  });

  it('a rua mostra as pedras das celulas novas, sem cobrar de novo a que ja existe', () => {
    const trecho = [34, 35, 36, 37].map((gy) => naVila(33, gy));
    expect(lerPrevia(inicial, mao({ modo: 'estrada' }, trecho[3]!, trecho))).toMatchObject({ tipo: 'estrada', cabe: true, pedras: 3 });
  });

  it('sem ferramenta na mao nao ha previa', () => { expect(lerPrevia(inicial, mao({}, naVila(38, 35)))).toBeNull(); });

  it('a casa parada diz a causa e a mercadoria; a que trabalha nao diz nada', () => {
    let s = inicial;
    for (let i = 0; i < 200; i += 1) s = step(s, []);
    const padaria = doTipo(s, 'bakery');
    const vazia: PredioCompleto = { ...padaria, estoque: { entrada: { ...padaria.estoque.entrada, flour: 0 }, saida: { ...padaria.estoque.saida } } };
    const semGente = oficioDoPredio(comPredio(s, { ...vazia, ocupante: null }), { ...vazia, ocupante: null });
    expect(placaDaCausa(semGente.causa, semGente.falta, semGente.cheia)).toBe('sem-gente');
    const pausada: PredioCompleto = { ...vazia, pausado: true };
    expect(placaDaCausa(oficioDoPredio(comPredio(s, pausada), pausada).causa, null, null)).toBe('pausado');
    expect(placaDaCausa('sem-insumo', 'flour', null)).toBe('falta:flour');
    expect(placaDaCausa('saida-cheia', null, 'loaves')).toBe('cheia:loaves');
    expect(placaDaCausa(null, null, null)).toBeNull();
    for (const p of ['pausado', 'sem-gente', 'falta:flour', 'cheia:loaves', 'fome']) expect(PLACAS).toContain(p);
  });

  it('roca crescendo nao e parada; sem roca nenhuma ao alcance, a placa pede o milho', () => {
    // a roca inteira semeada agora: ha milho ao alcance, e nenhum no ponto
    let s: GameState = { ...inicial, recursos: Object.fromEntries(Object.entries(inicial.recursos).map(([k, r]) => [k, r.tipo === 'corn' ? { ...r, semeadoEm: inicial.tick } : r])) };
    for (let i = 0; i < 400; i += 1) s = step(s, []);
    const esperando = oficioDoPredio(s, doTipo(s, 'farm'));
    expect(esperando).toMatchObject({ anda: false, causa: null });
    const semRoca: GameState = { ...s, recursos: Object.fromEntries(Object.entries(s.recursos).filter(([, r]) => r.tipo !== 'corn')) };
    expect(oficioDoPredio(semRoca, doTipo(semRoca, 'farm'))).toMatchObject({ causa: 'sem-insumo', falta: 'corn' });
  });

  it('sem fuba a padaria para por falta dele; com fuba volta sozinha', () => {
    let s = inicial;
    const causas = new Set<string>();
    for (let i = 0; i < 900; i += 1) {
      const p = doTipo(s, 'bakery');
      // a prova corta a entrega na metade: tira o fuba da gaveta e do moinho
      if (i > 250 && i < 600) {
        const m = doTipo(s, 'mill');
        s = comPredio(comPredio(s, { ...p, estoque: { ...p.estoque, entrada: { ...p.estoque.entrada, flour: 0 } } }), { ...m, pausado: true });
      } else if (i === 600) s = comPredio(comPredio(s, { ...doTipo(s, 'mill'), pausado: false }), { ...p, estoque: { ...p.estoque, entrada: { ...p.estoque.entrada, flour: 2 } } });
      s = step(s, []);
      const o = oficioDoPredio(s, doTipo(s, 'bakery'));
      if (i > 250 && i < 600 && o.causa !== null) causas.add(`${o.causa}:${o.falta ?? ''}`);
      if (i > 640 && o.anda) { causas.add('voltou'); break; }
    }
    expect([...causas]).toEqual(['sem-insumo:flour', 'voltou']);
  });

  it('o armazem guarda a vaga de cada mercadoria e mostra no maximo quatro', () => {
    const daCena = doTipo(inicial, 'storehouse');
    const a: PredioCompleto = { ...daCena, estoque: { ...daCena.estoque, saida: { timber: 24, stone: 30, tree_trunk: 4, loaves: 12, wine: 6, gold: 10 } } };
    const vagas = vagasDoArmazem(a, []);
    expect(vagas).toEqual(['stone', 'timber', 'loaves', 'gold']);
    const mais: PredioCompleto = { ...a, estoque: { ...a.estoque, saida: { ...a.estoque.saida, loaves: 90, gold: 3 } } };
    expect(vagasDoArmazem(mais, vagas)).toEqual(['stone', 'timber', 'loaves', 'wine']);
    expect(pilhasDaCasa(a, vagas).map((p) => p.onde)).toEqual(['estoque0', 'estoque1', 'estoque2', 'estoque3']);
  });

  it('pilha sem ponto no modelo nunca tapa a porta do meio', () => {
    for (const largo of [2, 3, 4]) for (const onde of ['entrada0', 'entrada1', 'saida0', 'saida1', 'obra0', 'obra1']) {
      const c = pontoPadrao(onde, largo, 3);
      expect(Math.abs(c.x), `${onde} em ${String(largo)}`).toBeGreaterThan(0.5);
      expect(Math.abs(c.x)).toBeLessThanOrEqual(largo / 2 - 0.2);
    }
  });
});
