// K-ARTE-RISCO-NA-LUTA — quem esta caindo e quem ameaca a tropa se veem no chao, cada um com a forma dele.
import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { faixaDaVida } from '../../src/tela/faixa-da-vida';
import { gameData } from '../../src/sim/data';
import { FSM_EM_CARGA } from '../../src/sim/carga';
import type { GameState, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { hpMaximoDoTipo } from '../../src/sim/vida';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { ameacasDaTropa } from '../../src/three/sertao/sinais/luta';
import { acimaDoChapeu, meiaDaVida } from '../../src/three/sertao/sinais/sinais';
import { campoAberto, campoVazio, com, LESTE, OESTE, soldado } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';
import type { Tela } from './apoio';

const base = campoVazio();
const canto = campoAberto(base, 28, 14);
const homem = (id: string, tipo: string, lado: number, dx: number, dy: number, direcao: number = LESTE): Unidade => soldado(id, tipo, lado, canto.gx + dx, canto.gy + dy, direcao);
const ferido = (u: Unidade, resta: number): Unidade => ({ ...u, hp: hpMaximoDoTipo(u.tipo, gameData)! * resta });
const tudo = { unidade: () => true, predio: () => true };

interface Marca { readonly tipo: number; readonly x: number; readonly z: number; readonly cor: readonly number[]; readonly mais: number }
function marcas(t: Tela, ...tipos: number[]): Marca[] {
  const achadas: Marca[] = [];
  t.cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry as InstancedBufferGeometry;
    const [forma, de, cor, mais] = ['iForma', 'iDe', 'iCor', 'iMais'].map((n) => g.getAttribute(n));
    if (forma === undefined || de === undefined || cor === undefined || mais === undefined) return;
    for (let i = 0; i < g.instanceCount; i += 1) if (tipos.includes(forma.getW(i))) achadas.push({ tipo: forma.getW(i), x: de.getZ(i), z: de.getW(i), cor: [cor.getX(i), cor.getY(i), cor.getZ(i)], mais: mais.getX(i) });
  });
  return achadas;
}

describe('K-ARTE-RISCO-NA-LUTA a vida no chao', () => {
  it('verde, ambar na metade ou menos, vermelha num quarto ou menos: o miliciano a um golpe de cair esta vermelho', () => {
    expect([1, 0.51, 0.5, 0.26, 0.25, 0].map(faixaDaVida)).toEqual(['boa', 'boa', 'meia', 'meia', 'pouca', 'pouca']);
    expect(faixaDaVida(1 / hpMaximoDoTipo('militia', gameData)!)).toBe('pouca');
  });

  it('só a seleção mostra a vida, inclusive cheia, e desmarcar remove as barras sem avançar o jogo', () => {
    const s = step(com(base, ferido(homem('a', 'militia', 0, 4, 7), 0.75), ferido(homem('b', 'bowman', 1, 9, 7, OESTE), 0.5), ferido(homem('c', 'knight', 0, 4, 10), 0.25), homem('d', 'militia', 0, 6, 10), homem('e', 'serf', 0, 7, 10)), []);
    const t = abrirTela(0, canto.gx + 7, canto.gy + 8);
    t.passo(s); t.quadro();
    expect(marcas(t, MARCA.vida)).toHaveLength(0);
    t.quadro({ mira: 'b' });
    expect(marcas(t, MARCA.vida)).toHaveLength(0);
    t.quadro({ tropa: ['d'] });
    expect(marcas(t, MARCA.vida).map((m) => m.mais)).toEqual([1]);
    t.quadro({ tropa: ['a', 'c', 'd'] });
    expect(marcas(t, MARCA.vida).map((m) => m.mais).sort()).toEqual([0.25, 0.75, 1]);
    t.quadro({ tropa: ['a', 'b', 'c', 'e'] });
    const vistas = marcas(t, MARCA.vida);
    expect(vistas).toHaveLength(3);
    for (const [id, resta] of [['a', 0.75], ['b', 0.5], ['c', 0.25]] as const) {
      const c = t.mundo.gente.vivos.get(id)!;
      const barra = vistas.find((m) => Math.abs(m.x - c.x1) < 1e-3 && Math.abs(m.mais - resta) < 1e-3);
      expect(barra, id).toBeDefined();
      // em cima do chapeu de quem se feriu, e nao no pe, que e a cabeca do vizinho do sul
      expect(c.z1 - barra!.z).toBeCloseTo(acimaDoChapeu(c.familia === 'montado'), 3);
    }
    expect(new Set(vistas.map((m) => m.cor.join())).size).toBe(3);
    t.quadro({ tropa: [] });
    expect(marcas(t, MARCA.vida)).toHaveLength(0);
  });

  it('a barra tem o tamanho que se ve, a pe e montado', () => {
    const deitado = Math.sin((52 * Math.PI) / 180);
    for (const [px, larga, alta] of [[44, 18, 4], [22, 10, 3]] as const) for (const montado of [false, true]) {
      const m = meiaDaVida(px, montado);
      expect(m.x * 2 * px).toBeGreaterThanOrEqual(larga);
      expect(m.z * 2 * px * deitado).toBeGreaterThanOrEqual(alta);
    }
  });

  it('o anel da selecao fica inteiro', () => {
    const s = step(com(base, ferido(homem('a', 'militia', 0, 4, 7), 0.25)), []);
    const t = abrirTela(0, canto.gx + 4, canto.gy + 7);
    t.passo(s); t.quadro({ tropa: ['a'] });
    expect(marcas(t, MARCA.anel).map((m) => m.mais)).toEqual([0]);
    expect(marcas(t, MARCA.vida)).toHaveLength(1);
  });
});

