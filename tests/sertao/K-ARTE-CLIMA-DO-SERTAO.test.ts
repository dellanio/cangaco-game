// A chuva sai do tick: a mesma partida chove na mesma hora, so na estacao dela, em pancadas e sem piscar.
import { describe, expect, it } from 'vitest';
import { faseNoTick, pesoDoInverno, ticksDoCiclo } from '../../src/sim/clima';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { chuvaNoTick, molhadoNoTick } from '../../src/three/sertao/efeitos/chuva';
import { abrirTela } from './apoio';

const inverno = (t: number): number => pesoDoInverno(faseNoTick(t));
const chove = (t: number): number => chuvaNoTick(t, inverno(t));

describe('K-ARTE-CLIMA-DO-SERTAO', () => {
  it('na seca nao cai uma gota; no inverno chove e estia, mais de uma vez', () => {
    const n = ticksDoCiclo();
    const doInverno: number[] = [];
    for (let t = 0; t < n; t += 10) {
      const fase = faseNoTick(t)!.id;
      if (fase === 'seca') { expect(chove(t)).toBe(0); expect(molhadoNoTick(t, inverno(t))).toBe(0); }
      if (fase === 'inverno') doInverno.push(chove(t));
    }
    const chovendo = doInverno.filter((c) => c > 0.05).length / doInverno.length;
    expect(chovendo).toBeGreaterThan(0.3);
    expect(chovendo).toBeLessThan(0.75);
    const pancadas = doInverno.filter((c, i) => i > 0 && c > 0.05 && doInverno[i - 1]! <= 0.05).length;
    expect(pancadas).toBeGreaterThanOrEqual(2);
    expect(doInverno[0]).toBe(0);
  });

  it('a chuva engrossa e afina aos poucos, e o chao seca depois dela', () => {
    let secou = false;
    for (let t = 1; t < ticksDoCiclo(); t += 1) {
      expect(Math.abs(chove(t) - chove(t - 1))).toBeLessThan(0.03);
      const m = molhadoNoTick(t, inverno(t));
      expect(m).toBeGreaterThanOrEqual(0.72 * chove(t) - 1e-9);
      if (chove(t) === 0 && m > 0.1) secou = true;
    }
    expect(secou).toBe(true);
  });

  it('a tela segue o tick, e o clima fixado para a prancha volta a seguir quando solto', () => {
    const s = criarRecorte(7);
    const t = abrirTela(0, naVila(36, 34).gx, naVila(36, 34).gy);
    const molhada = Array.from({ length: 3000 }, (_, i) => i).find((i) => chove(i) > 0.8)!;
    t.passo({ ...s, tick: molhada }); t.quadro();
    expect(t.mundo.ambiente.uChuva.value).toBeCloseTo(chove(molhada), 6);
    t.mundo.fixarClima(0); t.quadro();
    expect([t.mundo.ambiente.uChuva.value, t.mundo.ambiente.uMolhado.value]).toEqual([0, 0]);
    t.mundo.fixarClima(1); t.quadro();
    expect(t.mundo.ambiente.uChuva.value).toBe(1);
    t.mundo.fixarClima(null); t.quadro();
    expect(t.mundo.ambiente.uChuva.value).toBeCloseTo(chove(molhada), 6);
  });
});
