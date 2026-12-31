import { manifestoAntesDoToco } from './helpers/manifesto-antes-do-toco';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/cargas-pintadas-piloto.json';
import produtos from '../assets/depuracao/pintados/mercadorias/manifesto.json';
import manifesto from '../assets/depuracao/pintados/manifesto.json';
import normal from '../assets/manifest.json';

import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import type {Direcao} from '../src/tela/manifesto';
interface Q {frame:{x:number;y:number;w:number;h:number}}
interface Atlas {frames:Record<string,Q>;meta:{size:{w:number;h:number}}}
const sha=(b:Uint8Array):string=>createHash('sha256').update(b).digest('hex');
const arquivo=(p:string):Uint8Array=>readFileSync(p);
const ids=cfg.icones.categorias.flatMap(c=>c.ids);
const dirs=['s','so','o','no','n','ne','l','se'] as Direcao[];
function pixels(img:ReturnType<typeof decodePng>,q:Q):number[]{const out:number[]=[];for(let y=0;y<q.frame.h;y++)out.push(...img.data.subarray(((q.frame.y+y)*img.width+q.frame.x)*4,((q.frame.y+y)*img.width+q.frame.x+q.frame.w)*4));return out;}
describe('I-ARTE-CARGAS-PINTADAS — carga dinamica sem bolsa e29 produtos',()=>{
 it('as29 entradas correspondem exatamente as mercadorias e a cana reais',()=>{
  const reais=[...Object.entries(normal.icones.mercadorias),...Object.entries(normal.icones.colheitas)].filter(([,v])=>typeof v==='object').map(([id])=>id);
  expect(ids).toHaveLength(29);expect(new Set(ids).size).toBe(29);
  expect([...ids].sort()).toEqual(reais.sort());
  expect(produtos.assets.map(a=>a.id).sort()).toEqual([...ids].sort());
  expect(produtos.assets.every(a=>a.tipo==='pilha')).toBe(true);
 });
 itFontes('originais da correcao inteiros; normais e Obreiro pintado nao mudaram',()=>{
  expect(sha(arquivo('assets/'+cfg.serf.arquivo))).toBe(cfg.serf.sha256);
  const preservacao=JSON.parse(readFileSync('assets/base/units/pintados-piloto/antes-da-carga-sem-bolsa/preservacao.json','utf8')) as Record<string,string>;
  for(const [p,h]of Object.entries(preservacao))expect(sha(p==='assets/manifest.json'?manifestoAntesDoToco(arquivo(p)):arquivo(p)),p).toBe(h);
 });
 itFontes('somente os quadros carregando mudam; as outras poses anteriores ficam iguais pixel a pixel',()=>{
  const prefixo='assets/base/units/pintados-piloto/antes-da-carga-sem-bolsa/';
  const antes=JSON.parse(readFileSync(prefixo+'serf.json','utf8')) as Atlas,agora=JSON.parse(readFileSync('assets/depuracao/pintados/serf.json','utf8')) as Atlas;
  const a=decodePng(arquivo(prefixo+'serf.png')),b=decodePng(arquivo('assets/depuracao/pintados/serf.png'));
  let mudou=0,preservados=0;
  for(const[key,q]of Object.entries(antes.frames)){const p=pixels(a,q),n=pixels(b,agora.frames[key]!);
   if(key.includes('/carregando/')){if(p.some((v,i)=>v!==n[i]))mudou++;}
   else{expect(n,key).toEqual(p);preservados++;}
  }
  expect(mudou).toBe(64);expect(preservados).toBeGreaterThan(0);
  for(const dir of dirs)for(const anim of ['carregando','carregando_parado'])for(let i=0;i<(anim==='carregando'?8:1);i++){
   const q=agora.frames['serf/'+anim+'/'+dir+'/'+String(i).padStart(4,'0')]!;
   expect([q.frame.w,q.frame.h]).toEqual([64,96]);const px=pixels(b,q);let pe=-1;
   for(let k=3;k<px.length;k+=4)if(px[k]!>=128)pe=Math.floor(k/4/64);
   expect(pe).toBe(90);
  }
  expect(manifesto.assets.find(a=>a.id==='serf')!.animacoes).toHaveProperty('carregando_parado');
 });
});
