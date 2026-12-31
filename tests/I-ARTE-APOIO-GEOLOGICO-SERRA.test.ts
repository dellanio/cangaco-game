import { describe, expect, it } from 'vitest';

import { readFileSync } from 'node:fs';

import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import { auditarCobertura, exigirCentrosCobertos } from '../tools/auditar-cobertura-serra.mjs';
import cfg from '../data/apoio-geologico-serra-pintada.json';
import serra from '../data/serra-oeste-pintada-piloto.json';

const read = (path: string) => readFileSync('assets/' + path);
const image = (path: string) => decodePng(read(path));
const registro={...cfg.saia,tilePx:cfg.referenceTilePx};
const vizinhos=new Map<string,{gx:number;gy:number}>();
const tiles=new Set(serra.tiles.map(t=>`${t.gx},${t.gy}`));
for(const t of serra.tiles)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
 const gx=t.gx+dx,gy=t.gy+dy,k=`${gx},${gy}`;if(!tiles.has(k))vizinhos.set(k,{gx,gy});
}
describe('I-ARTE-APOIO-GEOLOGICO-SERRA — raster nativo e preservacao',()=>{
 it('cobre39centros com saia,sem preencher os centros transitaveis externos',()=>{
  const img=image(cfg.saia.file),r=auditarCobertura(img,serra.tiles,registro,128),outside=auditarCobertura(img,[...vizinhos.values()],registro,128);
  expect(r.centrosCobertos).toBe(39);expect(r.centrosDescobertos).toEqual([]);expect(r.pixelsCobertos).toBe(588074);expect(()=>exigirCentrosCobertos(r)).not.toThrow();expect(outside.centrosCobertos).toBe(0);
  const a=auditarCobertura(image(serra.images[0]!.file),serra.tiles,{...serra.body,tilePx:64},128);expect(()=>exigirCentrosCobertos(a)).toThrow('11/39');
 });
 it('sondas acusam lacuna no apoio e avanco no vizinho',()=>{
  const img=image(cfg.saia.file),p=auditarCobertura(img,serra.tiles,registro,128).celulas[0]!.centro;
  img.data[(p[1]!*img.width+p[0]!)*4+3]=0;
  expect(()=>exigirCentrosCobertos(auditarCobertura(img,serra.tiles,registro,128))).toThrow();
  const n=[...vizinhos.values()][0]!,cell=auditarCobertura(img,[n],registro,128).celulas[0]!;
  img.data[(cell.centro[1]!*img.width+cell.centro[0]!)*4+3]=255;
  expect(auditarCobertura(img,[n],registro,128).centrosCobertos).toBe(1);
 });
});
