// K-TELA-TROPA-LEGIVEL — alcance, ameaca, alvo e vida da tropa na mao: a tela pergunta a regra, e so conta o que o lado ve.
import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/sim/commands';
import { noAlcance, noArco } from '../../src/sim/combate';
import { gameData } from '../../src/sim/data';
import type { GameState, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { hpMaximoDoTipo } from '../../src/sim/vida';
import { cobrirAlcance } from '../../src/three/sertao/sinais/alcance';
import { lutaDoBando, rezas, vidaPerdida } from '../../src/three/sertao/sinais/luta';
import { alvoDosComandos } from '../../src/three/sertao/sinais/recibo';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { ordemDoBotaoDireito } from '../../src/ui/ordem-militar';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';

const { largura, altura } = gameData.mapa;
const base = campoVazio();
const canto = campoAberto(base, 28, 14);
const em = (dx: number, dy: number): { gx: number; gy: number } => ({ gx: canto.gx + dx, gy: canto.gy + dy });
const homem = (id: string, tipo: string, lado: number, dx: number, dy: number, direcao: number = LESTE): Unidade => { const t = em(dx, dy); return soldado(id, tipo, lado, t.gx, t.gy, direcao); };
const tudo = { unidade: () => true, predio: () => true };
const correr = (s: GameState, comandos: Command[], passos: number): GameState => { let r = step(s, comandos); for (let i = 1; i < passos; i += 1) r = step(r, []); return r; };

describe('K-TELA-TROPA-LEGIVEL o alcance no chao', () => {
  it('cada celula pintada e uma em que algum atirador acerta, e nenhuma falta', () => {
    for (let direcao = 0; direcao < 8; direcao += 1) {
      const quem = [homem('a', 'bowman', 0, 13, 7, direcao), homem('b', 'crossbowman', 0, 14, 8, direcao)];
      const celulas = new Uint8Array(largura * altura);
      const caixa = cobrirAlcance(quem, largura, altura, celulas)!;
      let erradas = 0; let pintadas = 0;
      for (let gy = 0; gy < altura; gy += 1) for (let gx = 0; gx < largura; gx += 1) {
        const regra = quem.some((u) => noAlcance(u, { gx, gy }) && noArco(u, { gx, gy }));
        const pintada = celulas[gy * largura + gx] === 255;
        if (pintada) pintadas += 1;
        if (pintada !== regra) erradas += 1;
        if (pintada && (gx < caixa.x0 || gx >= caixa.x1 || gy < caixa.z0 || gy >= caixa.z1)) erradas += 1;
      }
      expect(erradas, `frente ${String(direcao)}`).toBe(0);
      expect(pintadas).toBeGreaterThan(20);
    }
  });

  it('a mancha aparece com atirador na mao, some sem ele, e segue a formacao do arrasto', () => {
    const s = step(com(base, homem('a', 'bowman', 0, 6, 7), homem('c', 'militia', 0, 6, 9)), []);
    const tela = abrirTela(0, canto.gx + 10, canto.gy + 7);
    tela.passo(s);
    const { alcance } = tela.mundo.sinais;
    tela.quadro({ tropa: ['c'] });
    expect(alcance.celulas).toBe(0);
    tela.quadro({ tropa: ['a'] });
    const perto = em(12, 7);
    expect(alcance.alcanca(perto.gx, perto.gy)).toBe(true);
    expect(alcance.alcanca(em(8, 7).gx, em(8, 7).gy), 'perto demais').toBe(false);
    // no arrasto, a mancha ja e a do lugar e da frente que ele vai tomar
    tela.quadro({ tropa: ['a'], fileira: { direcao: OESTE, lugares: [{ ...em(20, 7), id: 'a' }] } });
    expect(alcance.alcanca(em(14, 7).gx, em(14, 7).gy)).toBe(true);
    expect(alcance.alcanca(em(26, 7).gx, em(26, 7).gy)).toBe(false);
    // largado o arrasto sem ordem, volta a de onde ele esta
    tela.quadro({ tropa: ['a'] });
    expect(alcance.alcanca(perto.gx, perto.gy)).toBe(true);
    tela.quadro();
    expect(alcance.celulas).toBe(0);
  }, 30_000);
});

describe('K-TELA-TROPA-LEGIVEL ameaca, alvo e vida', () => {
  const inimigo = { ...homem('mau', 'militia', 1, 9, 7, OESTE), hp: 40 };
  const nosso = { ...homem('bom', 'militia', 0, 7, 7), hp: 40 };
  const emLuta = correr(com(base, nosso, inimigo), [{ type: 'AttackUnit', unidades: ['bom'], alvo: 'mau' }], 60);

  it('a ameaca e a memoria do bando, e o alvo e o da ordem; escondido, nenhum dos dois', () => {
    const g = emLuta.grupos!.lista.find((k) => k.membros.includes('bom'))!;
    expect(g.agressores ?? []).toContain('mau');
    const luta = lutaDoBando(emLuta, ['bom'], tudo);
    expect(luta.ameacas).toEqual(g.agressores);
    expect(luta.alvos).toEqual(g.ordem?.tipo === 'atacar-unidade' ? ['mau'] : []);
    expect(lutaDoBando(emLuta, ['bom'], { unidade: (id) => id === 'bom', predio: () => false })).toMatchObject({ ameacas: [], alvos: [] });
    expect(lutaDoBando(emLuta, [], tudo)).toMatchObject({ ameacas: [], alvos: [], atiradores: [] });
  });

  it('o destino da marcha fica no chao, com a frente, enquanto a ordem dura', () => {
    const { x, y } = { x: 16, y: 9 };
    let s = correr(com(base, homem('bom', 'militia', 0, 7, 7)), [{ type: 'MoveUnits', unidades: ['bom'], destino: em(x, y), direcao: OESTE }], 5);
    expect(lutaDoBando(s, ['bom'], tudo).destinos).toEqual([{ ...em(x, y), direcao: OESTE }]);
    expect(lutaDoBando(s, [], tudo).destinos).toEqual([]);
    const tela = abrirTela(0, canto.gx + 8, canto.gy + 7);
    tela.passo(s); tela.quadro({ tropa: ['bom'] });
    const marchando = tela.mundo.sinais.marcas;
    for (let t = 0; t < 200 && s.grupos!.lista[0]!.ordem !== undefined; t += 1) s = step(s, []);
    expect(s.unidades.porId['bom']).toMatchObject(em(x, y));
    expect(lutaDoBando(s, ['bom'], tudo).destinos).toEqual([]);
    tela.passo(s); tela.quadro({ tropa: ['bom'] });
    // o lugar e a seta da frente
    expect(marchando - tela.mundo.sinais.marcas).toBe(2);
  }, 30_000);

  it('a mira diz exatamente o que o botao direito faria', () => {
    const s = step(com(base, nosso, inimigo, homem('padre', 'priest', 0, 6, 7), homem('aliado', 'militia', 2, 8, 9)), []);
    const comTimes: GameState = { ...s, times: { '0': 0, '1': 1, '2': 0 } };
    const mirar = (tropa: string[], sobre: string[], tile = em(9, 7)): string | null => alvoDosComandos(ordemDoBotaoDireito(comTimes, gameData, 0, tropa, tile, sobre).comandos);
    expect(mirar(['bom'], ['mau'])).toBe('mau');
    expect(mirar(['padre'], ['mau'])).toBe('mau');
    expect(mirar(['bom'], ['aliado'], em(8, 9))).toBeNull();
    expect(mirar(['bom'], [], em(15, 10))).toBeNull();
  });

  it('a vida perdida sai da regra; quem nao luta nao tem vida para mostrar', () => {
    const cheia = hpMaximoDoTipo('militia', gameData)!;
    expect(vidaPerdida({ ...nosso, hp: cheia })).toBe(0);
    expect(vidaPerdida({ ...nosso, hp: cheia / 2 })).toBeCloseTo(0.5, 6);
    const { hp: _hp, ...inteiro } = nosso; void _hp;
    expect(vidaPerdida(inteiro)).toBe(0);
    expect(vidaPerdida(homem('civil', 'serf', 0, 1, 1))).toBeNull();
  });

  it('a reza fecha a volta sem nunca andar para tras, e a conversao acaba com ela', () => {
    let s = step(com(base, homem('padre', 'priest', 0, 6, 7), { ...homem('mau', 'militia', 1, 8, 7, OESTE), hp: 40 }), [{ type: 'ConvertUnit', padre: 'padre', alvo: 'mau' }]);
    const curva: number[] = [];
    for (let t = 0; t < 900 && s.unidades.porId['mau']?.lado === 1 && s.unidades.porId['padre'] !== undefined; t += 1) {
      s = step(s, []);
      const r = rezas(s, tudo);
      if (r.length > 0) { expect(r[0]!.alvo).toBe('mau'); curva.push(r[0]!.fracao); }
    }
    expect(curva.length).toBeGreaterThan(5);
    for (let i = 1; i < curva.length; i += 1) expect(curva[i]!).toBeGreaterThanOrEqual(curva[i - 1]!);
    expect(Math.max(...curva)).toBeLessThanOrEqual(1);
    expect(rezas(s, tudo)).toEqual([]);
    // sem ver o padre, o anel nao o denuncia
    expect(rezas(s, { unidade: (id) => id !== 'padre', predio: () => true })).toEqual([]);
  });

  it('na tela, ameaca, alvo e mira somam sinais, e o ferido só mostra a vida ao ser selecionado', () => {
    const tela = abrirTela(0, canto.gx + 8, canto.gy + 7);
    tela.passo(emLuta);
    tela.quadro();
    const semTropa = tela.mundo.sinais.marcas;
    tela.quadro({ tropa: ['bom'] });
    const comTropa = tela.mundo.sinais.marcas;
    expect(comTropa).toBeGreaterThanOrEqual(semTropa + 3);
    expect(tela.mundo.sinais.luta.ameacas).toEqual(['mau']);
    const visao = criarVisaoLocal(0);
    visao.sincronizar(emLuta);
    // Ferir sem selecionar não deve acrescentar barras ao campo de batalha.
    let s = emLuta;
    for (let t = 0; t < 40; t += 1) { s = step(s, []); tela.passo(s); if (s.events.some((e) => e.type === 'unit-struck' && e.acertou)) break; }
    tela.passo({ ...s, unidades: { ...s.unidades, porId: { ...s.unidades.porId, bom: { ...s.unidades.porId['bom']!, hp: 1 } } } });
    tela.quadro();
    expect(tela.mundo.sinais.marcas).toBe(semTropa);
    tela.quadro({ tropa: ['bom'] });
    expect(tela.mundo.sinais.marcas).toBeGreaterThan(semTropa);
    tela.quadro({ tropa: [] });
    expect(tela.mundo.sinais.marcas).toBe(semTropa);
  }, 30_000);
});
