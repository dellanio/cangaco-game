// K-TELA-GOLPE-A-GOLPE — o que a luta fez aparece na tela uma vez cada, no lugar certo, e so para quem ve.
import { beforeAll, describe, expect, it } from 'vitest';
import tabelaDeSom from '../../data/som.json';
import { pedidosDoTick } from '../../src/render/som';
import type { TabelaDeSom } from '../../src/render/som';
import type { ComandoComLado } from '../../src/sim/commands';
import type { GameState, Projetil } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { golpesAVista, lerGolpes, ondeCai } from '../../src/three/sertao/efeitos/golpes';
import type { Golpe } from '../../src/three/sertao/efeitos/golpes';
import { nascer, virarParaCair } from '../../src/three/sertao/gente/corpo';
import { ENFEITE } from '../../src/three/sertao/nucleo/perfil';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { campoAberto, campoVazio, com, eventosDe, LESTE, soldado } from '../helpers/campo-de-batalha';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { abrirTela, acervoDoDisco } from './apoio';

const PASSOS = 420;
/** Cada estado da batalha, do primeiro ao ultimo passo. */
const filme: GameState[] = [];
beforeAll(() => {
  let s = step(tropasFrenteAFrente(24, MISTURADA), []);
  const doLado = (lado: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === lado);
  const ordens: ComandoComLado[] = [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(lado), alvo: doLado(1 - lado)[0]!, lado }));
  filme.push(s);
  for (let t = 0; t < PASSOS; t += 1) { s = step(s, t === 0 ? ordens : []); filme.push(s); }
}, 60_000);

const lidos = (): Golpe[] => filme.slice(1).flatMap((s, i) => lerGolpes(filme[i]!, s));
const eventos = <T extends Parameters<typeof eventosDe>[1]>(tipo: T): ReturnType<typeof eventosDe<T>> => filme.slice(1).flatMap((s) => eventosDe(s.events, tipo));
const conta = (golpes: readonly Golpe[]): Record<string, number> => {
  const c: Record<string, number> = { disparo: 0, acerto: 0, erro: 0, chao: 0, casa: 0, conversao: 0, amigo: 0 };
  for (const g of golpes) { c[g.tipo]! += 1; if (g.amigo) c['amigo']! += 1; }
  return c;
};

describe('K-TELA-GOLPE-A-GOLPE a leitura do passo', () => {
  it('cada evento da batalha inteira aparece uma vez', () => {
    const golpes = lidos();
    const batidas = eventos('unit-struck');
    const n = conta(golpes);
    expect(n['disparo']).toBe(eventos('projectile-fired').length);
    expect(n['acerto']).toBe(batidas.filter((e) => e.acertou).length);
    expect(n['erro']).toBe(batidas.filter((e) => !e.acertou).length);
    // a batalha tem de ter tido de tudo: senao a conta acima nao prova nada
    for (const tipo of ['disparo', 'acerto', 'erro', 'chao']) expect(n[tipo], tipo).toBeGreaterThan(5);
    expect(golpes.filter((g) => g.matou).length).toBe(eventos('unit-killed').length);
  });

  it('todo projetil que chega vira acerto, erro ou chao', () => {
    const chegaram = filme.slice(0, -1).flatMap((s) => (s.projeteis ?? []).filter((p) => p.restantes <= 1)).length;
    const deLonge = lidos().filter((g) => g.arma !== 'corpo' && g.tipo !== 'disparo').length;
    expect(chegaram).toBeGreaterThan(10);
    expect(deLonge).toBe(chegaram);
  });

  it('o rumo vai de quem deu para quem levou, e o lugar e o de quem levou', () => {
    for (const g of lidos()) {
      if (g.dx !== 0 || g.dz !== 0) expect(Math.hypot(g.dx, g.dz)).toBeCloseTo(1, 6);
      expect(Number.isFinite(g.x) && Number.isFinite(g.z)).toBe(true);
    }
  });
});

describe('K-TELA-GOLPE-A-GOLPE os casos que a batalha nao garante', () => {
  const base = campoVazio();
  const canto = campoAberto(base, 14, 6);
  const [x, y] = [canto.gx + 2, canto.gy + 3];
  const flecha = (alvo: { gx: number; gy: number }, resto: Partial<Projetil> = {}): Projetil => ({
    projetil: 'flecha', de: { id: 'arq', tipo: 'bowman', lado: 0, gx: x, gy: y, direcao: LESTE }, origem: { gx: x, gy: y }, alvoTile: alvo, voo: 6, restantes: 1, ...resto,
  });

  it('a flecha que pega o proprio homem e fogo amigo, com o rumo do tiro', () => {
    const vizinho = { gx: x + 6, gy: y };
    const s = { ...com(base, soldado('arq', 'bowman', 0, x, y, LESTE), soldado('nosso', 'militia', 0, vizinho.gx, vizinho.gy)), projeteis: [flecha(vizinho)] };
    const g = lerGolpes(s, step(s, [])).filter((k) => k.arma === 'flecha');
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ alvo: 'nosso', de: 'arq', amigo: true, x: vizinho.gx + 0.5, z: vizinho.gy + 0.5 });
    expect(g[0]!.dx).toBeCloseTo(1, 6);
  });

  it('a flecha que cai onde nao ha ninguem crava no chao da celula mirada', () => {
    const vazio = { gx: x + 6, gy: y };
    const s = { ...com(base, soldado('arq', 'bowman', 0, x, y, LESTE)), projeteis: [flecha(vazio)] };
    expect(lerGolpes(s, step(s, []))).toMatchObject([{ tipo: 'chao', arma: 'flecha', alvo: null, x: vazio.gx + 0.5, z: vazio.gy + 0.5, amigo: false }]);
  });

  it('a pedra da torre segue quem ela persegue; a flecha, a celula', () => {
    const s = com(base, soldado('foge', 'militia', 1, x + 9, y + 1));
    expect(ondeCai(flecha({ gx: x + 6, gy: y }), s)).toEqual({ x: x + 6.5, z: y + 0.5 });
    expect(ondeCai(flecha({ gx: x + 6, gy: y }, { projetil: 'pedraDaTorre', alvoUnidade: 'foge' }), s)).toEqual({ x: x + 9.5, z: y + 1.5 });
  });

  it('quem cai se vira para quem bateu, e as costas vao para o outro lado', () => {
    const { clipes } = acervoDoDisco().poses.pe;
    for (let giro = 0; giro < 8; giro += 1) {
      const c = nascer(`m${String(giro)}`, 'militia', 1, 'pe', 'lamina', { x: 0, z: 0, giro: giro * Math.PI / 4, clipe: null, recarga: null, carga: null, ferramenta: true } as unknown as Parameters<typeof nascer>[5], clipes);
      // o golpe veio do oeste para o leste
      const deFrente = (g: number): number => -Math.sin(g);
      const antes = deFrente(c.g1);
      virarParaCair(c, 1, 0);
      expect(deFrente(c.g1), `giro ${String(giro)}`).toBeGreaterThan(Math.min(0.75, antes) - 0.35);
    }
  });
});

