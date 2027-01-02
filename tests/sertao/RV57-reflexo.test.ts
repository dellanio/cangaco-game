import { expect, it } from 'vitest';
import { Color, Matrix4, Mesh, OrthographicCamera, Scene, WebGLRenderTarget } from 'three';
import type { WebGLRenderer } from 'three';
import type { Ambiente } from '../../src/three/sertao/materia/ambiente';
import { reflexoDaVila } from '../../src/three/sertao/mundo/reflexo';

it('reflete o lote conhecido só na chuva e restaura o palco mesmo se o passe falhar', () => {
  const cena = new Scene(), casas = new Mesh(), tropa = new Mesh();
  casas.name = 'casas';
  cena.add(casas, tropa);
  const fundo = new Color('red');
  cena.background = fundo;
  const camera = new OrthographicCamera();
  camera.position.set(4, 8, 12);
  camera.lookAt(0, 0, 0);
  const a = {
    uMolhado: { value: 0 }, uTemReflexo: { value: 0 }, uReflexo: { value: null },
    uVistaRefletida: { value: new Matrix4() },
  } as unknown as Ambiente;
  const passe = reflexoDaVila(cena, a);
  const anterior = new WebGLRenderTarget();
  let alvo = anterior, chamadas = 0, alfa = 1;
  const renderer = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => alvo,
    setRenderTarget(t: WebGLRenderTarget) { alvo = t; },
    getClearAlpha: () => alfa,
    getClearColor: (c: Color) => c.copy(fundo),
    setClearColor(_: unknown, valor: number) { alfa = valor; },
    render(s: Scene, vista: OrthographicCamera) {
      chamadas++;
      expect(s.background).toBeNull();
      expect(vista.position.toArray()).toEqual([4, -8, 12]);
      expect(vista.layers.test(casas.layers)).toBe(true);
      expect(vista.layers.test(tropa.layers)).toBe(false);
      expect(alvo).not.toBe(anterior);
      if (chamadas === 2) throw new Error('interrompido');
    },
  };
  const pintar = () => passe.desenhar(renderer as unknown as WebGLRenderer, camera);
  pintar();
  expect(chamadas).toBe(0);
  a.uMolhado.value = 1;
  pintar();
  expect(a.uTemReflexo.value).toBe(1);
  expect(a.uReflexo.value).toBeTruthy();
  expect(pintar).toThrow('interrompido');
  expect(a.uTemReflexo.value).toBe(0);
  expect(alfa).toBe(1);
  expect(alvo).toBe(anterior);
  expect(cena.background).toBe(fundo);
  expect(renderer.shadowMap.autoUpdate).toBe(true);
  expect(camera.position.y).toBe(8);
  passe.descartar();
  anterior.dispose();
});
