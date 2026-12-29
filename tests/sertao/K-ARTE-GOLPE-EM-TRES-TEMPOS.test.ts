// K-ARTE-GOLPE-EM-TRES-TEMPOS — todo acerto acende, lasca no rumo do golpe e levanta poeira que assenta.
import type { InstancedBufferGeometry, Mesh, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { golpesAVista, lerGolpes } from '../../src/three/sertao/efeitos/golpes';
import { JEITO } from '../../src/three/sertao/efeitos/particulas';
import { DEPOIS_DO_CLARAO, RECEITA } from '../../src/three/sertao/efeitos/receitas';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { gravarEvidencia } from '../helpers/evidence';
import { abrirTela } from './apoio';

interface Nascida { readonly x: number; readonly z: number; readonly vx: number; readonly vz: number; readonly vida: number; readonly jeito: number; readonly r0: number; readonly r1: number; readonly espera: number }
function nascidas(cena: Scene, agora: number): Nascida[] {
  const lista: Nascida[] = [];
  cena.traverse((o) => {
    const g = (o as Mesh).geometry as InstancedBufferGeometry | undefined;
    const [onde, rumo, forma] = [g?.getAttribute('iOnde'), g?.getAttribute('iRumo'), g?.getAttribute('iForma')];
    if (rumo === undefined || onde === undefined || forma === undefined) return;
    for (let i = 0; i < onde.count; i += 1) {
      const espera = onde.getW(i) - agora;
      if (espera > -1e-3 && espera < 0.6) lista.push({ x: onde.getX(i), z: onde.getZ(i), vx: rumo.getX(i), vz: rumo.getZ(i), vida: rumo.getW(i), jeito: forma.getZ(i), r0: forma.getX(i), r1: forma.getY(i), espera });
    }
  });
  return lista;
}
const igual = (a: number, b: number): boolean => Math.abs(a - b) < 1e-3;

describe('K-ARTE-GOLPE-EM-TRES-TEMPOS', () => {
  it('clarao curto, poeira que nasce depois dele e assenta em 0,8 s, furo pequeno', () => {
    expect(RECEITA.contato.vida).toBeLessThanOrEqual(0.08);
    expect(DEPOIS_DO_CLARAO).toBeGreaterThanOrEqual(RECEITA.contato.vida);
    // a vida de cada poeira varia ate 15%
    expect(DEPOIS_DO_CLARAO + RECEITA.poeiraDoGolpe.vida * 1.15).toBeLessThanOrEqual(0.8);
    expect(RECEITA.cova.r1).toBeLessThanOrEqual(0.18);
  });

  it('60 contra 60: cada acerto tem os tres tempos, e as lascas vao para onde o golpe foi', () => {
    let s: GameState = step(tropasFrenteAFrente(60, MISTURADA), []);
    const doLado = (l: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === l);
    s = step(s, [0, 1].map((l) => ({ type: 'AttackUnit' as const, unidades: doLado(l), alvo: doLado(1 - l)[0]!, lado: l })));
    const todos = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
    const t = abrirTela(0, todos.reduce((n, u) => n + u.gx, 0) / todos.length, todos.reduce((n, u) => n + u.gy, 0) / todos.length);
    t.passo(s); t.quadro();
    let [acertos, soma, medidos] = [0, 0, 0];
    for (let i = 0; i < 500 && medidos < 200; i += 1) {
      const antes = s; s = step(s, []); t.passo(s);
      const golpes = golpesAVista(lerGolpes(antes, s), t.visao).filter((g) => g.tipo === 'acerto');
      const novas = nascidas(t.cena, t.mundo.ambiente.uTempo.value);
      const claroes = novas.filter((m) => m.jeito === JEITO.estrela && igual(m.r1, RECEITA.contato.r1) && m.espera < 1e-3);
      const poeiras = novas.filter((m) => m.jeito === JEITO.poeira && igual(m.r1, RECEITA.poeiraDoGolpe.r1) && igual(m.espera, DEPOIS_DO_CLARAO));
      expect(claroes).toHaveLength(golpes.length);
      expect(poeiras).toHaveLength(golpes.length * 2);
      acertos += golpes.length;
      // so o golpe sem vizinho no mesmo passo: as lascas dele nao se misturam com as de outro
      for (const g of golpes) if (golpes.every((h) => h === g || Math.hypot(h.x - g.x, h.z - g.z) > 0.6)) {
        const dele = novas.filter((m) => m.jeito === JEITO.lasca && igual(m.r0, RECEITA.lasca.r0) && igual(m.vida, RECEITA.lasca.vida) && m.espera < 1e-3 && Math.hypot(m.x - g.x, m.z - g.z) < 0.1);
        if (dele.length === 0) continue;
        const [vx, vz] = [dele.reduce((n, m) => n + m.vx, 0), dele.reduce((n, m) => n + m.vz, 0)];
        soma += (vx * g.dx + vz * g.dz) / Math.max(1e-6, Math.hypot(vx, vz) * Math.hypot(g.dx, g.dz)); medidos += 1;
      }
      t.quadro();
    }
    gravarEvidencia('K-ARTE-GOLPE-EM-TRES-TEMPOS', { acertos, medidos, cosseno: soma / medidos });
    expect(medidos).toBeGreaterThanOrEqual(200);
    expect(soma / medidos).toBeGreaterThanOrEqual(0.7);
  }, 60_000);
});
