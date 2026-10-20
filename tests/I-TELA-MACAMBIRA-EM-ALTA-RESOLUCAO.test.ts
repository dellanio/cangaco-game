import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/macambira-alta-resolucao.json';
import anterior from '../data/macambira-pintada-piloto.json';
import piloto from '../assets/depuracao/pintados/vegetacao-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {escalaPelaResolucaoDaVegetacao} from '../src/render/resolucao-da-vegetacao';
import {arvoreNaVista} from '../src/render/vento';
import {texturasDaVegetacaoPintada} from '../src/render/vegetacao-pintada-piloto';
import {texturasParaCarregar} from '../src/render/sprites';
import type {Manifesto} from '../src/render/manifesto';
const sha=(p:string):string=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
const logico:readonly[number,number]=[cfg.tamanhoLogico[0]!,cfg.tamanhoLogico[1]!];
const textura:readonly[number,number]=[cfg.tamanhoTextura[0]!,cfg.tamanhoTextura[1]!];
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
 it('escala uniforme conserva o canvas logico;fonte invalida nao altera escala',()=>{
  for(const [fonte,escala,esperado]of [[{width:192,height:256},1,1],[{width:384,height:512},1,.5],[{width:384,height:512},.4,.2],[{width:0,height:512},1,1],[{width:NaN,height:512},1,1],[{width:384,height:256},.4,.4]] as const)expect(escalaPelaResolucaoDaVegetacao(logico,fonte,escala)).toBe(esperado);
  const escala=escalaPelaResolucaoDaVegetacao(logico,{width:textura[0],height:textura[1]},1);expect(textura.map(n=>n*escala)).toEqual(logico);
 });
 it('culling usa a dimensao real e a escala compensada nos limites da vista',()=>{
  const vista={x:0,y:0,width:100,height:100},anchor:readonly[number,number]=[cfg.anchor[0]!,cfg.anchor[1]!];
  for(const x of [-200,-97,-96,-95,0,50,195,196,197,300])for(const y of [-100,0,1,50,100,355,356,357])expect(arvoreNaVista({x,y},anchor,textura,1/cfg.densidade,vista)).toBe(arvoreNaVista({x,y},anchor,logico,1,vista));
 });
 it('so os2URLs da macambira mudam;13outros estados conservam caminhos e15PNGs normais',()=>{
  const old=normal.assets.find(a=>a.tipo==='vegetacao'&&a.id==='tree')!,m={versao:1,assets:[old]} as unknown as Manifesto;
  const urls=Object.fromEntries(Object.values(old.estados).map(p=>[p,'normal:'+p]));const fila=texturasParaCarregar(m,urls,new Set(),undefined,texturasDaVegetacaoPintada);
  expect(fila).toHaveLength(15);const p=piloto.assets[0]!;
  for(const [s,arquivo]of Object.entries(p.estados)){const v=(cfg.estados as Record<string,{arquivo:string}>)[s];expect(fila.find(t=>t.chave==='vegetacao:tree:'+s)!.url).toContain(v?.arquivo??arquivo);}
  for(const [s,v]of Object.entries(anterior.normais)){expect((old.estados as Record<string,string>)[s]).toBe(v.arquivo);expect(sha(v.arquivo)).toBe(v.sha256);}
 });
});
