import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/macambira-alta-resolucao.json';
import anterior from '../data/macambira-pintada-piloto.json';

import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

const sha=(p:string):string=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function caixa(a:ReturnType<typeof decodePng>){let x0=a.width,y0=a.height,x1=-1,y1=-1;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]!>=cfg.limiar){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return{x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1};}
describe('I-TELA-MACAMBIRA-EM-ALTA-RESOLUCAO — mais pixels,mesmo porte',()=>{
 itFontes('apenas os dois estados exatos,derivados2x novos e fontes/PNGs1x preservados',()=>{
  expect(Object.keys(cfg.estados).sort()).toEqual(['macambira','seca:macambira']);
  for(const [s,v]of Object.entries(cfg.estados)){
   expect(sha(v.arquivo)).toBe(v.sha256);expect(sha(v.fonte)).toBe(v.sha256Fonte);expect(sha(v.arquivo1x)).toBe(v.sha2561x);
   const old=(anterior.estados as Record<string,{arquivo:string;sha256Derivado:string;base:string;sha256:string}>)[s]!;
   expect(v.arquivo1x).toBe(old.arquivo);expect(v.sha2561x).toBe(old.sha256Derivado);expect(v.fonte).toBe(old.base);expect(v.sha256Fonte).toBe(old.sha256);
   const a=decodePng(readFileSync('assets/'+v.arquivo)),q=caixa(a);
   expect([a.width,a.height]).toEqual(cfg.tamanhoTextura);expect(q.h).toBe(cfg.alturaTextura);expect(q.y1).toBe(cfg.peTextura);expect(q.w).toBeLessThanOrEqual(cfg.larguraMaxTextura);expect(q.x0).toBeGreaterThan(0);expect(q.x1).toBeLessThan(a.width-1);expect(q.y0).toBeGreaterThan(0);expect(q.y1).toBeLessThan(a.height-1);
   expect(q.h/cfg.densidade).toBe(anterior.altura);expect(q.y1/cfg.densidade).toBe(anterior.pe);
  }
 });
 it('mantem forma e cores aprovadas no par2x',()=>{
  const a=decodePng(readFileSync('assets/'+cfg.estados.macambira.arquivo)),b=decodePng(readFileSync('assets/'+cfg.estados['seca:macambira'].arquivo));let inter=0,union=0;
  for(let i=3;i<a.data.length;i+=4){const x=a.data[i]!>=cfg.limiar,y=b.data[i]!>=cfg.limiar;if(x&&y)inter++;if(x||y)union++;}expect(inter/union).toBeGreaterThanOrEqual(cfg.iouMinimo);
  for(const [state,img]of [['macambira',a],['seca:macambira',b]] as const){let r=0,g=0,n=0;for(let i=0;i<img.data.length;i+=4)if(img.data[i+3]!>=cfg.limiar){r+=img.data[i]!;g+=img.data[i+1]!;n++;}expect(n).toBeGreaterThan(0);expect(state==='macambira'?(g-r)/n:(r-g)/n).toBeGreaterThanOrEqual(state==='macambira'?cfg.invernoMinimoGMenosR:cfg.secaMinimoRMenosG);}
 });
});
