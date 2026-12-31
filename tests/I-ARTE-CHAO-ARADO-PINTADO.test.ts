import { readFileSync }from'node:fs';
import{createHash}from'node:crypto';
import{describe,it,expect}from'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from'../data/chao-arado-pintado-piloto.json';
import solo from'../data/solo-seco-pintado-piloto.json';

import piloto from'../assets/depuracao/pintados/chao-arado-manifesto.json';
import{decodePng}from'../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

const read=(p:string)=>readFileSync('assets/'+p),sha=(p:string)=>createHash('sha256').update(read(p)).digest('hex');
const ler=(p:string)=>decodePng(read(p));
function estat(a:ReturnType<typeof ler>){let sum=0,sq=0;const n=a.width*a.height;for(let p=0;p<a.data.length;p+=4){const l=cfg.luminancia.reduce((v,k,i)=>v+k*a.data[p+i]!,0);sum+=l;sq+=l*l;}return{media:sum/n,desvio:Math.sqrt(sq/n-(sum/n)**2)};}
describe('I-ARTE-CHAO-ARADO-PINTADO — terra arada pintada',()=>{
 itFontes('uma entrada com8campos,4estados,mesmoporte/anchor eorigem registrada',()=>{
  expect(piloto.assets).toHaveLength(1);const e=piloto.assets[0]!;
  expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());expect(e.id).toBe('campoArado');expect(e.tipo).toBe('terreno');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual([cfg.tamanho,cfg.tamanho]);expect(e.anchor).toEqual(cfg.anchor);expect(Object.keys(e.estados)).toEqual(cfg.estados);expect(e.origem.base).toBe(cfg.fonte);expect(e.origem.geracao).toBe(cfg.geracao);expect(e.licenca.length).toBeGreaterThan(0);expect(sha(cfg.fonte)).toBe(cfg.sha256Fonte);
 });
 itFontes('derivados64/masters128 opacosateope ehashes exatos;4variantes distintas',()=>{
  const hashes=[];for(const v of Object.values(cfg.arquivos)){hashes.push(sha(v.arquivo));expect(sha(v.arquivo)).toBe(v.sha256);expect(sha(v.master)).toBe(v.sha256Master);for(const[p,n]of[[v.arquivo,cfg.tamanho],[v.master,cfg.master]]as const){const a=ler(p);expect([a.width,a.height]).toEqual([n,n]);let livres=0;for(let i=3;i<a.data.length;i+=4)if(a.data[i]!==255)livres++;expect(livres).toBe(0);}}
  expect(new Set(hashes).size).toBe(4);
 });
 itFontes('espelhosconservam exatamenteRGBA da pintura,semrotacionarosulco',()=>{
  for(const tipo of['arquivo','master']as const){const b=ler(cfg.arquivos.padrao[tipo]),n=b.width;cfg.estados.forEach((s,i)=>{const a=ler((cfg.arquivos as Record<string,{arquivo:string;master:string}>)[s]![tipo]),[h,v]=cfg.espelhos[i]!;let erros=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const sx=h?n-1-x:x,sy=v?n-1-y:y;for(let k=0;k<4;k++)if(a.data[(y*n+x)*4+k]!==b.data[(sy*n+sx)*4+k])erros++;}expect(erros).toBe(0);});}
 });
 it('todospares/eixos dentrodocontrato de costura,contraste evariacaodematerial',()=>{
  const imgs=Object.values(cfg.arquivos).map(v=>ler(v.arquivo));for(const a of imgs){const q=estat(a);expect(q.desvio).toBeGreaterThanOrEqual(cfg.desvioMin);expect(q.desvio).toBeLessThanOrEqual(cfg.desvioMax);for(const b of imgs)for(const eixo of['x','y']){let total=0;const n=a.width;for(let t=0;t<n;t++)for(let k=0;k<3;k++){const pa=eixo==='x'?(t*n+n-1)*4+k:((n-1)*n+t)*4+k,pb=eixo==='x'?(t*n)*4+k:t*4+k;total+=Math.abs(a.data[pa]!-b.data[pb]!);}expect(total/(n*3)).toBeLessThanOrEqual(cfg.costuraMax);}}
  expect(estat(ler(solo.arquivos.grama.padrao.arquivo)).media-estat(imgs[0]!).media).toBeGreaterThanOrEqual(cfg.diferencaMinDeLuminosidade);
 });
});
