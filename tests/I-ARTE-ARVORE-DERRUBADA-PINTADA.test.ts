import { readFileSync } from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import {itFontes} from './helpers/fontes-de-arte';
import cfg from '../data/arvore-derrubada-pintada-piloto.json';
import piloto from '../assets/depuracao/pintados/arvore-caida-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';


const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
function medir(p:string){const a=decodePng(readFileSync('assets/'+p));let n=0,x0=a.width,y0=a.height,x1=-1,y1=-1,alcance=0,centro=0;const[xc,yc]=cfg.corteTextura;
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]!>=cfg.limiar){n++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);alcance=Math.max(alcance,Math.hypot(x-xc!,y-yc!));if(Math.abs(x-xc!)<cfg.regiaoDoCorte/2&&Math.abs(y-yc!)<cfg.regiaoDoCorte/2)centro++;}
 return{a,n,x0,y0,x1,y1,alcance,centro};}
describe('I-ARTE-ARVORE-DERRUBADA-PINTADA — quatro estagios registrados',()=>{
 it('manifesto separado tem8campos,estados exatos e preserva entrada/PNGs normais',()=>{
  expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;
  for(const k of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k);
  expect(e.id).toBe('arvore-caida');expect(e.tipo).toBe('trabalho');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual(cfg.tamanhoTextura);expect(e.anchor).toEqual(cfg.anchor);
  expect(Object.keys(e.estados).sort()).toEqual(['caida_1','caida_2','caida_3','caida_4']);expect(Object.keys(cfg.estados).sort()).toEqual(Object.keys(e.estados).sort());
  const old=normal.assets.find(a=>a.id==='arvore-caida'&&a.tipo==='trabalho')!;expect(old).toEqual(cfg.entradaNormal);
  for(const[s,v]of Object.entries(cfg.normais)){expect((old.estados as Record<string,string>)[s]).toBe(v.arquivo);expect(sha(v.arquivo)).toBe(v.sha256);}
 });
 for(const[s,v]of Object.entries(cfg.estados))itFontes(s+': fonte/PNG/proveniencia,margens e madeira no corte basal',()=>{
  expect(v.geracao).toMatch(/^exec-/);expect(sha(v.base)).toBe(v.sha256Fonte);expect(sha(v.arquivo)).toBe(v.sha256Derivado);expect(readFileSync('assets/'+v.prompt,'utf8').length).toBeGreaterThan(0);
  const q=medir(v.arquivo);expect([q.a.width,q.a.height]).toEqual(cfg.tamanhoTextura);expect(q.x0).toBeGreaterThan(0);expect(q.y0).toBeGreaterThan(0);expect(q.x1).toBeLessThan(q.a.width-1);expect(q.y1).toBeLessThan(q.a.height-1);expect(q.x1-q.x0+1).toBeLessThanOrEqual(cfg.larguraMax);expect(q.y1-q.y0+1).toBeLessThanOrEqual(cfg.alturaMax);expect(q.centro).toBeGreaterThan(cfg.regiaoDoCorte);expect(q.n).toBe(v.caixa.n);expect(q.alcance).toBe(v.caixa.alcance);
 });
});
