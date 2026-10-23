import { afterEach, expect, test } from 'vitest';
import atlas from '../assets/sprites/previas/pescador-pintado/fisherman.json';
import { piloto, comPescadorPintado } from '../src/render/pescador-pintado-piloto';
import { pilotos } from '../src/render/pilotos-de-unidades-fontes';
import { registrarPilotosDeUnidades, spriteDeUnidadePiloto } from '../src/render/pilotos-de-unidades';

const tem = (k: string, f: string) => k === piloto.atlas.chave && Object.hasOwn(atlas.frames, f);
afterEach(() => registrarPilotosDeUnidades([]));
test('Pescador exige duplo opt-in, preserva pilotos anteriores e nao duplica unidade', () => {
  for (const q of ['', '?pescadorPintado=1', '?unidadesPiloto=1', '?unidadesPiloto=1&pescadorPintado=0'])
    expect(comPescadorPintado(pilotos, q)).toBe(pilotos);
  const nova = comPescadorPintado(pilotos, '?unidadesPiloto=1&pescadorPintado=1');
  for (const p of pilotos) expect(nova.find(n => n.entrada.id === p.entrada.id)).toBe(p);
  expect(nova.find(n => n.entrada.id === 'fisherman')).toBe(piloto);
  expect(comPescadorPintado(nova, '?unidadesPiloto=1&pescadorPintado=1').filter(p => p.entrada.id === 'fisherman')).toEqual([piloto]);
});
test('andar L/O usa distancia, oito poses e espelho do equipamento inteiro', () => {
  registrarPilotosDeUnidades([piloto]);
  for (let i = 0; i < 8; i++) {
    const l = spriteDeUnidadePiloto('fisherman', 'andar', 'l', (i + .25) / 4, 999, tem);
    const o = spriteDeUnidadePiloto('fisherman', 'andar', 'o', (i + .25) / 4, 0, tem);
    expect(l?.frame).toBe('fisherman/andar/l/' + String(i).padStart(4, '0'));
    expect(l?.espelhar).toBe(false); expect(o?.frame).toBe(l?.frame); expect(o?.espelhar).toBe(true);
  }
  expect(spriteDeUnidadePiloto('fisherman', 'andar', 'l', 2, 0, tem)?.frame).toBe('fisherman/andar/l/0000');
});
test('um quadro ausente devolve ciclo inteiro ao legado; oficio L, carga e outras vistas continuam atuais', () => {
  registrarPilotosDeUnidades([piloto]);
  const falta = (k: string, f: string) => tem(k, f) && f !== 'fisherman/andar/l/0007';
  for (let i = 0; i < 8; i++) expect(spriteDeUnidadePiloto('fisherman', 'andar', 'l', i / 4, 0, falta)).toBeNull();
  for (const d of ['s', 'n', 'ne', 'se', 'so', 'no']) expect(spriteDeUnidadePiloto('fisherman', 'andar', d, 0, 0, tem)).toBeNull();
  for (const acao of ['semear', 'colher', 'carregando', 'trabalhar', 'morrer'])
    expect(spriteDeUnidadePiloto('fisherman', acao, 'l', 0, 0, tem)).toBeNull();
  expect(spriteDeUnidadePiloto('fisherman', 'parado', 'o', 0, 0, tem)?.espelhar).toBe(true);
});

test('atlas DEV possui dezoito quadros, ciclos distintos, margens e densidade2', async () => {
  const { readFileSync } = await import('node:fs'); const { createHash } = await import('node:crypto');
  const { decodePng } = await import('../skills/pianco-sprite-tools/scripts/png-rgba.mjs');
  const { default: registro } = await import('../assets/base/fisherman/ciclos-guiados-previa.json');
  const bytes = readFileSync('assets/sprites/previas/pescador-pintado/fisherman.png'); const png = decodePng(bytes);
  expect([png.width,png.height]).toEqual([2560,960]); expect(Object.keys(atlas.frames)).toHaveLength(18);
  expect(bytes.length).toBe(registro.atlasBytes); expect(createHash('sha256').update(bytes).digest('hex')).toBe(registro.atlasSha256);
  const hashes = []; const workHashes = [];
  for (const [key, value] of Object.entries(atlas.frames)) {
    const f = value.frame; expect([f.w,f.h]).toEqual([320,320]); const out = Buffer.alloc(320*320*4);
    for (let y=0;y<320;y++) out.set(png.data.subarray(((f.y+y)*png.width+f.x)*4,((f.y+y)*png.width+f.x+320)*4),y*320*4);
    const edges = Array.from({length:320},(_,i)=>[out[i*4+3],out[(319*320+i)*4+3],out[i*320*4+3],out[(i*320+319)*4+3]]).flat();
    expect(edges.every(a=>a===0),key).toBe(true);
    const hash = createHash('sha256').update(out).digest('hex');
    if(key.includes('/andar/')) hashes.push(hash);
    if(key.includes('/trabalhar/')) workHashes.push(hash);
    if(key in registro.preservedPreviousRgba) expect(hash).toBe(registro.preservedPreviousRgba[key as keyof typeof registro.preservedPreviousRgba]);
  }
  expect(new Set(hashes).size).toBe(8);expect(new Set(workHashes).size).toBe(8);expect(Object.keys(registro.preservedPreviousRgba)).toHaveLength(9);expect(registro.visualApproval).toBe(false);expect(piloto.entrada.escalaDeExibicao).toBe(.5);expect(piloto.entrada.anchor[1]*320).toBe(276);
});


test('oficio SE/SO usa oito indices a10fps por relogio; um ausente devolve ciclo inteiro ao legado', () => {
  registrarPilotosDeUnidades([piloto]);
  const falta = (k: string, f: string) => tem(k, f) && f !== 'fisherman/trabalhar/se/0007';
  for (let i = 0; i < 8; i++) {
    const se = spriteDeUnidadePiloto('fisherman', 'trabalhar', 'se', 999, i / 10 + .02, tem);
    const so = spriteDeUnidadePiloto('fisherman', 'trabalhar', 'so', 0, i / 10 + .02, tem);
    expect(se?.frame).toBe('fisherman/trabalhar/se/' + String(i).padStart(4, '0'));
    expect(se?.espelhar).toBe(false); expect(so?.frame).toBe(se?.frame);expect(so?.espelhar).toBe(true);
    expect(spriteDeUnidadePiloto('fisherman', 'trabalhar', 'se', 0, i / 10, falta)).toBeNull();
  }
  expect(spriteDeUnidadePiloto('fisherman', 'trabalhar', 'se', 0, .8, tem)?.frame).toBe('fisherman/trabalhar/se/0000');
  for (const d of ['s','n','ne','no','l','o']) expect(spriteDeUnidadePiloto('fisherman','trabalhar',d,0,0,tem)).toBeNull();
  expect(spriteDeUnidadePiloto('fisherman','parado','so',0,0,tem)?.espelhar).toBe(true);
});