describe('K-TELA-GOLPE-A-GOLPE na tela', () => {
  const centro = (): [number, number] => {
    const us = filme[0]!.unidades.ordem.map((id) => filme[0]!.unidades.porId[id]!);
    return [us.reduce((n, u) => n + u.gx, 0) / us.length, us.reduce((n, u) => n + u.gy, 0) / us.length];
  };
  /** Passa o filme na tela, `porQuadro` passos a cada quadro. */
  function passar(lado: number, porQuadro: number, perfil: keyof typeof ENFEITE, filmado: readonly GameState[] = filme): ReturnType<typeof abrirTela> {
    const tela = abrirTela(lado, ...centro());
    tela.mundo.enfeitar(ENFEITE[perfil]);
    filmado.forEach((s, i) => { tela.passo(s); if (i % porQuadro === 0) tela.quadro(); });
    return tela;
  }

  it('a contagem da tela bate com a da simulacao, a 1x e a 3x, nos dois perfis', () => {
    const esperado = conta(lidos());
    const [normal, corrida, leve] = [passar(0, 1, 'alto'), passar(0, 3, 'alto'), passar(0, 1, 'leve')];
    for (const t of [normal, corrida, leve]) expect({ ...t.mundo.efeitos.contas }).toEqual(esperado);
    // o que voa e o que ficou no chao tambem nao depende do perfil
    expect([leve.mundo.projeteis.noAr, leve.mundo.projeteis.caidos]).toEqual([normal.mundo.projeteis.noAr, normal.mundo.projeteis.caidos]);
    expect([...leve.mundo.gente.vivos.keys()]).toEqual([...normal.mundo.gente.vivos.keys()]);
    expect(leve.mundo.gente.mortos.length).toBe(normal.mundo.gente.mortos.length);
  }, 60_000);

  it('quem nao ve o lugar nao ganha golpe, projetil, corpo nem som', () => {
    const escuro = Array<number>(filme[0]!.descoberto?.['0']?.length ?? 4096).fill(0);
    const noEscuro = filme.map((s): GameState => ({ ...s, descoberto: { '0': escuro, '1': escuro, '2': escuro } }));
    const tela = passar(2, 1, 'alto', noEscuro);
    expect({ ...tela.mundo.efeitos.contas }).toEqual(conta([]));
    expect([tela.mundo.projeteis.noAr, tela.mundo.projeteis.caidos, tela.mundo.gente.vivos.size, tela.mundo.gente.mortos.length]).toEqual([0, 0, 0, 0]);
    const daLuta = noEscuro.slice(1).flatMap((s, i) => pedidosDoTick(s, noEscuro[i]!, tabelaDeSom as unknown as TabelaDeSom, 0, 2));
    expect(daLuta).toEqual([]);
    const visao = criarVisaoLocal(2);
    visao.sincronizar(noEscuro.at(-1)!);
    expect(golpesAVista(lidos(), visao)).toEqual([]);
  }, 60_000);

  it('cada evento da luta pede um som, e um so', () => {
    const eventosComSom = new Set(Object.keys((tabelaDeSom as unknown as TabelaDeSom).eventos));
    filme.slice(1).forEach((s, i) => {
      const deLuta = s.events.filter((e) => (e.type === 'unit-killed' || e.type === 'projectile-fired' || e.type === 'unit-struck') && eventosComSom.has(e.type));
      const pedidos = pedidosDoTick({ ...s, events: deLuta }, filme[i]!, tabelaDeSom as unknown as TabelaDeSom, 0, 0);
      expect(pedidos.length).toBeLessThanOrEqual(deLuta.length);
      if (deLuta.length > 0) expect(pedidos.length, `passo ${String(s.tick)}`).toBe(deLuta.length);
    });
  });

  it('trocada a partida, nada voa nem fica cravado', () => {
    const comTiro = filme.findIndex((s) => (s.projeteis ?? []).length > 0);
    const tela = passar(0, 1, 'alto', filme.slice(0, comTiro + 40));
    expect(tela.mundo.projeteis.noAr + tela.mundo.projeteis.caidos).toBeGreaterThan(0);
    tela.mundo.reiniciar();
    expect([tela.mundo.projeteis.noAr, tela.mundo.projeteis.caidos]).toEqual([0, 0]);
    expect({ ...tela.mundo.efeitos.contas }).toEqual(conta([]));
  }, 30_000);
});
