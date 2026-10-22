import type Phaser from 'phaser';
import { afterEach, expect, test } from 'vitest';
import { criarCamadaDeMortes } from '../src/render/mortes-de-unidades';
import { registrarPilotosDeUnidades } from '../src/render/pilotos-de-unidades';
import { piloto } from '../src/render/pedreiro-pixel-pintado-piloto';
import dados from '../assets/sprites/previas/pedreiro-pixel/stonemason.json';
import legado from '../assets/sprites/units/stonemason/stonemason.json';
import type { MorteVisual } from '../src/render/observacao-de-unidades';
afterEach(() => registrarPilotosDeUnidades([]));

test('camada usa morte pintada com escala/origem, preserva fallback e destroi sem reiniciar', () => {
  registrarPilotosDeUnidades([piloto]);
  let criados = 0, destruidos = 0;
  const images: { x: number; y: number; scaleY: number; displayOriginY: number; frame: { y: number; height: number }; chave: string; espelhado: boolean }[] = [];
  const image = () => {
    criados++;
    const im = {
      x: 0, y: 0, scaleY: 1, displayOriginY: 0, frame: { y: 0, height: 320 }, chave: '', espelhado: false,
      setPosition(x: number, y: number) { this.x = x; this.y = y; return this; },
      setDepth() { return this; },
      setTexture(chave: string) { this.chave = chave; this.frame.height = chave === piloto.atlas.chave ? 320 : 96; return this; },
      setFlipX(v: boolean) { this.espelhado = v; return this; },
      setOrigin(_x: number, y: number) { this.displayOriginY = this.frame.height * y; return this; },
      setScale(s: number) { this.scaleY = s; return this; },
      setVisible() { return this; }, destroy() { destruidos++; },
    };
    images.push(im); return im;
  };
  const cena = { add: { image }, textures: { exists: () => true, get: (chave: string) => ({ has: (frame: string) => Object.hasOwn(chave === piloto.atlas.chave ? dados.frames : legado.frames, frame) }) }, cameras: { main: { worldView: { x: -10000, y: -10000, right: 10000, bottom: 10000 } } } } as unknown as Phaser.Scene;
  const camada = criarCamadaDeMortes(cena, 64);
  const m: MorteVisual = { id: 'cadaver', tipo: 'stonemason', lado: 0, gx: 10, gy: 10, direcao: 'o', tick: 20 };
  const frames = [];
  for (let i = 0; i < 12; i++) {
    const e = camada.atualizar(i === 0 ? [m] : [], 20 + i + .01, 0)[0]!;
    expect(e.sprite).toBe(piloto.atlas.chave); expect(e.quadro).toBe(i);
    expect(e.escalaDeExibicao).toBe(.5); expect(e.peY).toBe(22);
    frames.push(e.frame);
  }
  expect(new Set(frames).size).toBe(12);
  expect(images[0]?.espelhado).toBe(true); expect(images[0]?.displayOriginY).toBe(276);
  expect(camada.atualizar([], 32, 0)).toEqual([]); expect(destruidos).toBe(1);
  expect(camada.atualizar([m], 35, 0)).toEqual([]); expect(criados).toBe(1);
  const n = { ...m, id: 'norte', direcao: 'n' as const, tick: 35 };
  expect(camada.atualizar([n], 35, 0)[0]?.sprite).not.toBe(piloto.atlas.chave);
  expect(camada.atualizar([], 35.5, 0)[0]?.escalaDeExibicao).toBe(1);
  camada.limpar(); expect(camada.quantidade).toBe(0);
});
