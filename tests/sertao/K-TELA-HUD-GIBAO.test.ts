// K-TELA-HUD-GIBAO — as contas da HUD: o que ela cobre, a camera que tira a beira do mapa de baixo dela, e a tropa por tipo.
import { describe, expect, it, vi } from 'vitest';
import type { GameState } from '../../src/sim/state';
import { hpMaximoDoTipo } from '../../src/sim/vida';
import { copa, tilesDoRecurso } from '../../src/three/sertao/interface/arte-do-minimapa';
import { cheioDoTrilho, motivoDeTodas, ordemDoMenu, partirAndamento } from '../../src/three/sertao/interface/arrumacao';
import { cobertoPelaHud, corDaVida, tropaPorTipo } from '../../src/three/sertao/interface/hud-gibao';
import { dentroDoMapa, INCLINACAO_INICIAL, NADA_COBERTO, projetar } from '../../src/three/sertao/visao/camera';
import { gameData } from '../../src/sim/data';

vi.mock('../../src/three/sertao/interface/icones', () => ({ iconeDoRecurso: () => null }));

const r = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
const mapa = { largura: 128, altura: 128 };

describe('K-TELA-HUD-GIBAO', () => {
  it('cada beira conta a ilha que mais entra na janela, e sem ilha nada e coberto', () => {
    const c = cobertoPelaHud({ largura: 1920, altura: 1080 }, { cima: [r(500, 0, 1400, 72)], esquerda: [r(12, 10, 312, 92), r(14, 700, 210, 764)], baixo: [r(10, 770, 310, 1070), r(520, 840, 1580, 1070)], direita: [r(1788, 690, 1910, 1070)] });
    expect(c).toEqual({ cima: 72, esquerda: 312, baixo: 310, direita: 132 });
    expect(cobertoPelaHud({ largura: 800, altura: 600 }, { cima: [], esquerda: [], baixo: [], direita: [] })).toEqual(NADA_COBERTO);
  });
  it('com a mesa aberta, a camera tira os quatro cantos do mapa de baixo da HUD, em todo zoom e nas duas janelas', () => {
    const coberto = { cima: 72, esquerda: 312, baixo: 310, direita: 132 };
    for (const [largura, altura] of [[1366, 768], [1920, 1080]] as const) for (const pxPorCelula of [22, 44, 90]) for (const [x, z] of [[-99, -99], [999, -99], [-99, 999], [999, 999]] as const) {
      const v = dentroDoMapa({ x, z, pxPorCelula, inclinacao: INCLINACAO_INICIAL, largura, altura }, mapa, coberto);
      const p = projetar(v, x < 0 ? 0.5 : 127.5, 0, z < 0 ? 0.5 : 127.5);
      const onde = `${String(largura)} ${String(pxPorCelula)} ${String(x)},${String(z)}`;
      expect(p.x, onde).toBeGreaterThan(coberto.esquerda); expect(p.x, onde).toBeLessThan(largura - coberto.direita);
      expect(p.y, onde).toBeGreaterThan(coberto.cima); expect(p.y, onde).toBeLessThan(altura - coberto.baixo);
    }
  });
  it('sem nada coberto, a camera e a de antes', () => {
    const v = { x: 3, z: 120, pxPorCelula: 44, inclinacao: INCLINACAO_INICIAL, largura: 1500, altura: 900 };
    expect(dentroDoMapa(v, mapa, NADA_COBERTO)).toEqual(dentroDoMapa(v, mapa));
  });
  it('o motivo que vale para todos sai uma vez; com um diferente, cada um diz o seu', () => {
    expect(motivoDeTodas(['sem recruta', 'sem recruta', 'sem recruta'])).toBe('sem recruta');
    expect(motivoDeTodas(['sem recruta', 'falta Facao'])).toBeNull();
    expect(motivoDeTodas(['sem recruta', null])).toBeNull();
    expect(motivoDeTodas(['sem recruta'])).toBeNull();
    expect(motivoDeTodas([])).toBeNull();
  });
  it('o menu abre pela acao principal, e o continuar apagado vai para o fim', () => {
    const acoes = ['aprender', 'continuar', 'novo', 'amigos', 'carregar', 'ajuda', 'opcoes'];
    expect(ordemDoMenu(acoes, false)).toEqual(['novo', 'aprender', 'amigos', 'carregar', 'ajuda', 'opcoes', 'continuar']);
    expect(ordemDoMenu(acoes, true)).toEqual(['continuar', 'novo', 'aprender', 'amigos', 'carregar', 'ajuda', 'opcoes']);
  });
  it('o andamento do objetivo sai do texto; sem andamento o texto fica como esta', () => {
    expect(partirAndamento('Derrube o acampamento do Cabo Branco (caíram 0 de 2 prédios)')).toEqual({ objetivo: 'Derrube o acampamento do Cabo Branco', andamento: 'caíram 0 de 2 prédios' });
    expect(partirAndamento('Tome o ancoradouro')).toBeNull();
    expect(partirAndamento('Tome o forte (o velho)')).toBeNull();
  });
  it('a mata do minimapa vem do estado, e a copa de um lugar e sempre a mesma', () => {
    const recursos = { '3,4': { tipo: 'tree' }, '5,6': { tipo: 'rock' }, '10,2': { tipo: 'tree' } };
    expect(tilesDoRecurso(recursos, 'tree')).toEqual([{ x: 3, y: 4 }, { x: 10, y: 2 }]);
    for (const p of [{ x: 3, y: 4 }, { x: 10, y: 2 }, { x: 127, y: 127 }]) {
      const c = copa(p);
      expect(copa(p)).toEqual(c);
      expect(c.raio).toBeGreaterThanOrEqual(0.75); expect(c.raio).toBeLessThanOrEqual(1.3);
      expect(Math.max(Math.abs(c.dx), Math.abs(c.dy))).toBeLessThanOrEqual(0.5);
    }
  });
  it('o trilho enche na proporcao do valor', () => {
    expect([cheioDoTrilho(0, 0, 1), cheioDoTrilho(0.25, 0, 1), cheioDoTrilho(7, 5, 9), cheioDoTrilho(3, 3, 3), cheioDoTrilho(9, 0, 5)]).toEqual([0, 25, 50, 0, 100]);
  });
  it('a tropa vem por tipo, com quantos e a vida media; quem morreu nao conta', () => {
    const maximo = hpMaximoDoTipo('militia', gameData) ?? 0;
    const porId = { a: { tipo: 'militia', hp: maximo }, b: { tipo: 'militia', hp: maximo / 2 }, c: { tipo: 'bowman' } };
    const lista = tropaPorTipo({ unidades: { porId } } as unknown as GameState, ['a', 'c', 'b', 'morto'], gameData);
    expect(lista).toEqual([{ tipo: 'militia', homens: 2, vida: 0.75 }, { tipo: 'bowman', homens: 1, vida: 1 }]);
    expect([1, 0.51, 0.5, 0.26, 0.25, 0].map(corDaVida)).toEqual(['verde', 'verde', 'ambar', 'ambar', 'vermelho', 'vermelho']);
  });
});
