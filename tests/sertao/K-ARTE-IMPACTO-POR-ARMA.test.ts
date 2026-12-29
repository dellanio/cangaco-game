// K-ARTE-IMPACTO-POR-ARMA — bala, pedra, facao e ferrao deixam marcas diferentes, e o tiro que erra so marca o chao atras de quem escapou.
import type { InstancedBufferGeometry, Mesh, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { golpesAVista, lerGolpes } from '../../src/three/sertao/efeitos/golpes';
import { JEITO } from '../../src/three/sertao/efeitos/particulas';
import { forcaEm, RECEITA } from '../../src/three/sertao/efeitos/receitas';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { gravarEvidencia } from '../helpers/evidence';
import { abrirTela } from './apoio';

interface Nascida { readonly x: number; readonly y: number; readonly z: number; readonly jeito: number }
function nascidas(cena: Scene, agora: number): Nascida[] {
  const lista: Nascida[] = [];
  cena.traverse((o) => {
    const g = (o as Mesh).geometry as InstancedBufferGeometry | undefined;
    const [onde, forma] = [g?.getAttribute('iOnde'), g?.getAttribute('iForma')];
    if (g?.getAttribute('iRumo') === undefined || onde === undefined || forma === undefined) return;
    for (let i = 0; i < onde.count; i += 1) if (Math.abs(onde.getW(i) - agora) < 1e-3) lista.push({ x: onde.getX(i), y: onde.getY(i), z: onde.getZ(i), jeito: forma.getZ(i) });
  });
  return lista;
}

describe('K-ARTE-IMPACTO-POR-ARMA', () => {
  it('o furo se ve no chao por dois segundos de jogo, e depois some', () => {
    const { cova } = RECEITA;
    for (let t = 0; t <= 2; t += 0.1) expect(forcaEm(cova, t / cova.vida), `${t.toFixed(1)} s`).toBeGreaterThanOrEqual(0.3);
    expect(cova.vida).toBeLessThanOrEqual(3);
    expect(forcaEm(cova, 1)).toBe(0);
  });

  it('60 contra 60: cada acerto da a marca da arma dele, cada tiro perdido da um furo, e nada mais', () => {
    let s: GameState = step(tropasFrenteAFrente(60, MISTURADA), []);
    const doLado = (l: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === l);
    s = step(s, [0, 1].map((l) => ({ type: 'AttackUnit' as const, unidades: doLado(l), alvo: doLado(1 - l)[0]!, lado: l })));
    const todos = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
    const t = abrirTela(0, todos.reduce((n, u) => n + u.gx, 0) / todos.length, todos.reduce((n, u) => n + u.gy, 0) / todos.length);
    t.passo(s); t.quadro();
    const vistos = { bala: 0, pedra: 0, erro: 0, chao: 0 };
    for (let i = 0; i < 400; i += 1) {
      const antes = s; s = step(s, []); t.passo(s);
      const golpes = golpesAVista(lerGolpes(antes, s), t.visao);
      const novas = nascidas(t.cena, t.mundo.ambiente.uTempo.value);
      const de = (jeito: number): Nascida[] => novas.filter((m) => m.jeito === jeito);
      const acertos = golpes.filter((g) => g.tipo === 'acerto' && g.arma !== 'corpo');
      const balas = acertos.filter((g) => g.arma === 'virote').length;
      expect(de(JEITO.jato)).toHaveLength(balas);
      expect(de(JEITO.quebra)).toHaveLength(acertos.length - balas);
      const perdidos = golpes.filter((g) => (g.tipo === 'erro' && g.arma !== 'corpo') || g.tipo === 'chao');
      // o furo cai um pouco adiante: se ali e escuro para este lado, ele nao nasce
      const furos = de(JEITO.cova);
      expect(furos.length).toBeLessThanOrEqual(perdidos.length);
      for (const m of furos) {
        expect(t.visao.vejo(m.x, m.z)).toBe(true);
        expect(m.y).toBeCloseTo(t.mundo.alturas.em(m.x, m.z), 4);
        // atras do alvo no rumo do tiro, e a menos de uma celula dele; o tiro que caiu no vazio fura onde caiu
        expect(perdidos.some((g) => { const [vx, vz] = [m.x - g.x, m.z - g.z]; const longe = Math.hypot(vx, vz); return g.tipo === 'chao' ? longe < 0.1 : longe < 0.7 && vx * g.dx + vz * g.dz > 0.4; })).toBe(true);
      }
      // sem escuro em volta, todo tiro perdido tem o furo dele
      if (perdidos.every((g) => [-0.7, 0, 0.7].every((a) => [-0.7, 0, 0.7].every((b) => t.visao.vejo(g.x + a, g.z + b))))) expect(furos).toHaveLength(perdidos.length);
      vistos.bala += balas; vistos.pedra += acertos.length - balas;
      for (const g of perdidos) vistos[g.tipo === 'erro' ? 'erro' : 'chao'] += 1;
      t.quadro();
    }
    gravarEvidencia('K-ARTE-IMPACTO-POR-ARMA', vistos);
    for (const [nome, n] of Object.entries(vistos)) if (nome !== 'chao') expect(n, nome).toBeGreaterThan(5);
  }, 60_000);
});
