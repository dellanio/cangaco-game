import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { lerGlb } from '../../src/three/sertao/materia/glb';

const casas = ['farm', 'stables', 'wineyard', 'quarry', 'weapons_workshop', 'woodcutters'];

it.each(casas)('mantém o perfil da cobertura de %s nos três níveis e a perda de palha de perto', (id) => {
  const bytes = readFileSync('public/sertao-novo/predios/' + id + '.glb');
  const modelo = lerGlb(new Uint8Array(bytes).buffer, id);
  expect(modelo.niveis).toHaveLength(3);
  for (const [nivel, g] of modelo.niveis.entries()) {
    expect(g.index!.count / 3).toBeLessThanOrEqual([5000, 1200, 200][nivel]!);
    const dados = g.getAttribute('aDados'), p = g.getAttribute('position'), n = g.getAttribute('normal');
    const aguas = new Set<string>();
    let removiveis = 0;
    let corteSobreCavalete = false;
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) > 0.65 && p.getY(i) > 1 && dados.getX(i) === 10) corteSobreCavalete = true;
      if (dados.getX(i) !== 12 || dados.getY(i) < 0.72 || dados.getY(i) > 0.94) continue;
      if (dados.getW(i) < 1) removiveis++;
      // A direção da queda vem do eixo horizontal dominante. O telheiro
      // de uma água do lenhador é mais suave que a empena da pedreira.
      if (n.getY(i) < 0.35 || p.getY(i) < 0.8) continue;
      const x = n.getX(i), z = n.getZ(i);
      if (Math.abs(x) > Math.abs(z)) aguas.add(x > 0 ? 'leste' : 'oeste');
      else if (z !== 0) aguas.add(z > 0 ? 'sul' : 'norte');
    }
    if (nivel < 2) expect(removiveis).toBeGreaterThan(0);
    if (id === 'woodcutters') {
      expect(corteSobreCavalete).toBe(true);
      expect(aguas).toEqual(new Set(['sul']));
    } else {
      expect(aguas.has('leste') && aguas.has('oeste')).toBe(true);
      if (id !== 'quarry') expect(aguas.has('sul') && aguas.has('norte')).toBe(true);
    }
  }
});
