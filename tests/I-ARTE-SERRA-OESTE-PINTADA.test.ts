import { describe, expect, it } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import cfg from '../data/serra-oeste-pintada-piloto.json';
import manifest from '../assets/depuracao/pintados/serra-oeste-manifesto.json';

const hash = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const image = (p: string) => decodePng(readFileSync('assets/' + p));
function measure(p: string) { const png = image(p); let x0=png.width,y0=png.height,x1=-1,y1=-1,border=0,area=0; for(let y=0;y<png.height;y++)for(let x=0;x<png.width;x++){const a=png.data[(y*png.width+x)*4+3]!;if(x===0||y===0||x===png.width-1||y===png.height-1)border=Math.max(border,a);if(a>=128){area++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}return{png,x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,border,area} }
describe('I-ARTE-SERRA-OESTE-PINTADA — fontes e composicao regional',()=>{
 itFontes('mede sete fontes/derivados/masters e preserva manifesto normal',()=>{
  expect(cfg.images).toHaveLength(7);expect(manifest.assets).toHaveLength(3);
  expect(hash('assets/manifest.json')).toBe(cfg.normalManifestSha256);
  for(const e of manifest.assets){expect(e.tipo).toBe('interface');for(const k of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k)}
  expect(manifest.assets[0]!.footprint).toEqual([6,7]);expect(manifest.assets[0]!.anchor).toEqual([.5,1120/1152]);
  for(const s of cfg.images){expect(hash('assets/'+s.file)).toBe(s.sha256);expect(hash('assets/'+s.source)).toBe(s.sha256Source);expect(hash('assets/'+s.master)).toBe(s.sha256Master);expect(s.attempt).toBeLessThanOrEqual(2);expect(s.generation).toMatch(/^exec-/);const original=measure(s.source);expect(original.x0).toBeGreaterThanOrEqual(2);expect(original.y0).toBeGreaterThanOrEqual(2);expect(original.x1).toBeLessThan(original.png.width-2);expect(original.y1).toBeLessThan(original.png.height-2);
   for(const[file,f]of[[s.file,1],[s.master,2]]as const){const b=measure(file);expect([b.png.width,b.png.height]).toEqual([s.width*f,s.height*f]);expect(b.y1).toBe(s.foot*f);expect(b.w).toBeLessThanOrEqual(s.maxWidth*f);expect(b.h).toBeGreaterThanOrEqual(s.minHeight*f);expect(b.h).toBeLessThanOrEqual(s.maxHeight*f);expect(b.border).toBe(0);if(s.key==='serra-oeste:corpo')expect(b.w).toBe(s.maxWidth*f)}
  }
  for(const type of['iron_ore','gold_ore']){const areas=['presente','reduzido','remanescente'].map(f=>measure(cfg.images.find(i=>i.key===`serra-oeste:${type}:${f}`)!.file).area);expect(areas[1]).toBeLessThan(areas[0]!);expect(areas[2]).toBeLessThan(areas[1]!)}
 });
 it('as seis fases mantem apoio integral na base e veios separados sem cruzar especies',()=>{
  const base=image(cfg.images[0]!.file),sets: Set<string>[]=[];
  for(const p of cfg.positions){const occupied=new Set<string>();for(const s of cfg.images.filter(i=>i.key.startsWith(`serra-oeste:${p.type}:`))){const v=image(s.file);for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++)if(v.data[(y*v.width+x)*4+3]!>=128){const xx=p.pixelX+x-64,yy=p.pixelY+y-112;expect(base.data[(yy*base.width+xx)*4+3]).toBeGreaterThanOrEqual(128);occupied.add(`${xx},${yy}`)}}for(const other of sets)for(const k of occupied){const[x,y]=k.split(',').map(Number);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)expect(other.has(`${x!+dx},${y!+dy}`)).toBe(false)}sets.push(occupied)}
 }, 20_000); // timeout so contra travar (CLAUDE.md §8): decodifica PNG pixel a pixel, ~3 s sozinho, estourava 5 s sob a suite
});
