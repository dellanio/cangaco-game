import {readFileSync,mkdirSync,writeFileSync}from'node:fs';
import{createHash}from'node:crypto';
import{describe,it,expect}from'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from'../data/chao-arado-pintado-piloto.json';
import solo from'../data/solo-seco-pintado-piloto.json';
import normal from'../assets/manifest.json';
import piloto from'../assets/depuracao/pintados/chao-arado-manifesto.json';
import{decodePng}from'../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import{ texturasDoChaoAradoPintado }from'../src/render/chao-arado-pintado-piloto';
import{ texturasParaCarregar }from'../src/render/sprites';
import type{Manifesto}from'../src/render/manifesto';
import{gameData}from'../src/sim/data';
import{createInitialState}from'../src/sim/state';
import{step}from'../src/sim/tick';
import{canPlowField}from'../src/sim/campos';
import{semearNoTile}from'../src/sim/recursos';
import{salvar}from'../src/sim/save';
import{chaoDaRoca,CHAO_DO_MILHO}from'../src/render/chao-da-roca';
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
 it('manifesto e4PNGs normaisintactos,loader so4alternativasexatas',()=>{
  const e=normal.assets.find(a=>a.id==='campoArado'&&a.tipo==='terreno')!;expect(e).toEqual(cfg.entradaNormal);
  for(const[s,v]of Object.entries(cfg.normais)){expect((e.estados as Record<string,string>)[s]).toBe(v.arquivo);expect(sha(v.arquivo)).toBe(v.sha256);}
  const cana=normal.assets.find(a=>a.id==='campoCana'&&a.tipo==='terreno')!,m={versao:1,assets:[e,cana]}as unknown as Manifesto,urls=Object.fromEntries([e,cana].flatMap(a=>Object.values(a.estados).map(p=>[p,'normal:'+p])));
  expect(Object.keys(texturasDoChaoAradoPintado).sort()).toEqual(cfg.estados.map(s=>'terreno:campoArado:'+s).sort());const base=texturasParaCarregar(m,urls,new Set(),undefined,{}),a=texturasParaCarregar(m,urls,new Set(),undefined,{...texturasDoChaoAradoPintado,'terreno:campoArado:outono':'indevido'});expect(a).toHaveLength(8);expect(base).toHaveLength(8);
  for(const t of a){if(t.chave.startsWith('terreno:campoArado:'))expect(t.url).toBe(texturasDoChaoAradoPintado[t.chave]);else expect(t.url).toBe(base.find(b=>b.chave===t.chave)!.url);}
 });
 it('fixture peloPlowField/step:milhoem pousio e semeado usamomesmochao',()=>{
  let s=createInitialState(gameData.economia.estadoInicial.semente);const tiles:{gx:number;gy:number}[]=[];
  for(let gy=36;gy<44&&tiles.length<6;gy++)for(let gx=26;gx<34&&tiles.length<6;gx++)if(canPlowField(s,'corn',[{gx,gy}]).ok)tiles.push({gx,gy});expect(tiles).toHaveLength(6);
  s=step(s,[{type:'PlowField',recurso:'corn',tiles}]);const keys=tiles.map(p=>p.gx+','+p.gy);for(let t=0;t<2000&&!keys.every(k=>s.recursos[k]);t++)s=step(s,[]);expect(keys.every(k=>s.recursos[k]?.tipo==='corn'&&s.recursos[k]?.quantidade===0)).toBe(true);
  for(const k of keys.slice(0,3))s={...s,recursos:semearNoTile(s,k)};
  expect(keys.map(k=>chaoDaRoca(s.recursos[k]))).toEqual(keys.map(()=>CHAO_DO_MILHO));expect(keys.slice(0,3).every(k=>s.recursos[k]!.quantidade>0)).toBe(true);expect(keys.slice(3).every(k=>s.recursos[k]!.quantidade===0)).toBe(true);
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/chao-arado-pintado.save.txt',salvar(s));writeFileSync(dir+'/chao-arado-pintado-posicoes.json',JSON.stringify({tiles,tick:s.tick},null,2));
 },30_000);
});
