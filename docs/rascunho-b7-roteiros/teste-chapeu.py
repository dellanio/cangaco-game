import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
R='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6/'
ed(R+'tests/sertao/K-ARTE-VINTE-E-NOVE-UNIDADES.test.ts',[
("import type { Clipe } from '../../src/three/sertao/gente/poses';\n","import type { Clipe } from '../../src/three/sertao/gente/poses';\nimport { camadaDe } from '../../src/three/sertao/materia/texturas';\n"),
("      tri.forEach((t, i) => { expect(t, `${id} nivel ${String(i)}`).toBeLessThanOrEqual(teto[i]!); });\n    }\n  });\n",
"""      tri.forEach((t, i) => { expect(t, `${id} nivel ${String(i)}`).toBeLessThanOrEqual(teto[i]!); });
    }
  });

  it('palha e chapeu de civil, couro de aba virada e de militar, em todo nivel de detalhe (GDD 9.5)', () => {
    /** Quantos vertices presos a cabeca usam a materia pedida. */
    const naCabeca = (id: string, nivel: number, camada: number): number => {
      const g = acervo.gente.get(id)!.niveis[nivel]!;
      const [dados, ossos] = [g.attributes['aDados']!, g.attributes['aOssos']!];
      let n = 0;
      for (let i = 0; i < dados.count; i += 1) if (ossos.getX(i) === OSSO.cabeca && Math.round(dados.getX(i)) === camada) n += 1;
      return n;
    };
    for (const nivel of [0, 1, 2]) {
      for (const { id } of unidades.civis.tipos) expect(naCabeca(id, nivel, camadaDe('palha')), `${id} nivel ${String(nivel)}`).toBeGreaterThan(0);
      for (const { id } of unidades.militares.tipos) expect(naCabeca(id, nivel, camadaDe('couro')), `${id} nivel ${String(nivel)}`).toBeGreaterThan(0);
      for (const { id } of [...unidades.militares.tipos, ...unidades.mercenarios.tipos]) expect(naCabeca(id, nivel, camadaDe('palha')), `${id} nivel ${String(nivel)}: parece civil`).toBe(0);
    }
  });
"""),
])
