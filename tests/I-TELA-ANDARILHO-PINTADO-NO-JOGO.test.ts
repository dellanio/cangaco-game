import {spawnSync} from 'node:child_process';
import {mkdtempSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/andarilho-pintado-base.json';
import piloto from '../assets/depuracao/pintados/manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {tiposDeDepuracao,spriteDoAtlas} from '../src/render/animacao-de-unidade';
import type {Manifesto,Direcao} from '../src/render/manifesto';
import {createInitialState} from '../src/sim/state';
import type {Unidade} from '../src/sim/state';
import {condicaoCheiaDoTipo} from '../src/sim/condicao';
import {tileAndavel} from '../src/sim/pathfinding';
import {salvar,carregar} from '../src/sim/save';
import {step} from '../src/sim/tick';
import {naVila} from './helpers/ancoras';
interface Q {frame:{x:number;y:number;w:number;h:number}}
interface Atlas {frames:Record<string,Q>;meta:{image:string;size:{w:number;h:number}}}
const sha=(p:string):string=>createHash('sha256').update(readFileSync(p)).digest('hex');
const ler=(p:string):Atlas=>JSON.parse(readFileSync(p,'utf8')) as Atlas;
function pixels(img:ReturnType<typeof decodePng>,q:Q):Uint8Array{
 const f=q.frame,out=new Uint8Array(f.w*f.h*4);
 for(let y=0;y<f.h;y++) out.set(img.data.subarray(((f.y+y)*img.width+f.x)*4,((f.y+y)*img.width+f.x+f.w)*4),y*f.w*4);
 return out;
}
describe('I-TELA-ANDARILHO-PINTADO-NO-JOGO — Andarilho aprovado somente em repouso',()=>{
 it('habilita o novo id somente no piloto e preserva a vitrine normal',()=>{
  const ids=cfg.unidades.map(u=>u.id);
  expect(ids).toEqual(['vagabond']);
  expect(tiposDeDepuracao(`?arte=pintada&depuracao=${ids.join(',')}`)).toEqual(ids);
  expect(tiposDeDepuracao(`?depuracao=${ids.join(',')}`)).toEqual([]);
  expect(tiposDeDepuracao('?arte=pintada&vitrine=baker')).toEqual([]);
  expect(tiposDeDepuracao('?vitrine=woodcutter')).toEqual(['woodcutter']);
  expect(tiposDeDepuracao('?vitrine=vagabond')).toEqual([]);
 });
 for(const u of cfg.unidades){
  const e=piloto.assets.find(a=>a.id===u.id)!;
  const a=ler(`assets/${e.atlas}`),img=decodePng(readFileSync(`assets/depuracao/pintados/bases/${u.id}.png`));
  const old=ler(`assets/${u.atlasNormal}`),antiga=decodePng(readFileSync(`assets/${u.pngNormal}`));
  itFontes(`${u.id}: proveniencia, oito campos, oito rumos, tamanho e pes`,()=>{
   expect(sha(`assets/${u.base}`)).toBe(u.sha256);
   expect(sha(`assets/${u.derivado}`)).toBe(u.sha256Derivado);
   expect(sha(`assets/${u.atlasNormal}`)).toBe(u.sha256AtlasNormal);
   expect(sha(`assets/${u.pngNormal}`)).toBe(u.sha256PngNormal);
   for(const campo of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem']) expect(e).toHaveProperty(campo);
   expect(e.anchor).toEqual([0.5,1]);expect(e.tamanho).toEqual([128,128]);
   expect([img.width,img.height]).toEqual([a.meta.size.w,a.meta.size.h]);
   const base=decodePng(readFileSync(`assets/${u.derivado}`));
   const b=ler(`assets/sprites/units/pintados-bases/${u.id}/base.json`);
   for(const dir of cfg.direcoes) for(let i=0;i<e.animacoes.parado.quadros;i++){
    const key=`${u.id}/parado/${dir}/${String(i).padStart(4,'0')}`,q=a.frames[key]!;
    expect(q,key).toBeDefined();const px=pixels(img,q);
    expect(Buffer.from(px).equals(Buffer.from(pixels(base,b.frames[dir]!)))).toBe(true);
    let pe=-1;for(let j=3;j<px.length;j+=4) if(px[j]!>=cfg.limiar) pe=Math.floor(j/4/q.frame.w);
    expect(pe,key).toBe(122);
    expect(spriteDoAtlas(piloto as unknown as Manifesto,u.id,'parado',dir as Direcao,i,(_,f)=>f in a.frames)?.frame).toBe(key);
   }
  });
  it(`${u.id}: todos os quadros nao-parado e metadados anteriores intactos`,()=>{
   expect(e.animacoes).toEqual(normal.assets.find(x=>x.tipo==='unidade'&&x.id===u.id)!.animacoes);
   let n=0;for(const [key,q] of Object.entries(old.frames)) if(!key.includes('/parado/')){
    expect(a.frames[key],key).toBeDefined();expect(Buffer.from(pixels(img,a.frames[key]!)).equals(Buffer.from(pixels(antiga,q))),key).toBe(true);n++;
   }expect(n).toBeGreaterThan(0);
  });
 }
 it('grava fixture carregavel com o Andarilho sem alterar a simulacao',()=>{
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
  writeFileSync(`${dir}/andarilho-pintado.save.json`,save);
  writeFileSync(`${dir}/andarilho-pintado-posicoes.json`,JSON.stringify({origem:found,ids:cfg.unidades.map(u=>`base-pintada-${u.id}`)},null,2));
 });
});

describe('integrador de bases montadas — canvas do consumidor',()=>{
 it('recusa canvas64x96para vagabond128x128antes de copiar qualquer arte',()=>{
  const dir=mkdtempSync(join(tmpdir(),'pianco-montaria-'));
   if(dirname(resolve(dir))!==resolve(tmpdir())||!basename(dir).startsWith('pianco-montaria-'))throw new Error('Diretorio temporario fora do alvo esperado');
  try{
   mkdirSync(join(dir,'assets/depuracao/pintados'),{recursive:true});mkdirSync(join(dir,'input'));
   const original=normal.assets.find(a=>a.tipo==='unidade'&&a.id==='vagabond')!;
   writeFileSync(join(dir,'assets/manifest.json'),JSON.stringify({assets:[original]}));
   writeFileSync(join(dir,'assets/depuracao/pintados/manifesto.json'),JSON.stringify({assets:[]}));
   writeFileSync(join(dir,'input/configuracao.json'),JSON.stringify({tamanho:[64,96],anchor:[.5,1],pe:90,limiar:128,unidades:[{id:'vagabond'}]}));
   const antes=readFileSync(join(dir,'assets/manifest.json'),'utf8');
   const r=spawnSync(process.execPath,[resolve('tools/integrar-bases-pintadas.mjs'),join(dir,'input')],{cwd:dir,encoding:'utf8'});
   expect(r.status).not.toBe(0);expect(r.stderr).toContain('vagabond: canvas diferente do consumidor normal');
   expect(existsSync(join(dir,'assets/base'))).toBe(false);expect(existsSync(join(dir,'assets/sprites'))).toBe(false);
   expect(readFileSync(join(dir,'assets/manifest.json'),'utf8')).toBe(antes);
   expect(JSON.parse(readFileSync(join(dir,'assets/depuracao/pintados/manifesto.json'),'utf8'))).toEqual({assets:[]});
  }finally{
   rmSync(dir,{recursive:true,force:true});
  }
 });
});
