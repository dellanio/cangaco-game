import { expect, it } from 'vitest';
import { HemisphereLight, Scene } from 'three';
import { criarLuz } from '../../src/three/sertao/mundo/luz';
import { densidadeDeCapim, manchaDeCapim } from '../../src/three/sertao/mundo/touceiras';

it('RV43 • o capim abre clareiras, engrossa nas margens e mantém o sorteio por célula', () => {
  const campo = Array.from({ length: 1024 }, (_, i) => manchaDeCapim(i % 32, Math.floor(i / 32)));
  const seco = campo.map(m => densidadeDeCapim(m, 0, false));
  expect(seco.filter(d => d === 0).length).toBeGreaterThan(15);
  expect(seco.filter(d => d > 0.8).length).toBeGreaterThan(15);
  expect(campo.every((m, i) => {
    const margem = densidadeDeCapim(m, 1, true);
    const brejo = densidadeDeCapim(m, 1, false);
    return margem <= 1 && margem >= brejo && brejo >= seco[i]! && seco[i]! >= 0;
  })).toBe(true);
  expect(densidadeDeCapim(0.5, 0, true)).toBeGreaterThan(densidadeDeCapim(0.5, 0, false));
});

it('RV43 • a luz refletida no terreiro esfria com a chuva e recupera o tom original', () => {
  const cena = new Scene();
  const luz = criarLuz(cena);
  const ceu = cena.children.find((o): o is HemisphereLight => o instanceof HemisphereLight)!;
  const tom = ceu.groundColor.clone();
  const intensidade = ceu.intensity;
  luz.clima(1);
  expect(ceu.groundColor.r / ceu.groundColor.b).toBeLessThan(tom.r / tom.b);
  expect(ceu.intensity).toBeGreaterThan(intensidade);
  luz.clima(0);
  expect(ceu.groundColor.equals(tom)).toBe(true);
  expect(ceu.intensity).toBe(intensidade);
  luz.descartar();
});
