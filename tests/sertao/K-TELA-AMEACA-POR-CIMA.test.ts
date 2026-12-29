// K-TELA-AMEACA-POR-CIMA — a marca de quem ameaca passa por cima dos corpos, tem tamanho que se ve, e a mesa da tropa diz o que ela e.
import type { InstancedBufferGeometry, Material, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { corDoBando } from '../../src/three/sertao/cores';
import { MARCA } from '../../src/three/sertao/materia/marcas';
import { COR_DA_AMEACA, meiaDaAmeaca } from '../../src/three/sertao/sinais/sinais';
import { step } from '../../src/sim/tick';
import { hpMaximoDoTipo } from '../../src/sim/vida';
import { gameData } from '../../src/sim/data';
import { campoAberto, campoVazio, com, OESTE, LESTE, soldado } from '../helpers/campo-de-batalha';
import { abrirTela } from './apoio';
import type { Tela } from './apoio';

const base = campoVazio();
const canto = campoAberto(base, 28, 14);
const em = (id: string, tipo: string, lado: number, dx: number, dy: number, direcao: number): ReturnType<typeof soldado> => soldado(id, tipo, lado, canto.gx + dx, canto.gy + dy, direcao);
const AMEACAS: readonly number[] = [MARCA.ferro, MARCA.atirador, MARCA.cavalo];
const visiveis = (t: Tela): Mesh[] => { const l: Mesh[] = []; t.cena.traverse((o) => { if ((o as Mesh).isMesh && o.visible) l.push(o as Mesh); }); return l; };
const tipos = (m: Mesh): number[] => { const g = m.geometry as InstancedBufferGeometry; const f = g.getAttribute('iForma'); return f === undefined || f.itemSize !== 4 || g.getAttribute('iMais') === undefined ? [] : Array.from({ length: g.instanceCount }, (_, i) => f.getW(i)); };

describe('K-TELA-AMEACA-POR-CIMA a marca', () => {
  const ferido = em('k', 'knight', 1, 13, 9, OESTE);
  const s = step(com(base, em('bom', 'militia', 0, 10, 7, LESTE), em('t', 'bowman', 1, 16, 7, OESTE), { ...ferido, hp: hpMaximoDoTipo('knight', gameData)! * 0.5 }), []);
  const t = abrirTela(0, canto.gx + 12, canto.gy + 8);
  t.passo(s); t.quadro({ tropa: ['bom'] });

  it('se desenha depois de todo corpo e de toda fumaca, sem perguntar a profundidade, e antes da barra da vida', () => {
    const dona = visiveis(t).find((m) => tipos(m).some((n) => AMEACAS.includes(n)))!;
    expect(dona).toBeDefined();
    expect((dona.material as Material).depthTest).toBe(false);
    for (const m of visiveis(t)) if (m !== dona) expect(m.renderOrder).toBeLessThan(dona.renderOrder);
    const ordem = tipos(dona);
    expect(ordem).toContain(MARCA.vida);
    expect(Math.max(...AMEACAS.map((n) => ordem.lastIndexOf(n)))).toBeLessThan(ordem.indexOf(MARCA.vida));
  });

  it('tem nove pontos de largura ou mais em todo zoom', () => {
    for (const px of [80, 44, 30, 22, 14]) for (const [classe, cheio] of [['mao', 0.68], ['tiro', 0.89], ['cavalo', 0.90]] as const) expect(meiaDaAmeaca(px, classe) * 2 * cheio * px, `${classe} a ${String(px)}`).toBeGreaterThanOrEqual(9);
  });

  it('e roxa, longe da cor dos quatro bandos', () => {
    for (let lado = 0; lado < 4; lado += 1) {
      const c = corDoBando(lado);
      expect(Math.hypot(c.r - COR_DA_AMEACA[0], c.g - COR_DA_AMEACA[1], c.b - COR_DA_AMEACA[2]), String(lado)).toBeGreaterThan(0.35);
    }
  });
});
