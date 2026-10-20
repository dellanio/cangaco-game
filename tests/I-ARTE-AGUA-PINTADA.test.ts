import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/agua-pintada-piloto.json';
import piloto from '../assets/depuracao/pintados/agua-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {texturasDaAguaPintada} from '../src/render/agua-pintada-piloto';
import {texturasParaCarregar} from '../src/render/sprites';
import type {Manifesto} from '../src/render/manifesto';
import {recursoSubmerso} from '../src/render/recurso-submerso';
const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
const ler=(p:string)=>decodePng(readFileSync('assets/'+p));
const estados=['padrao','v1','v2','v3',...Array.from({length:16},(_,i)=>'borda-m'+i)];
describe('I-ARTE-AGUA-PINTADA — superficies e margem seca',()=>{
 it('20estados/oito campos e nenhum caminho ou PNG normal alterado',()=>{
  expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;
  expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());
  expect(e.id).toBe('agua');expect(e.tipo).toBe('terreno');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual([64,64]);expect(e.anchor).toEqual([.5,1]);
  expect(Object.keys(e.estados).sort()).toEqual([...estados].sort());expect(Object.keys(cfg.arquivos).sort()).toEqual([...estados].sort());
  expect(normal.assets.find(a=>a.id==='agua'&&a.tipo==='terreno')).toEqual(cfg.entradaNormal);
  for(const[s,v]of Object.entries(cfg.normais)){expect((cfg.entradaNormal.estados as Record<string,string>)[s]).toBe(v.arquivo);expect(sha(v.arquivo)).toBe(v.sha256);}
 });
 itFontes('fontes/proveniencia,20derivados64x64 e20masters128x128 registrados',()=>{
  for(const v of Object.values(cfg.fontes)){expect(sha(v.arquivo)).toBe(v.sha256);expect(v.geracao).toMatch(/^exec-/);expect(readFileSync('assets/'+v.prompt,'utf8').length).toBeGreaterThan(0);}
  for(const[s,v]of Object.entries(cfg.arquivos)){expect(sha(v.arquivo),s).toBe(v.sha256);expect(sha(v.master),s).toBe(v.sha256Master);expect((piloto.assets[0]!.estados as Record<string,string>)[s]).toBe(v.arquivo);const a=ler(v.arquivo),b=ler(v.master);expect([a.width,a.height]).toEqual([cfg.tamanho,cfg.tamanho]);expect([b.width,b.height]).toEqual([cfg.master,cfg.master]);}
 });
 it('agua opaca,quatro variantes distintas e contraste dentro do contrato',()=>{
  const hashes=new Set<string>();for(const s of cfg.estados){const v=(cfg.arquivos as Record<string,{arquivo:string;sha256:string}>)[s]!;hashes.add(v.sha256);const a=ler(v.arquivo);let sum=0,sq=0;for(let p=0;p<a.data.length;p+=4){expect(a.data[p+3]).toBe(255);const l=cfg.luminancia.reduce((v,k,i)=>v+k*a.data[p+i]!,0);sum+=l;sq+=l*l;}const n=a.width*a.height,desvio=Math.sqrt(sq/n-(sum/n)**2);expect(desvio).toBeGreaterThanOrEqual(cfg.desvioMin);expect(desvio).toBeLessThanOrEqual(cfg.desvioMax);}expect(hashes.size).toBe(4);
 });
 it('toda combinacao de variantes passa os limites das duas costuras',()=>{
  const imgs=cfg.estados.map(s=>ler((cfg.arquivos as Record<string,{arquivo:string}>)[s]!.arquivo));for(const a of imgs)for(const b of imgs)for(const eixo of ['x','y']){const n=a.width;let total=0;for(let t=0;t<n;t++)for(let k=0;k<3;k++){const pa=eixo==='x'?(t*n+n-1)*4+k:((n-1)*n+t)*4+k,pb=eixo==='x'?(t*n)*4+k:t*4+k;total+=Math.abs(a.data[pa]!-b.data[pb]!);}expect(total/(n*3)).toBeLessThanOrEqual(cfg.costuraMax);}
 });
 it('variantes sao a mesma pintura deslocada segundo o dado,sem gerar outra padronagem',()=>{
  const base=ler(cfg.arquivos.padrao.arquivo),n=base.width;cfg.estados.forEach((s,i)=>{const a=ler((cfg.arquivos as Record<string,{arquivo:string}>)[s]!.arquivo),[dx,dy]=cfg.deslocamentos[i]!;for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let k=0;k<4;k++)expect(a.data[(y*n+x)*4+k]).toBe(base.data[(((y+dy!)%n)*n+(x+dx!)%n)*4+k]);});
 });
 itFontes('16mascaras corretas,centro livre,m0transparente;mesma regra nos masters',()=>{
  for(let mask=0;mask<16;mask++){const v=(cfg.arquivos as Record<string,{arquivo:string;master:string}>)['borda-m'+mask]!;for(const arquivo of[v.arquivo,v.master]){const a=ler(arquivo),n=a.width,alpha=(x:number,y:number)=>a.data[(y*n+x)*4+3]!;expect(alpha(Math.floor(n/2),Math.floor(n/2))).toBe(0);for(const[bit,x,y]of[[1,Math.floor(n/2),0],[2,n-1,Math.floor(n/2)],[4,Math.floor(n/2),n-1],[8,0,Math.floor(n/2)]] as const)expect(alpha(x,y)>=128).toBe(Boolean(mask&bit));if(mask===0)for(let i=3;i<a.data.length;i+=4)expect(a.data[i]).toBe(0);}}
 });
 it('loader so substitui os20estados existentes da agua;normal e peixe preservados',()=>{
  const old=cfg.entradaNormal,m={versao:1,assets:[old]} as unknown as Manifesto,urls=Object.fromEntries(Object.values(old.estados).map(p=>[p,'normal:'+p]));
  expect(Object.keys(texturasDaAguaPintada).sort()).toEqual(estados.map(s=>'terreno:agua:'+s).sort());
  const a=texturasParaCarregar(m,urls,new Set(),undefined,{}),b=texturasParaCarregar(m,urls,new Set(),undefined,{...texturasDaAguaPintada,'terreno:agua:outono':'indevido'});expect(a).toHaveLength(20);expect(b).toHaveLength(20);
  for(const[s,v]of Object.entries(cfg.arquivos)){expect(a.find(t=>t.chave==='terreno:agua:'+s)!.url).toBe('normal:'+(old.estados as Record<string,string>)[s]);expect(b.find(t=>t.chave==='terreno:agua:'+s)!.url).toContain(v.arquivo);}
  expect(recursoSubmerso('fish')).toBe(true);expect(recursoSubmerso('stone')).toBe(false);
 });
});