describe('K-ARTE-RISCO-NA-LUTA o sinal de quem ameaca', () => {
  const nosso = homem('bom', 'militia', 0, 10, 7);
  const ler = (quem: Unidade, agressores: readonly string[] = [], mais: Partial<GameState> = {}, olho: { unidade(id: string): boolean; predio(id: string): boolean } = tudo): string | null =>
    ameacasDaTropa({ ...com(base, nosso, quem), ...mais }, ['bom'], olho, new Set(agressores))[0]?.classe ?? null;

  it.each([
    ['de mao, longe da briga', homem('x', 'militia', 1, 12, 7, OESTE), [], null],
    ['de mao, brigando com a tropa', homem('x', 'militia', 1, 11, 7, OESTE), ['x'], 'mao'],
    ['de mao, em carga e perto', { ...homem('x', 'militia', 1, 14, 7, OESTE), fsm: FSM_EM_CARGA }, [], 'mao'],
    ['atirador que alcanca, virado para a tropa', homem('x', 'bowman', 1, 16, 7, OESTE), [], 'tiro'],
    ['atirador que alcanca, de costas', homem('x', 'bowman', 1, 16, 7, LESTE), [], null],
    ['atirador de costas que ja atirou nela', homem('x', 'bowman', 1, 16, 7, LESTE), ['x'], 'tiro'],
    ['atirador fora do alcance', homem('x', 'bowman', 1, 27, 7, OESTE), [], null],
    ['cavaleiro perto', homem('x', 'knight', 1, 14, 7, OESTE), [], 'cavalo'],
    ['cavaleiro longe', homem('x', 'knight', 1, 20, 7, OESTE), [], null],
    ['cavaleiro do proprio lado', homem('x', 'knight', 0, 12, 7, OESTE), [], null],
    ['civil do outro lado', homem('x', 'serf', 1, 11, 7, OESTE), [], null],
  ] as const)('%s', (_nome, quem, agressores, classe) => { expect(ler(quem as Unidade, agressores)).toBe(classe); });

  it('aliado e quem esta no escuro nao levam sinal; sem tropa na mao, ninguem', () => {
    const cavalo = homem('x', 'knight', 1, 12, 7, OESTE);
    expect(ler(cavalo, [], { times: { '0': 0, '1': 0 } })).toBeNull();
    expect(ler(cavalo, [], {}, { unidade: () => false, predio: () => true })).toBeNull();
    expect(ameacasDaTropa(com(base, nosso, cavalo), [], tudo, new Set())).toEqual([]);
  });

  it('no chao, cada classe tem a sua forma, e ela some quando a tropa sai da mao', () => {
    const s = step(com(base, nosso, homem('t', 'bowman', 1, 16, 7, OESTE), homem('k', 'knight', 1, 13, 9, OESTE)), []);
    const t = abrirTela(0, canto.gx + 12, canto.gy + 8);
    t.passo(s); t.quadro({ tropa: ['bom'] });
    const x = (id: string): number => t.mundo.gente.vivos.get(id)!.x1;
    expect(marcas(t, MARCA.atirador).map((m) => m.x)).toEqual([x('t')]);
    expect(marcas(t, MARCA.cavalo).map((m) => m.x)).toEqual([x('k')]);
    t.quadro();
    expect(marcas(t, MARCA.atirador, MARCA.cavalo)).toEqual([]);
  });
});
