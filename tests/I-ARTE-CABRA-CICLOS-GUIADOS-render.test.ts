import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, expect, test } from 'vitest';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import atlas from '../assets/sprites/previas/cabra-pintado/militia.json';
import registro from '../assets/base/militia/ciclos-guiados-previa.json';
import { comCabraPintado, piloto } from '../src/render/cabra-pintado-piloto';
import { pilotos as anteriores } from '../src/render/pilotos-de-unidades-fontes';
import { comPedreiroPixelPintado } from '../src/render/pedreiro-pixel-pintado-piloto';
import { registrarPilotosDeUnidades, sombraDoPiloto, spriteDeUnidadePiloto } from '../src/render/pilotos-de-unidades';

const tem = (chave: string, frame: string) => chave === piloto.atlas.chave && Object.hasOwn(atlas.frames, frame);
afterEach(() => registrarPilotosDeUnidades([]));

test('Cabra exige duplo opt-in e preserva Pedreiro e Lenhador ao compor pilotos', () => {
  for (const busca of ['', '?cabraPintado=1', '?unidadesPiloto=1', '?unidadesPiloto=1&cabraPintado=0'])
    expect(comCabraPintado(anteriores, busca)).toBe(anteriores);
  const pedreiro = comPedreiroPixelPintado(anteriores, '?unidadesPiloto=1&pedreiroPixelPintado=1');
  const nova = comCabraPintado(pedreiro, '?unidadesPiloto=1&cabraPintado=1');
  expect(nova.find(p => p.entrada.id === 'militia')).toBe(piloto);
  for (const antigo of pedreiro) expect(nova.find(p => p.entrada.id === antigo.entrada.id)).toBe(antigo);
  expect(comCabraPintado(nova, '?unidadesPiloto=1&cabraPintado=1').filter(p => p.entrada.id === 'militia')).toEqual([piloto]);
});

test('ataque percorre os oito quadros em800ms pelo tempo e nao pela distancia', () => {
  registrarPilotosDeUnidades([piloto]);
  const frames = Array.from({ length: 8 }, (_, i) => spriteDeUnidadePiloto('militia', 'atacar', 's', 999, (i + .25) / 10, tem));
  expect(new Set(frames.map(f => f?.frame)).size).toBe(8);
  for (const [i, f] of frames.entries()) {
    expect(f?.frame).toBe('militia/atacar/s/' + String(i).padStart(4, '0'));
    expect(f?.espelhar).toBe(false);
  }
  expect(spriteDeUnidadePiloto('militia', 'atacar', 's', 0, .8, tem)?.frame).toBe(frames[0]?.frame);
  expect(spriteDeUnidadePiloto('militia', 'atacar', 's', 0, .525, tem)?.frame).toBe(frames[5]?.frame);
});

test('falta de um unico quadro impede qualquer parte do novo ciclo; demais acoes ficam no fallback', () => {
  registrarPilotosDeUnidades([piloto]);
  const incompleto = (chave: string, frame: string) => tem(chave, frame) && !frame.endsWith('0007');
  for (let i = 0; i < 8; i++) expect(spriteDeUnidadePiloto('militia', 'atacar', 's', 0, (i + .25) / 10, incompleto)).toBeNull();
  for (const d of ['n', 'ne', 'l', 'se', 's', 'so', 'o', 'no']) {
    if (!['l', 'o'].includes(d)) expect(spriteDeUnidadePiloto('militia', 'andar', d, 0, 0, tem)).toBeNull();
    expect(spriteDeUnidadePiloto('militia', 'morrer', d, 0, 0, tem)).toBeNull();
    if (d !== 's') expect(spriteDeUnidadePiloto('militia', 'atacar', d, 0, 0, tem)).toBeNull();
  }
  expect(spriteDeUnidadePiloto('militia', 'parado', 's', 0, 99, tem)?.frame).toBe('militia/parado/s/0000');
});

test('atlas final conserva escala2, margem em todos os dezoito quadros e oito imagens distintas por ciclo', () => {
  const bytes = readFileSync('assets/sprites/previas/cabra-pintado/militia.png');
  const png = decodePng(bytes);
  expect([png.width, png.height]).toEqual([2560, 960]);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(registro.atlasSha256);
  expect(bytes.length).toBe(registro.atlasBytes);
  expect(Object.keys(atlas.frames)).toHaveLength(18);
  const hashes: string[] = []; const walkHashes: string[] = [];
  for (const [key, value] of Object.entries(atlas.frames)) {
    const r = value.frame;
    expect([r.w, r.h]).toEqual([320, 320]);
    const out = Buffer.alloc(r.w * r.h * 4);
    for (let y = 0; y < r.h; y++) out.set(png.data.subarray(((r.y + y) * png.width + r.x) * 4, ((r.y + y) * png.width + r.x + r.w) * 4), y * r.w * 4);
    for (let i = 0; i < 320; i++) {
      expect(out[i * 4 + 3]).toBe(0); expect(out[(319 * 320 + i) * 4 + 3]).toBe(0);
      expect(out[(i * 320) * 4 + 3]).toBe(0); expect(out[(i * 320 + 319) * 4 + 3]).toBe(0);
    }
    if (key.includes('/atacar/')) hashes.push(createHash('sha256').update(out).digest('hex'));
    if (key.includes('/andar/')) walkHashes.push(createHash('sha256').update(out).digest('hex'));
  }
  expect(new Set(hashes).size).toBe(8);
  expect(new Set(walkHashes).size).toBe(8);
  expect(piloto.entrada.escalaDeExibicao).toBe(.5);
  expect(piloto.entrada.tamanho.map(n => n * .5)).toEqual([160, 160]);
  expect(piloto.entrada.anchor[1] * 320).toBe(276);
  registrarPilotosDeUnidades([piloto]);
  expect(sombraDoPiloto(piloto.atlas.chave)?.ponto).toEqual([160, 276]);
  expect(registro.visualApproval).toBe(false);
  expect(Object.keys(registro.preservedFramesRgba)).toHaveLength(9);
  for (const [key, hash] of Object.entries(registro.preservedFramesRgba)) {
    const r = atlas.frames[key as keyof typeof atlas.frames].frame;
    const out = Buffer.alloc(r.w * r.h * 4);
    for (let y = 0; y < r.h; y++) out.set(png.data.subarray(((r.y + y) * png.width + r.x) * 4, ((r.y + y) * png.width + r.x + r.w) * 4), y * r.w * 4);
    expect(createHash('sha256').update(out).digest('hex'), key).toBe(hash);
  }
});

 test('andar L/O usa distancia, espelha equipamento inteiro e nao mistura ciclos incompletos', () => {
  registrarPilotosDeUnidades([piloto]);
  for (let i = 0; i < 8; i++) {
    const l = spriteDeUnidadePiloto('militia', 'andar', 'l', (i + .25) / 4, 999, tem);
    const o = spriteDeUnidadePiloto('militia', 'andar', 'o', (i + .25) / 4, 0, tem);
    expect(l?.frame).toBe('militia/andar/l/' + String(i).padStart(4, '0'));
    expect(l?.espelhar).toBe(false); expect(o?.frame).toBe(l?.frame); expect(o?.espelhar).toBe(true);
    const falta = (k: string, f: string) => tem(k, f) && f !== 'militia/andar/l/0007';
    expect(spriteDeUnidadePiloto('militia', 'andar', 'l', i / 4, 0, falta)).toBeNull();
  }
  expect(spriteDeUnidadePiloto('militia', 'andar', 'l', 2, 0, tem)?.frame).toBe('militia/andar/l/0000');
 });
