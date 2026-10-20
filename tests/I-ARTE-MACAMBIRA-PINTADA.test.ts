import arvoreSeca from '../data/arvore-seca-pintada-piloto.json';
import xiqueXique from '../data/xique-xique-pintado-piloto.json';
import facheiro from '../data/facheiro-pintado-piloto.json';
import mandacaru from '../data/mandacaru-pintado-piloto.json';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/macambira-pintada-piloto.json';
import adulto from '../data/vegetacao-pintada-piloto.json';
import juvenil from '../data/vegetacao-juvenil-pintada-piloto.json';
import novo from '../assets/depuracao/pintados/vegetacao-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {texturasParaCarregar} from '../src/render/sprites';
import {texturasDaVegetacaoPintada} from '../src/render/vegetacao-pintada-piloto';
import type {Manifesto} from '../src/render/manifesto';
import {createInitialState} from '../src/sim/state';
import type {Unidade} from '../src/sim/state';
import {gameData} from '../src/sim/data';
import {especieNoTile} from '../src/sim/caatinga';
import {faseNoTick} from '../src/sim/clima';
import {tileAndavel} from '../src/sim/pathfinding';
import {condicaoCheiaDoTipo} from '../src/sim/condicao';
import {salvar,carregar} from '../src/sim/save';
import {step} from '../src/sim/tick';
const sha=(p:string):string=>createHash('sha256').update(readFileSync(p)).digest('hex');
function caixa(a:ReturnType<typeof decodePng>){let x0=a.width,y0=a.height,x1=-1,y1=-1;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)if(a.data[(y*a.width+x)*4+3]!>=cfg.limiar){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return{x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1};}
describe('I-ARTE-MACAMBIRA-PINTADA — roseta sazonal no piloto, normal preservado',()=>{
 it('preserva os15estados,os oito campos e TODOSos15PNGs normais',()=>{
  expect(novo.assets).toHaveLength(1);const e=novo.assets[0]!;
  for(const k of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k);
  expect(e.id).toBe('tree');expect(e.tipo).toBe('vegetacao');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual(cfg.tamanho);expect(e.anchor).toEqual(cfg.anchor);
  const old=normal.assets.find(e=>e.id==='tree'&&e.tipo==='vegetacao')!;
  expect(Object.keys(cfg.normais)).toHaveLength(15);expect(Object.keys(e.estados).sort()).toEqual(Object.keys(old.estados).sort());
  for(const [state,v]of Object.entries(cfg.normais)){
   expect((old.estados as Record<string,string>)[state],state).toBe(v.arquivo);expect(sha('assets/'+v.arquivo),state).toBe(v.sha256);
   expect((e.estados as Record<string,string>)[state],state).toBe(({...adulto.estados,...juvenil.estados,...mandacaru.estados,...facheiro.estados,...xiqueXique.estados,...cfg.estados,...arvoreSeca.estados} as Record<string,{arquivo:string}>)[state]?.arquivo??v.arquivo);
  }
 });
 for(const [state,v]of Object.entries(cfg.estados))itFontes(`${state}: fonte,derivado,tamanho,altura,margens e apoio reais`,()=>{
  expect(sha('assets/'+v.base)).toBe(v.sha256);expect(sha('assets/'+v.arquivo)).toBe(v.sha256Derivado);expect(v.geracao).toMatch(/^exec-/);expect(sha('assets/'+v.master)).toBe(v.sha256Master);
  const a=decodePng(readFileSync('assets/'+v.arquivo)),q=caixa(a);
  expect([a.width,a.height]).toEqual(cfg.tamanho);expect(q.h).toBe(cfg.altura);expect(q.w).toBeLessThanOrEqual(cfg.larguraMax);expect(q.y1).toBe(cfg.pe);
  expect(q.x0).toBeGreaterThan(0);expect(q.x1).toBeLessThan(a.width-1);expect(q.y0).toBeGreaterThan(0);expect(q.y1).toBeLessThan(a.height-1);
  expect(a.data.some((_,i)=>i%4===3&&a.data[i]===0)).toBe(true);
 });
 itFontes('par sazonal preserva silhueta e lista exata de estados',()=>{
  expect(Object.keys(cfg.estados).sort()).toEqual(['macambira','seca:macambira']);
  const a=decodePng(readFileSync('assets/'+cfg.estados['macambira'].arquivo)),b=decodePng(readFileSync('assets/'+cfg.estados['seca:macambira'].arquivo));let inter=0,union=0;
  for(let i=3;i<a.data.length;i+=4){const x=a.data[i]!>=cfg.limiar,y=b.data[i]!>=cfg.limiar;if(x&&y)inter++;if(x||y)union++;}expect(inter/union).toBeGreaterThanOrEqual(cfg.iouMinimo);
  for(const v of Object.values(cfg.estados)){const m=decodePng(readFileSync('assets/'+v.master));expect([m.width,m.height]).toEqual(cfg.tamanho.map(n=>n*2));expect(caixa(m).y1).toBe(cfg.pe*2);}
 });
 it('folhas verdes no inverno e avermelhadas na seca por pixels opacos',()=>{
  for(const [estado,v]of Object.entries(cfg.estados)){const a=decodePng(readFileSync('assets/'+v.arquivo));let r=0,g=0,n=0;for(let i=0;i<a.data.length;i+=4)if(a.data[i+3]!>=cfg.limiar){r+=a.data[i]!;g+=a.data[i+1]!;n++;}expect(n).toBeGreaterThan(0);if(estado==='macambira')expect((g-r)/n).toBeGreaterThanOrEqual(cfg.invernoMinimoGMenosR);else expect((r-g)/n).toBeGreaterThanOrEqual(cfg.secaMinimoRMenosG);}
 });
 it('alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence',()=>{
  const m={versao:1,assets:[novo.assets[0]!]} as unknown as Manifesto;
  const urls=Object.fromEntries(Object.values(novo.assets[0]!.estados).map(p=>[p,'normal:'+p]));
  const sem=texturasParaCarregar(m,urls,new Set(),undefined,{});
  const com=texturasParaCarregar(m,urls,new Set(),undefined,{...texturasDaVegetacaoPintada,'vegetacao:tree:outono':'proibido'});
  expect(sem).toHaveLength(15);expect(com).toHaveLength(15);expect(com.some(e=>e.chave.endsWith(':outono'))).toBe(false);
  for(const t of com)expect(t.url).toBe(texturasDaVegetacaoPintada[t.chave]??sem.find(e=>e.chave===t.chave)!.url);
  expect(com.find(t=>t.chave==='vegetacao:tree:macambira')!.url).toContain('/vegetation/pintados/macambira/inverno-2x.png');
  const p={...novo.assets[0]!,id:'stone',tipo:'pilha'} as unknown as Manifesto['assets'][number];
  expect(texturasParaCarregar({versao:1,assets:[p]},urls,new Set(['stone']),undefined,{'pilha:stone:presente':'alternativa'})).toEqual([]);
 });
 it('grava duas partidas reais com o mesmo macambira,duas unidades e recurso inalterado pelo step',()=>{
  const initial=createInitialState(1),candidatos=Object.entries(initial.recursos).flatMap(([key,r])=>{
   if(r.tipo!=='tree'||r.quantidade<=0)return[];const[gx,gy]=key.split(',').map(Number) as[number,number];
   if(gx<8||gy<8||gx>gameData.mapa.largura-8||gy>gameData.mapa.altura-8||especieNoTile(gx,gy,r)!=='macambira')return[];
   const ps=[{gx:gx-2,gy},{gx:gx+2,gy}];if(!ps.every(p=>tileAndavel(initial,p,'livre')&&!initial.recursos[`${p.gx},${p.gy}`]))return[];
   let vizinhos=0;for(let y=gy-3;y<=gy+3;y++)for(let x=gx-3;x<=gx+3;x++)if(initial.recursos[`${x},${y}`]?.tipo==='tree')vizinhos++;
   return[{key,gx,gy,ps,vizinhos}];
  }).sort((a,b)=>a.vizinhos-b.vizinhos);
  expect(candidatos.length).toBeGreaterThan(0);const alvo=candidatos[0]!,tipos=['serf','woodcutter'];
  const porId:Record<string,Unidade>={},ordem:string[]=[];tipos.forEach((tipo,i)=>{const id='macambira-pintada-'+tipo;porId[id]={id,tipo,lado:0,...alvo.ps[i]!,fsm:'ocioso',fsmData:{},condicao:condicaoCheiaDoTipo(tipo)};ordem.push(id);});
  // Somente a fixture de arte isola o exemplar. O mapa/dado de jogo e o recurso alvo permanecem intactos.
  const recursos=Object.fromEntries(Object.entries(initial.recursos).filter(([key])=>{
   if(key===alvo.key)return true;const[x,y]=key.split(',').map(Number) as[number,number];
   return Math.abs(x-alvo.gx)>3||Math.abs(y-alvo.gy)>3;
  }));
  expect(recursos[alvo.key]).toEqual(initial.recursos[alvo.key]);
  const seca=gameData.clima.ciclo.slice(0,2).reduce((s,f)=>s+f.ticks,0),dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';mkdirSync(dir,{recursive:true});
  for(const [state,tick]of [['inverno',0],['seca',seca]] as const){
   const s={...initial,tick,recursos,unidades:{porId,ordem}},save=salvar(s);expect(carregar(save)).toEqual(s);expect(faseNoTick(tick)?.id).toBe(state);const next=step(s,[]);expect(next.tick).toBe(tick+1);expect(next.recursos[alvo.key]).toEqual(s.recursos[alvo.key]);
   writeFileSync(`${dir}/macambira-pintada-${state}.save.json`,save);
  }
  writeFileSync(`${dir}/macambira-pintada-posicoes.json`,JSON.stringify({alvo,ids:ordem,quantidade:initial.recursos[alvo.key]!.quantidade},null,2));
 });
});
