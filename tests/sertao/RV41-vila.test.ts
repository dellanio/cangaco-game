import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import type { GameState } from '../../src/sim/state';
import { abrirTela } from './apoio';

it('RV41 • os trinta lotes e seus postos coexistem e animam na mesma vista', () => {
  const { estado } = JSON.parse(readFileSync('docs/refinamento-visual/evidencias/RV41/vila.json', 'utf8')) as { estado: GameState };
  const tipos = Object.values(estado.predios.porId).map(p => p.tipo);
  expect(tipos.sort()).toEqual(gameData.predios.map(p => p.id).sort());
  const tela = abrirTela(0, 31.3, 22, 30);
  try {
    tela.passo(estado);
    tela.quadro();
    const { predios, gente } = tela.mundo;
    expect(predios.naTela.size).toBe(30);
    // O Quartel tem dois personagens de cenário.
    expect(gente.postos).toHaveLength(31);
    const fases = new Map(gente.postos.map(c => [c.id, c.fase0]));
    expect(fases.size).toBe(31);
    tela.passo({ ...estado, tick: estado.tick + 1 });
    tela.quadro();
    expect(gente.postos).toHaveLength(31);
    for (const c of gente.postos) {
      expect(fases.has(c.id)).toBe(true);
      expect(c.fase0, c.nome).not.toBe(fases.get(c.id));
    }
  } finally {
    tela.mundo.descartar();
  }
});

it('RV41 • as quatro águas recebem relevo sem abrir as arestas do espigão', async () => {
  const { BufferGeometry, Float32BufferAttribute } = await import('three');
  const { curvarTelhas } = await import('../../tools/sertao/arte/telhas');
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0,0,0, 1,0,0, .7,.5,-1, .3,.5,-1], 3));
  g.setAttribute('normal', new Float32BufferAttribute(Array(4).fill([0,.8,.6]).flat(), 3));
  g.setAttribute('uv', new Float32BufferAttribute([0,0, 1,0, .7,1, .3,1], 2));
  g.setAttribute('aDados', new Float32BufferAttribute(Array(4).fill([11,.5,1,1]).flat(), 4));
  g.setIndex([0,1,2,0,2,3]);
  const curva = curvarTelhas(g, 1);
  const p = curva.getAttribute('position');
  expect(curva.index!.count).toBe(60);
  expect([4, 5, p.count - 2, p.count - 1].map(i => p.getY(i))).toEqual([0,.5,0,.5]);
  expect(p.getY(8)).toBeGreaterThan(0);
  expect(p.getY(9) - .5).toBeCloseTo(.4 * p.getY(8));
  expect(curvarTelhas(g, 2)).toBe(g);
});
