import { expect, it } from 'vitest';
import { andar, deslocamentoDaGuarda, nascer } from '../../src/three/sertao/gente/corpo';
import { lerPoses } from '../../src/three/sertao/gente/poses';
import { acervoDoDisco, bytes } from './apoio';
import { abrirEsqueleto, distancia, OSSO } from './esqueleto';

const montado = acervoDoDisco().poses.montado;
const original = lerPoses(bytes('gente/montado.poses').buffer as ArrayBuffer, 'montado');
const e = abrirEsqueleto(montado);
const base = abrirEsqueleto(original);

it('o cavalo acompanha a guarda e espanta moscas sem mover selas ou cascos', () => {
  for (const nome of ['monta.parado', 'monta.atacar']) {
    const novo = montado.clipes[nome]!, antigo = original.clipes[nome]!;
    const focinho: number[] = [], cauda: number[] = [];
    for (let i = 0; i <= novo.quadros; i++) {
      const t = i / novo.quadros;
      focinho.push(e.noClipe(novo, t, 20, [0, 0.76, 0.72])[0]);
      cauda.push(e.noClipe(novo, t, 21, [0, 0.28, -0.59])[0]);
      for (const osso of [OSSO.lombo, ...OSSO.cascos, OSSO.arma, OSSO.quadril]) {
        expect(e.linha(novo.de + i, osso)).toEqual(base.linha(antigo.de + i, osso));
      }
      const raiz = e.pivo(19);
      expect(distancia(e.noClipe(novo, t, 19, raiz), base.noClipe(antigo, t, 19, raiz))).toBeLessThan(0.002);
    }
    expect(Math.max(...focinho) - Math.min(...focinho)).toBeGreaterThan(0.08);
    expect(Math.max(...cauda) - Math.min(...cauda)).toBeGreaterThan(0.12);
    for (const osso of [19, 20, 21]) expect(e.linha(novo.de, osso)).toEqual(e.linha(novo.de + novo.quadros, osso));
  }
});

it('os cavaleiros alternam o revés e a ida sem perder o instante de contato', () => {
  const gesto = { clipe: 'atacar', recarga: 8, x: 0, z: 0, giro: 0, carga: null, ferramenta: true };
  const dupla = ['u1', 'u2'].map(id => nascer(id, 'knight', 0, 'montado', 'monta', gesto, montado.clipes));
  for (let volta = 0; volta < 3; volta++) {
    for (let recarga = 8; recarga >= 0; recarga--) {
      for (const c of dupla) andar(c, { ...gesto, recarga }, montado.clipes, 10, false);
      if (recarga === 4) expect(dupla[0]!.fase1 % 0.5).not.toBeCloseTo(dupla[1]!.fase1 % 0.5, 4);
    }
    expect(dupla.map(c => deslocamentoDaGuarda(c, c.clipe))).toEqual([0.5, 0]);
    for (const c of dupla) {
      expect(c.vez).toBe(volta);
      expect(c.fase1 % 0.5).toBeCloseTo(c.clipe.golpe!, 5);
    }
  }
});
