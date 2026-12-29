// K-TELA-AMEACA-COLADA — a marca da ameaca e pequena, fica junto de quem ameaca, e uma vale pelo trecho da fileira.
import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { ComandoComLado } from '../../src/sim/commands';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { lutaDoBando, marcasDaAmeaca, TRECHO_DA_AMEACA } from '../../src/three/sertao/sinais/luta';
import { meiaDaAmeaca, peDoRisco } from '../../src/three/sertao/sinais/sinais';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';
import { abrirTela } from './apoio';
import type { Tela } from './apoio';

const TIPO: Readonly<Record<string, number>> = { mao: MARCA.ferro, tiro: MARCA.atirador, cavalo: MARCA.cavalo };
interface Posta { readonly tipo: number; readonly x: number; readonly z: number }
function postas(t: Tela): Posta[] {
  const achadas: Posta[] = [];
  t.cena.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry as InstancedBufferGeometry;
    const [forma, de] = [g.getAttribute('iForma'), g.getAttribute('iDe')];
    if (forma === undefined || de === undefined || g.getAttribute('iMais') === undefined) return;
    for (let i = 0; i < g.instanceCount; i += 1) if (Object.values(TIPO).includes(forma.getW(i))) achadas.push({ tipo: forma.getW(i), x: de.getZ(i), z: de.getW(i) });
  });
  return achadas;
}

describe('K-TELA-AMEACA-COLADA', () => {
  it('de perto a marca e pequena; de longe segue o piso de leitura', () => {
    expect(meiaDaAmeaca(80, 'mao')).toBeLessThanOrEqual(0.20);
    expect(meiaDaAmeaca(80, 'tiro')).toBeLessThanOrEqual(0.17);
    expect(meiaDaAmeaca(44, 'cavalo')).toBeLessThanOrEqual(0.17);
  });

  it('60 contra 60: coladas em quem ameaca, nunca duas da mesma classe juntas, e nenhuma ameaca sem marca por perto', () => {
    let s: GameState = step(tropasFrenteAFrente(60, MISTURADA), []);
    const doLado = (l: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === l);
    s = step(s, [0, 1].map((l) => ({ type: 'AttackUnit', unidades: doLado(l), alvo: doLado(1 - l)[0]!, lado: l }) as ComandoComLado));
    const todos = s.unidades.ordem.map((id) => s.unidades.porId[id]!);
    const t = abrirTela(0, todos.reduce((n, u) => n + u.gx, 0) / todos.length, todos.reduce((n, u) => n + u.gy, 0) / todos.length);
    t.passo(s);
    let [ameacas, marcadas] = [0, 0];
    for (let i = 0; i < 240; i += 1) {
      s = step(s, []); t.passo(s);
      if (i % 20 !== 0) continue;
      const mao = doLado(0); t.quadro({ tropa: mao });
      const { sinais } = lutaDoBando(s, mao, t.visao);
      const com = marcasDaAmeaca(s, sinais);
      ameacas += sinais.length; marcadas += com.length;
      const onde = (id: string): { gx: number; gy: number } => s.unidades.porId[id]!;
      const longe = (a: string, b: string): number => Math.hypot(onde(a).gx - onde(b).gx, onde(a).gy - onde(b).gy);
      for (const [n, a] of com.entries()) for (const b of com.slice(n + 1)) if (a.classe === b.classe) expect(longe(a.id, b.id)).toBeGreaterThanOrEqual(TRECHO_DA_AMEACA);
      for (const a of sinais) expect(com.some((b) => b.classe === a.classe && longe(a.id, b.id) < TRECHO_DA_AMEACA), a.id).toBe(true);
      const naTela = postas(t);
      expect(naTela).toHaveLength(com.length);
      for (const a of com) {
        const c = t.mundo.gente.vivos.get(a.id)!;
        const m = naTela.find((p) => p.tipo === TIPO[a.classe] && Math.abs(p.x - c.x1) < 1e-3 && Math.abs(p.z - c.z1 - peDoRisco(c)) <= 0.15);
        expect(m, `${a.id} sem marca colada`).toBeDefined();
      }
    }
    expect(ameacas).toBeGreaterThan(100);
    expect(marcadas).toBeLessThan(ameacas * 0.6);
  }, 60_000);
});
