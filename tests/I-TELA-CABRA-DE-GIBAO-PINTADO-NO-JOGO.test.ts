import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';

import {describe,it,expect} from 'vitest';

import cfg from '../data/cabra-gibao-pintado-base.json';
import piloto from '../assets/depuracao/pintados/manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import {createInitialState} from '../src/sim/state';
import type {Unidade} from '../src/sim/state';
import {condicaoCheiaDoTipo} from '../src/sim/condicao';
import {tileAndavel} from '../src/sim/pathfinding';
import {salvar,carregar} from '../src/sim/save';
import {step} from '../src/sim/tick';
import {naVila} from './helpers/ancoras';
interface Q {frame:{x:number;y:number;w:number;h:number}}
interface Atlas {frames:Record<string,Q>;meta:{image:string;size:{w:number;h:number}}}
const ler=(p:string):Atlas=>JSON.parse(readFileSync(p,'utf8')) as Atlas;
function pixels(img:ReturnType<typeof decodePng>,q:Q):Uint8Array{
 const f=q.frame,out=new Uint8Array(f.w*f.h*4);
 for(let y=0;y<f.h;y++) out.set(img.data.subarray(((f.y+y)*img.width+f.x)*4,((f.y+y)*img.width+f.x+f.w)*4),y*f.w*4);
 return out;
}
describe('I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO — Cabra de Gibao aprovado somente em repouso',()=>{
 for(const u of cfg.unidades){
  const e=piloto.assets.find(a=>a.id===u.id)!;
  const a=ler(`assets/${e.atlas}`),img=decodePng(readFileSync(`assets/depuracao/pintados/bases/${u.id}.png`));
  const old=ler(`assets/${u.atlasNormal}`),antiga=decodePng(readFileSync(`assets/${u.pngNormal}`));
  it(`${u.id}: todos os quadros nao-parado e metadados anteriores intactos`,()=>{
   expect(e.animacoes).toEqual(normal.assets.find(x=>x.tipo==='unidade'&&x.id===u.id)!.animacoes);
   let n=0;for(const [key,q] of Object.entries(old.frames)) if(!key.includes('/parado/')){
    expect(a.frames[key],key).toBeDefined();expect(Buffer.from(pixels(img,a.frames[key]!)).equals(Buffer.from(pixels(antiga,q))),key).toBe(true);n++;
   }expect(n).toBeGreaterThan(0);
  });
 }
 it('grava fixture carregavel com o Cabra de Gibao sem alterar a simulacao',()=>{
  const initial=createInitialState(1),porId={...initial.unidades.porId},ordem=[...initial.unidades.ordem];
  let found:null|ReturnType<typeof naVila>=null;
  for(let dy=4;dy<24&&!found;dy++) for(let dx=-10;dx<15&&!found;dx++){
   const p=naVila(dx,dy);
   if(cfg.unidades.every((_,i)=>tileAndavel(initial,{gx:p.gx+(i%4)*2,gy:p.gy+Math.floor(i/4)*2},'livre')&&!Object.values(porId).some(u=>u.gx===p.gx+(i%4)*2&&u.gy===p.gy+Math.floor(i/4)*2))) found=p;
  }
  expect(found).not.toBeNull();
  cfg.unidades.forEach((u,i)=>{
   const id=`base-pintada-${u.id}`,unit:Unidade={id,tipo:u.id,lado:0,gx:found!.gx+(i%4)*2,gy:found!.gy+Math.floor(i/4)*2,fsm:'ocioso',fsmData:{},condicao:condicaoCheiaDoTipo(u.id)};
   porId[id]=unit;ordem.push(id);
  });
  const s={...initial,unidades:{porId,ordem}},save=salvar(s);
  expect(carregar(save)).toEqual(s);expect(step(s,[]).tick).toBe(s.tick+1);
  const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';mkdirSync(dir,{recursive:true});
  writeFileSync(`${dir}/cabra-gibao-pintado.save.json`,save);
  writeFileSync(`${dir}/cabra-gibao-pintado-posicoes.json`,JSON.stringify({origem:found,ids:cfg.unidades.map(u=>`base-pintada-${u.id}`)},null,2));
 });
});
