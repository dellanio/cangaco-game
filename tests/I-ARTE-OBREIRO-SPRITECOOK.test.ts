import { createInitialState } from '../src/sim/state';
import { step } from '../src/sim/tick';
import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
import { aberturaDaFaseA, comandosNoTick } from './helpers/abertura';
import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import cfg from '../data/obreiro-spritecook-pintado.json';
import sourceManifest from '../assets/sprites/units/obreiro-spritecook-pintado/manifesto.json';
import oldManifest from '../assets/depuracao/pintados/manifesto.json';
import atlas from '../assets/sprites/units/obreiro-spritecook-pintado/laborer.json';
import record from '../assets/base/units/obreiro-spritecook-pintado/derivacao.json';
import { medirApoio } from '../tools/medir-apoio-obreiro.mjs';
import { spriteDoAtlas } from '../src/render/animacao-de-unidade';
import { comObreiroSpriteCook, obreiroSpriteCookPintado } from '../src/render/obreiro-spritecook-pintado-piloto';
import type { Manifesto, Direcao, EntradaDeCamada } from '../src/render/manifesto';
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const hash=(p:string)=>sha(readFileSync(p));
const root='assets/base/units/obreiro-spritecook-pintado/',dest='assets/sprites/units/obreiro-spritecook-pintado/';
const png=decodePng(readFileSync(dest+'laborer.png'));
type Frame={frame:{x:number;y:number;w:number;h:number}};
const frames:Record<string,Frame>=atlas.frames;
function frame(key:string){const q=frames[key]!.frame,out={width:q.w,height:q.h,data:new Uint8Array(q.w*q.h*4)};for(let y=0;y<q.h;y++)out.data.set(png.data.subarray(((q.y+y)*png.width+q.x)*4,((q.y+y)*png.width+q.x+q.w)*4),y*q.w*4);return out}
function bounds(p:ReturnType<typeof frame>){let top=p.height,foot=-1,edge=0;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const a=p.data[(y*p.width+x)*4+3]!;if(a>=cfg.alfa){top=Math.min(top,y);foot=Math.max(foot,y);if(x===0||y===0||x===p.width-1||y===p.height-1)edge++}}return{top,foot,edge}}
function section(p:ReturnType<typeof frame>,top:number,bottom:number){return sha(p.data.subarray(top*p.width*4,bottom*p.width*4))}
const dirs=Object.keys(cfg.direcoes);
describe('I-ARTE-OBREIRO-SPRITECOOK — novo estilo com ciclos autenticos',()=>{
 itFontes('confere todas as fontes fornecidas e todos os arquivos anteriores intactos',()=>{for(const[p,h]of Object.entries(cfg.fontes))expect(hash(root+p),p).toBe(h);for(const[p,h]of Object.entries(cfg.preservados))expect(hash(p),p).toBe(h);expect(hash(dest+'laborer.png')).toBe(record.atlasSha256);expect(hash(dest+'laborer.json')).toBe(record.jsonSha256);expect(hash(root+'master.png')).toBe(record.masterSha256)});
 itFontes('mede atlas,master,anchor e corpo parado na mesma regua de81px',()=>{
  const master=decodePng(readFileSync(root+'master.png'));expect([png.width,png.height]).toEqual([atlas.meta.size.w,atlas.meta.size.h]);expect([master.width,master.height]).toEqual([png.width*2,png.height*2]);
  const e=sourceManifest.assets[0]!;for(const k of['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k);expect(e.anchor).toEqual([.5,1]);expect(e.tamanho).toEqual(cfg.frame);expect(e.footprint).toEqual([1,1]);expect(e.animacoes.parado.quadros).toBe(1);
  for(const d of dirs){const b=bounds(frame(`laborer/parado/${d}/0000`));expect(b.foot).toBe(cfg.pe);expect(b.foot-b.top+1).toBe(cfg.altura);expect(b.edge).toBe(0)}
 });
 it('oito quadros reais,pernas mudam na caminhada e ferramenta percorre o trabalho',()=>{
  for(const action of['andar',...cfg.acoes])for(const d of dirs){const list=Array.from({length:cfg.quadros},(_,i)=>frame(`laborer/${action}/${d}/${String(i).padStart(4,'0')}`));expect(new Set(list.map(f=>sha(f.data))).size,action+d).toBe(cfg.quadros);for(const f of list){expect(bounds(f).foot).toBe(cfg.pe);expect(bounds(f).edge).toBe(0)}
   if(action==='andar')expect(new Set(list.map(f=>section(f,Math.floor(cfg.pe*2/3),cfg.pe+1))).size,'pernas'+d).toBeGreaterThanOrEqual(6);
   else expect(new Set(list.map(f=>section(f,0,Math.floor(cfg.pe*2/3)))).size,'bracos'+action+d).toBeGreaterThanOrEqual(6);
  }
 });
 it('acompanha solas,sem confundir martelo com pe;e acusa deslocamento artificial',()=>{
  const proofs=[];
  for(const action of cfg.acoes)for(const d of dirs){const list=Array.from({length:cfg.quadros},(_,i)=>frame(`laborer/${action}/${d}/${String(i).padStart(4,'0')}`));const soles=medirApoio(list,cfg) as {deslocamento:number;erroMedio:number}[][];expect(soles.length).toBeGreaterThan(0);for(const sole of soles)for(const measure of sole)expect(Math.abs(measure.deslocamento),action+d).toBeLessThanOrEqual(cfg.limiteApoioHorizontal);proofs.push({action,d,soles})}
  const base=frame('laborer/martelar/s/0000'),shifted={...base,data:new Uint8Array(base.data.length)};for(let y=0;y<base.height;y++)for(let x=0;x<base.width-6;x++){const i=(y*base.width+x)*4;shifted.data.set(base.data.subarray(i,i+4),(y*base.width+x+6)*4)}
  const bad=medirApoio([base,shifted],cfg) as {deslocamento:number}[][];expect(bad.some(s=>Math.abs(s[1]!.deslocamento)>cfg.limiteApoioHorizontal)).toBe(true);
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/obreiro-spritecook-apoio.json',JSON.stringify(proofs,null,2));
 });
 it('resolve as8direcoes com3espelhos e mantem os tempos e demais28entradas por identidade',()=>{
  const original=oldManifest as unknown as Manifesto,before=JSON.stringify(original),merged=comObreiroSpriteCook(original);expect(JSON.stringify(original)).toBe(before);expect(merged.assets).toHaveLength(original.assets.length);
  for(const old of original.assets)expect(merged.assets.find(e=>e.id===old.id&&e.tipo===old.tipo)).toBe(old.id==='laborer'?obreiroSpriteCookPintado:old);
  const previous=original.assets.find(e=>e.tipo==='unidade'&&e.id==='laborer')! as EntradaDeCamada;for(const action of['andar','martelar','assentar','arar','trabalhar','morrer'])expect(obreiroSpriteCookPintado.animacoes?.[action]).toEqual(previous.animacoes?.[action]);
  for(const d of['n','ne','l','se','s','so','o','no']as Direcao[])for(const action of['parado','andar',...cfg.acoes,'trabalhar']){const r=spriteDoAtlas(merged,'laborer',action,d,0,(_,key)=>key in frames);expect(r).not.toBeNull();expect(r!.espelhar).toBe(['so','o','no'].includes(d))}
 });
 it('morte permanece legado explicito,sem fingir ciclo pintado novo',()=>{const oldAtlas=JSON.parse(readFileSync('assets/depuracao/pintados/laborer.json','utf8')) as {frames:Record<string,Frame>},old=decodePng(readFileSync('assets/depuracao/pintados/laborer.png'));let n=0;for(const[key,q]of Object.entries(oldAtlas.frames))if(key.includes('/morrer/')){const p=frame(key);for(let y=0;y<q.frame.h;y++)expect(Array.from(p.data.subarray(y*p.width*4,(y+1)*p.width*4))).toEqual(Array.from(old.data.subarray(((q.frame.y+y)*old.width+q.frame.x)*4,((q.frame.y+y)*old.width+q.frame.x+q.frame.w)*4)));n++}expect(n).toBeGreaterThan(0);expect(obreiroSpriteCookPintado.origem?.nota).toContain('morte ainda legada')});
});

it('prepara fixtures de marcha,nivelamento e martelada por comandos e step reais',()=>{
 const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});let s=createInitialState(gameData.economia.estadoInicial.semente);const inicio=s;const abertura=aberturaDaFaseA(s),found=new Map<string,{tick:number;id:string}>();
 for(let i=0;i<3000&&found.size<3;i++){
  s=step(s,comandosNoTick(s,abertura,i));
  for(const u of Object.values(s.unidades.porId)){
   if(u.tipo!=='laborer')continue;
   const name=u.fsm==='indo_a_obra'?'andar':u.fsm==='nivelando'?'nivelar':u.fsm==='martelando'?'martelar':null;
   if(!name||found.has(name))continue;
   if(name==='andar'&&(!Array.isArray(u.fsmData['caminho'])||u.fsmData['caminho'].length<3))continue;
   const tarefa=typeof u.fsmData['tarefa']==='string'?s.jobs.tarefas.porId[u.fsmData['tarefa']]:undefined;
   if(name==='martelar'&&(!tarefa||tarefa.tipo!=='construir'||!s.predios.porId[tarefa.destino]))continue;
   found.set(name,{tick:s.tick,id:u.id});writeFileSync(`${dir}/obreiro-spritecook-${name}.save.txt`,salvar(s));
  }
 }
 expect([...found.keys()].sort()).toEqual(['andar','martelar','nivelar']);expect(s.tick).toBeGreaterThan(inicio.tick);writeFileSync(`${dir}/obreiro-spritecook-fixture.json`,JSON.stringify(Object.fromEntries(found),null,2));
},30000);
