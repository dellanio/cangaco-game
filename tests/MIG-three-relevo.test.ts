import { expect, it } from 'vitest';
import { cameraDoGrid, pontoDoCanvas, projetarTile } from '../src/three/projecao';
import { configureRelief, heightAt, maxHeight } from '../src/three/relief';
import { gameData } from '../src/sim/data';

// The Three.js relief is render-only: picking must still land on the grid cell under the cursor.
it('MIG Three relevo: o clique sobre o relevo volta ao mesmo tile, com zoom e giro', () => {
  expect(gameData.mapa.id).toBe('sertao-128');
  expect(configureRelief()).toBe(true);
  expect(maxHeight()).toBeGreaterThan(1);
  let hilly = 0;
  for (const yaw of [0, 90]) for (const zoom of [0.5, 1, 2]) {
    const c = cameraDoGrid(1180, 900, { gx: 64, gy: 64 }, zoom, yaw);
    for (const t of [{ gx: 60, gy: 62 }, { gx: 70, gy: 58 }, { gx: 64, gy: 71 }, { gx: 55, gy: 66 }]) {
      if (heightAt(t.gx + 0.5, t.gy + 0.5) > 0.5) hilly++;
      const p = projetarTile(c, t, 1180, 900), hit = pontoDoCanvas(c, p.x, p.y, 1180, 900);
      expect(Math.floor(hit.gx)).toBe(t.gx); expect(Math.floor(hit.gy)).toBe(t.gy);
    }
  }
  // The cells tested really sit on raised ground (otherwise the test proves nothing over Y=0).
  expect(hilly).toBeGreaterThan(0);
});
