import { createHash } from 'node:crypto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import baseline from '../assets/base/stonemason/pixel-pintado-61-hashes.json';
import { afterEach, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import dados from '../assets/sprites/previas/pedreiro-pixel/stonemason.json';
import registro from '../assets/base/stonemason/pixel-pintado-previa.json';
import { piloto, comPedreiroPixelPintado } from '../src/render/pedreiro-pixel-pintado-piloto';
import { pilotos as anteriores } from '../src/render/pilotos-de-unidades-fontes';
import { registrarPilotosDeUnidades, spriteDeUnidadePiloto, sombraDoPiloto } from '../src/render/pilotos-de-unidades';

const tem = (chave: string, quadro: string) => chave === piloto.atlas.chave && Object.hasOwn(dados.frames, quadro);
afterEach(() => registrarPilotosDeUnidades([]));

test('duplo opt-in substitui so o Pedreiro e preserva a lista anterior', () => {
  for (const busca of ['', '?pedreiroPixelPintado=1', '?unidadesPiloto=1', '?unidadesPiloto=1&pedreiroPixelPintado=0']) {
    expect(comPedreiroPixelPintado(anteriores, busca)).toBe(anteriores);
  }
  const nova = comPedreiroPixelPintado(anteriores, '?unidadesPiloto=1&pedreiroPixelPintado=1');
  expect(nova.filter(p => p.entrada.id === 'stonemason')).toEqual([piloto]);
  expect(nova.find(p => p.entrada.id === 'woodcutter')).toBe(anteriores.find(p => p.entrada.id === 'woodcutter'));
  expect(anteriores.find(p => p.entrada.id === 'stonemason')?.atlas.chave).not.toBe(piloto.atlas.chave);
});

test('oito poses inteiras por ciclo acompanham distancia, fecham em dois tiles e espelham equipamento', () => {
  registrarPilotosDeUnidades([piloto]);
  for (const [direcao, canonica, espelhado] of [['l', 'l', false], ['s', 's', false], ['n', 'n', false], ['se', 'se', false], ['o', 'l', true], ['so', 'se', true]] as const) {
    const frames = Array.from({ length: 8 }, (_, i) => spriteDeUnidadePiloto('stonemason', 'andar', direcao, i / 4, 99, tem));
    expect(new Set(frames.map(f => f?.frame)).size).toBe(8);
    for (const [i, frame] of frames.entries()) {
      expect(frame?.frame).toBe(`stonemason/andar/${canonica}/${String(i).padStart(4, '0')}`);
      expect(frame?.espelhar).toBe(espelhado);
    }
    expect(spriteDeUnidadePiloto('stonemason', 'andar', direcao, 2, 0, tem)?.frame).toBe(frames[0]?.frame);
    expect(spriteDeUnidadePiloto('stonemason', 'andar', direcao, .5, 0, tem)?.frame)
      .toBe(spriteDeUnidadePiloto('stonemason', 'andar', direcao, .5, 999, tem)?.frame);
  }
});

test('estados ausentes e textura ausente conservam fallback; repouso cobre as oito direcoes logicas', () => {
  registrarPilotosDeUnidades([piloto]);
  for (const d of ['ne', 'no']) expect(spriteDeUnidadePiloto('stonemason', 'andar', d, 1, 1, tem)).toBeNull();
  for (const d of ['n', 'ne', 'l', 'se', 's', 'o', 'so', 'no']) {
    expect(spriteDeUnidadePiloto('stonemason', 'parado', d, 0, 0, tem)).not.toBeNull();
    for (const a of (['n', 'ne', 'no'].includes(d) ? ['trabalhar', 'morrer'] : [])) expect(spriteDeUnidadePiloto('stonemason', a, d, 1, 1, tem)).toBeNull();
  }
  expect(spriteDeUnidadePiloto('stonemason', 'andar', 'l', 0, 0, () => false)).toBeNull();
  expect(spriteDeUnidadePiloto('serf', 'parado', 's', 0, 0, tem)).toBeNull();
});

test('atlas de 97 quadros conserva densidade2, pe e sombra; nao promete estados ausentes', () => {
  const bytes = readFileSync('assets/sprites/previas/pedreiro-pixel/stonemason.png');
  expect(Object.keys(dados.frames)).toHaveLength(97);
  expect(bytes.readUInt32BE(16)).toBe(dados.meta.size.w);
  expect(bytes.readUInt32BE(20)).toBe(dados.meta.size.h);
  expect(Object.values(dados.frames).every(f => f.frame.w === 192 && f.frame.h === 320)).toBe(true);
  expect(piloto.entrada.escalaDeExibicao).toBe(.5);
  expect(piloto.entrada.tamanho.map(n => n * .5)).toEqual([96, 160]);
  expect(piloto.entrada.anchor[1] * 320).toBe(276);
  registrarPilotosDeUnidades([piloto]);
  expect(sombraDoPiloto(piloto.atlas.chave)?.ponto).toEqual([96, 276]);
  expect(registro.visualApproval).toBe(false);
  expect(registro.missing).toEqual(['andar/ne', 'trabalhar/n', 'trabalhar/ne', 'morrer/n', 'morrer/ne']);
  expect(registro.states.trabalhar).toEqual(['s', 'l', 'se']);
  expect(registro.previousFramesPreserved).toBe(97);
  expect(Object.keys(dados.frames).filter(k => k.includes('/trabalhar/'))).toHaveLength(24);
  expect(Object.keys(dados.frames).filter(k => k.includes('/morrer/'))).toHaveLength(36);
  expect(registro.states.morrer).toEqual(['s', 'l', 'se']);
});

test.each([['s', 's', false], ['l', 'l', false], ['se', 'se', false], ['o', 'l', true], ['so', 'se', true]] as const)('oficio %s percorre oito quadros por tempo e fecha em 800ms sem depender de distancia', (direcao, canonica, espelhado) => {
  registrarPilotosDeUnidades([piloto]);
  const frames = Array.from({ length: 8 }, (_, i) => spriteDeUnidadePiloto('stonemason', 'trabalhar', direcao, 0, (i + .25) / 10, tem));
  expect(new Set(frames.map(f => f?.frame)).size).toBe(8);
  for (const [i, f] of frames.entries()) {
    expect(f?.frame).toBe(`stonemason/trabalhar/${canonica}/${String(i).padStart(4, '0')}`);
    expect(f?.espelhar).toBe(espelhado);
  }
  expect(spriteDeUnidadePiloto('stonemason', 'trabalhar', direcao, 99, .025, tem)?.frame).toBe(frames[0]?.frame);
  expect(spriteDeUnidadePiloto('stonemason', 'trabalhar', direcao, 0, .825, tem)?.frame).toBe(frames[0]?.frame);
});


test.each([['s', 's', false], ['l', 'l', false], ['se', 'se', false], ['o', 'l', true], ['so', 'se', true]] as const)('morte %s tem doze quadros, termina e exige textura completa', (direcao, canonica, espelhado) => {
  registrarPilotosDeUnidades([piloto]);
  const frames = Array.from({ length: 12 }, (_, i) => spriteDeUnidadePiloto('stonemason', 'morrer', direcao, 0, (i + .25) / 10, tem));
  expect(new Set(frames.map(f => f?.frame)).size).toBe(12);
  for (const [i, f] of frames.entries()) {
    expect(f?.frame).toBe(`stonemason/morrer/${canonica}/${String(i).padStart(4, '0')}`);
    expect(f?.espelhar).toBe(espelhado);
  }
  for (const segundos of [1.2, 1.3, 5]) expect(spriteDeUnidadePiloto('stonemason', 'morrer', direcao, 0, segundos, tem)).toBeNull();
  expect(spriteDeUnidadePiloto('stonemason', 'morrer', direcao, 0, .025, (chave, frame) => tem(chave, frame) && !frame.endsWith('/0010'))).toBeNull();
});


test('preserva os61quadros do commit anterior byte a byte e deriva apenas alfa nos quatro fades', () => {
  const png = decodePng(readFileSync('assets/sprites/previas/pedreiro-pixel/stonemason.png'));
  const crop = (key: string) => {
    const r = (dados.frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>)[key]!.frame;
    const out = new Uint8Array(r.w * r.h * 4);
    for (let y = 0; y < r.h; y++) out.set(png.data.subarray(((r.y + y) * png.width + r.x) * 4, ((r.y + y) * png.width + r.x + r.w) * 4), y * r.w * 4);
    return out;
  };
  expect(Object.keys(baseline.frames)).toHaveLength(61);
  for (const [key, hash] of Object.entries(baseline.frames)) expect(createHash('sha256').update(crop(key)).digest('hex')).toBe(hash);
  for (const d of ['s', 'l', 'se']) {
    const source = crop('stonemason/morrer/' + d + '/0007');
    for (const [i, alpha] of [191, 127, 63, 25].entries()) {
      const f = crop('stonemason/morrer/' + d + '/' + String(i + 8).padStart(4, '0'));
      const esperado = source.slice();
      for (let j = 3; j < esperado.length; j += 4) esperado[j] = Math.round(source[j]! * alpha / 255);
      expect(Buffer.from(f).equals(Buffer.from(esperado))).toBe(true);
    }
  }
});
