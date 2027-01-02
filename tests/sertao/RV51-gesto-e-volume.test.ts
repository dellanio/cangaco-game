import { expect, it } from 'vitest';
import { OrthographicCamera, Vector3 } from 'three';
import { aproximar, chaoSob, noPlano, projetar, retanguloVisto } from '../../src/three/sertao/visao/camera';
import { comporEntrada } from '../../src/three/sertao/visao/abertura';
import { lerPoses } from '../../src/three/sertao/gente/poses';
import { acervoDoDisco, bytes } from './apoio';
import { abrirEsqueleto, OSSO } from './esqueleto';

for (const [largura, altura] of [[1366, 768], [1920, 1080]] as const) {
  it('RV51 • projeção oblíqua, mira, quatro cantos e zoom em ' + String(largura), () => {
    const v = { x: 30, z: 64, largura, altura, inclinacao: 35, pxPorCelula: 40 };
    const entrada = comporEntrada(v, [14, 19, 24, 30].map(gx => ({ gx, gy: 58 })), true)!;
    const a = entrada.azimute;
    expect(Math.abs(a)).toBeGreaterThan(0.2);
    const vista = { ...v, azimute: a };
    const i = v.inclinacao * Math.PI / 180;
    const cam = new OrthographicCamera(-largura / 80, largura / 80, altura / 80, -altura / 80, 1, 320);
    cam.position.set(v.x + 160 * Math.sin(a) * Math.cos(i), 160 * Math.sin(i), v.z + 160 * Math.cos(a) * Math.cos(i));
    cam.lookAt(v.x, 0, v.z);
    cam.updateMatrixWorld();
    const r = retanguloVisto(vista);
    for (const x of [0, largura]) for (const y of [0, altura]) {
      const canto = noPlano(vista, { x, y }, 0);
      expect(canto.x).toBeGreaterThanOrEqual(r.x0 - 1e-8);
      expect(canto.x).toBeLessThanOrEqual(r.x1 + 1e-8);
      expect(canto.z).toBeGreaterThanOrEqual(r.z0 - 1e-8);
      expect(canto.z).toBeLessThanOrEqual(r.z1 + 1e-8);
    }
    const solo = (x: number, z: number) => 0.01 * (x + z);
    const faixa = { min: 0, max: 2 };
    for (const x of [19.5, 24.5, 30.5]) {
      const z = 58.5, y = solo(x, z);
      const p = projetar(vista, x, y, z);
      const ndc = new Vector3(x, y, z).project(cam);
      expect(p.x).toBeCloseTo((ndc.x + 1) * largura / 2, 6);
      expect(p.y).toBeCloseTo((1 - ndc.y) * altura / 2, 6);
      const zoom = aproximar(vista, p, 61, solo, faixa);
      const alvo = chaoSob(zoom, p, solo, faixa);
      expect(alvo.x).toBeCloseTo(x, 5);
      expect(alvo.z).toBeCloseTo(z, 5);
    }
  });
}

it('RV51 • guardas de vigia variam a cabeça e preservam os pés e o ciclo', () => {
  const pe = acervoDoDisco().poses.pe;
  const antes = abrirEsqueleto(lerPoses(bytes('gente/pe.poses').buffer as ArrayBuffer, 'pe'));
  const depois = abrirEsqueleto(pe);
  for (const nome of ['lamina.parado', 'haste.parado']) {
    const c = pe.clipes[nome]!;
    const alta = pe.guardaAlta!.get(c)!;
    expect(depois.linha(alta, OSSO.cabeca)).not.toEqual(depois.linha(c.de, OSSO.cabeca));
    for (const linha of [c.de, alta]) {
      for (const osso of [OSSO.maoD, OSSO.arma, OSSO.cabeca]) {
        expect(depois.linha(linha, osso)).toEqual(depois.linha(linha + c.quadros, osso));
      }
      for (let k = 0; k < c.quadros; k++) {
        for (const peId of [OSSO.peD, OSSO.peE]) expect(depois.linha(linha + k, peId)).toEqual(antes.linha(c.de + k, peId));
      }
    }
  }
});
