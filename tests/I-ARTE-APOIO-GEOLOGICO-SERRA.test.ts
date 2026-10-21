import { describe, expect, it } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import { auditarCobertura, exigirCentrosCobertos } from '../tools/auditar-cobertura-serra.mjs';
import cfg from '../data/apoio-geologico-serra-pintada.json';
import serra from '../data/serra-oeste-pintada-piloto.json';
import manifest from '../assets/depuracao/pintados/apoio-serra-manifesto.json';
import { apoioDisponivel, suporteDoApoioValido, rasterDoSoloDoApoio, MemoriaDoApoio } from '../src/render/apoio-geologico-serra-pintada';
import { configDoMapa, terrenoDeRender } from '../src/render/mapa';
import { texturaDoApoioDaSerra } from '../src/render/apoio-geologico-serra-piloto';
const hash = (bytes: Uint8Array | Uint8ClampedArray) => createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
const read = (path: string) => readFileSync('assets/' + path);
const image = (path: string) => decodePng(read(path));
function box(a: ReturnType<typeof decodePng>) {
 let x0=a.width,y0=a.height,x1=-1,y1=-1,border=0;
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
  const alpha=a.data[(y*a.width+x)*4+3]!;
  if(x===0||y===0||x===a.width-1||y===a.height-1)border=Math.max(border,alpha);
  if(alpha>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 }
 return {x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,border};
}
const registro={...cfg.saia,tilePx:cfg.referenceTilePx};
const baseline=cfg.baseline.variantesSolo as Readonly<Record<string,number>>;
const variante=(gx:number,gy:number)=>baseline[`${gx},${gy}`]!;
const vizinhos=new Map<string,{gx:number;gy:number}>();
const tiles=new Set(serra.tiles.map(t=>`${t.gx},${t.gy}`));
for(const t of serra.tiles)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
 const gx=t.gx+dx,gy=t.gy+dy,k=`${gx},${gy}`;if(!tiles.has(k))vizinhos.set(k,{gx,gy});
}
describe('I-ARTE-APOIO-GEOLOGICO-SERRA — raster nativo e preservacao',()=>{
 itFontes('mede fonte e par, envelopes, bordas e origem sem mudar o corpo anterior',()=>{
  const s=cfg.saia;
  expect(hash(read(s.file))).toBe(s.sha256);expect(hash(read(s.source))).toBe(s.sha256Source);expect(hash(read(s.master))).toBe(s.sha256Master);
  expect(s.generation).toBe('exec-272a0ce4-9b84-453c-aaae-80549263265d');expect(s.attempt).toBe(2);
  const src=image(s.source),b=box(src);expect(Math.min(b.x0,b.y0,src.width-1-b.x1,src.height-1-b.y1)).toBeGreaterThanOrEqual(2);
  for(const[file,f]of[[s.file,1],[s.master,2]]as const){const img=image(file),m=box(img);expect([img.width,img.height]).toEqual([1024*f,1152*f]);expect(m.w).toBeLessThanOrEqual(960*f);expect(m.h).toBeLessThanOrEqual(1024*f);expect(m.y1).toBeLessThanOrEqual(1060*f);expect(m.border).toBe(0);}
  const asset=manifest.assets[0]!;expect(manifest.assets).toHaveLength(1);expect(asset.id).toBe('western_mountain_apron');expect(asset.tipo).toBe('interface');expect(asset.footprint).toEqual([6,7]);expect(asset.tamanho).toEqual([1024,1152]);expect(asset.anchor).toEqual([.5,8/9]);
  for(const k of['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(asset).toHaveProperty(k);
  expect(asset.estados.presente).toBe(s.file);expect(asset.origem.base).toBe(s.source);
  expect(Object.keys(texturaDoApoioDaSerra)).toEqual([s.key]);
  for(const old of serra.images)expect(hash(read(old.file))).toBe(old.sha256);
  expect(hash(readFileSync('assets/manifest.json'))).toBe(cfg.baseline.sha256ManifestoNormal);
  expect(hash(readFileSync('data/serra-oeste-pintada-piloto.json'))).toBe(cfg.baseline.sha256ConfigSerra);
 });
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
 it('exige geometria real,solo vizinho correto e todos os assets antes de ativar',()=>{
  expect(suporteDoApoioValido(configDoMapa.idDoMapa,terrenoDeRender)).toBe(true);expect(suporteDoApoioValido('outra',terrenoDeRender)).toBe(false);
  const codigos=new Uint8Array(terrenoDeRender.codigos);codigos[cfg.geometria.gy*terrenoDeRender.largura+cfg.geometria.gx]=terrenoDeRender.tipos.indexOf('agua');expect(suporteDoApoioValido(configDoMapa.idDoMapa,{...terrenoDeRender,codigos})).toBe(false);
  expect(apoioDisponivel(true,64,()=>true)).toBe(true);expect(apoioDisponivel(false,64,()=>true)).toBe(false);expect(apoioDisponivel(true,32,()=>true)).toBe(false);
  for(const key of[cfg.saia.key,...cfg.materiais.map(m=>m.key)])expect(apoioDisponivel(true,64,k=>k!==key)).toBe(false);
 });
 it('solo regional usa bytes/fase reais das quatro variantes,sem material mineral',()=>{
  const materiais=cfg.materiais.map(m=>{expect(hash(read(m.file))).toBe(m.sha256);return image(m.file)}),r=rasterDoSoloDoApoio(materiais,64,variante);
  expect([r.width,r.height]).toEqual([512,576]);
  for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++){
   const m=materiais[variante(r.gx+Math.floor(x/64),r.gy+Math.floor(y/64))]!,sx=Math.floor(((x%64)+.5)/64*m.width),sy=Math.floor(((y%64)+.5)/64*m.height),i=(sy*m.width+sx)*4,j=(y*r.width+x)*4;
   for(let c=0;c<4;c++)if(r.data[j+c]!==m.data[i+c])throw Error('Solo fora da variante/fase original');
  }
  expect(hash(rasterDoSoloDoApoio(materiais,64,variante).data)).toBe(hash(r.data));
  const out=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(out,{recursive:true});writeFileSync(out+'/apoio-serra-referencia.json',JSON.stringify({sha256:hash(r.data),width:r.width,height:r.height}));
 });
 it('recusa solo sem alfa opaco,material/resolucao/variante invalidos',()=>{
  const m=cfg.materiais.map(a=>image(a.file));expect(()=>rasterDoSoloDoApoio([],64,variante)).toThrow();expect(()=>rasterDoSoloDoApoio(m,0,variante)).toThrow();expect(()=>rasterDoSoloDoApoio(m,64,()=>4)).toThrow();
  const a=m[0]!;a.data[3]=0;expect(()=>rasterDoSoloDoApoio(m,64,()=>0)).toThrow('opaco');
 });
 it('cache depende de fonte/grade/semente/resolucao,nunca de quadro/camera/tick',()=>{
  const m=new MemoriaDoApoio<object>(),grade={},fonte={},valor={},compor=()=>valor;
  expect(m.obter(grade,[fonte],1,64,compor)).toBe(valor);for(let i=0;i<10;i++)expect(m.obter(grade,[fonte],1,64,()=>({}))).toBe(valor);expect(m.composicoes).toBe(1);
  m.obter(grade,[{}],1,64,compor);expect(m.composicoes).toBe(2);m.obter({},[fonte],1,64,compor);expect(m.composicoes).toBe(3);m.obter(grade,[fonte],2,64,compor);expect(m.composicoes).toBe(4);
 });
});
