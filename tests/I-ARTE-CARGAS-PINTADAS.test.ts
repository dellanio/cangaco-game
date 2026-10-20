import { manifestoAntesDoToco } from './helpers/manifesto-antes-do-toco';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/cargas-pintadas-piloto.json';
import produtos from '../assets/depuracao/pintados/mercadorias/manifesto.json';
import manifesto from '../assets/depuracao/pintados/manifesto.json';
import normal from '../assets/manifest.json';
import pontosNormais from '../data/carga-nas-maos.json';
import {animacaoComCarga} from '../src/render/acao-de-unidade';
import {pontoDaCargaNasMaos} from '../src/render/carga-nas-maos';
import type {CargaNasMaos} from '../src/render/carga-nas-maos';
import type {IconesDeMercadoria} from '../src/render/icone-da-mercadoria';
import {errosDosIconesDeMercadoria,chaveDoIcone} from '../src/render/icone-da-mercadoria';
import {texturasDosIcones} from '../src/render/sprites';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import type {Direcao} from '../src/render/manifesto';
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
 itFontes('todos os PNGs sao64x64 com alfa, margem e desenho nao vazio; oito campos e origem preservados',()=>{
  for(const entrada of produtos.assets){
   for(const campo of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(entrada).toHaveProperty(campo);
   expect(entrada.anchor).toEqual([0.5,1]);
   const img=decodePng(arquivo('assets/'+entrada.estados.unidade));
   expect([img.width,img.height]).toEqual([64,64]);
   let pintados=0,transparentes=0;const cores=new Set<string>();
   for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){const i=(y*img.width+x)*4,a=img.data[i+3]!;
    if(a===0)transparentes++;if(a>=128){pintados++;cores.add([...img.data.subarray(i,i+3)].join(','));}
    if(x<cfg.icones.margem||x>=img.width-cfg.icones.margem||y<cfg.icones.margem||y>=img.height-cfg.icones.margem)expect(a,entrada.id+' margem').toBe(0);
   }
   expect(pintados,entrada.id).toBeGreaterThan(40);
   expect(transparentes/(64*64),entrada.id).toBeGreaterThan(0.2);
   expect(cores.size,entrada.id).toBeGreaterThan(30);
   const categoria=cfg.icones.categorias.find(c=>c.ids.includes(entrada.id))!;
   expect(sha(arquivo('assets/'+entrada.origem.base))).toBe(categoria.sha256);
  }
  expect(errosDosIconesDeMercadoria(produtos.icones.mercadorias as unknown as IconesDeMercadoria,ids,p=>{const i=decodePng(arquivo('assets/'+p));return[i.width,i.height];})).toEqual([]);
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
 it('com carga parada o piloto sustenta o produto; sem a pose extra o comportamento normal fica igual',()=>{
  const novo={carregando:{},carregando_parado:{}};
  expect(animacaoComCarga('parado',true,novo)).toBe('carregando_parado');
  expect(animacaoComCarga('andar',true,novo)).toBe('carregando');
  expect(animacaoComCarga('parado',false,novo)).toBe('parado');
  expect(animacaoComCarga('parado',true,{carregando:{}})).toBe('parado');
  expect(animacaoComCarga('atacar',true,novo)).toBe('atacar');
 });
 it('oito pontos pintados respeitam frente/costas e preservam o espelho antigo',()=>{
  for(const dir of dirs){const p=pontoDaCargaNasMaos(dir,cfg.cargaNasMaos as CargaNasMaos);
   expect(p).toEqual(cfg.cargaNasMaos.pontos[dir as keyof typeof cfg.cargaNasMaos.pontos]);
   expect(p.atras).toBe(['n','ne','no'].includes(dir));
  }
  expect(pontoDaCargaNasMaos('o',pontosNormais)).toEqual({...pontosNormais.pontos.l,x:-pontosNormais.pontos.l.x});
  expect(pontoDaCargaNasMaos('s',pontosNormais)).toEqual(pontosNormais.pontos.s);
 });
 it('o loader escolhe a URL pintada so quando fornecida, respeita semArte e o arquivo ausente',()=>{
  const icones={...normal.icones.mercadorias,...normal.icones.colheitas} as unknown as IconesDeMercadoria;
  const normais=Object.fromEntries(Object.entries(icones).filter(([,i])=>typeof i==='object').map(([id,i])=>[(i as {arquivo:string}).arquivo,'normal/'+id]));
  const pintados=Object.fromEntries(ids.map(id=>[chaveDoIcone(id),'pintado/'+id]));
  const lista=texturasDosIcones(icones,normais,new Set(),pintados);
  expect(lista).toHaveLength(29);expect(lista.every(t=>t.url.startsWith('pintado/'))).toBe(true);
  expect(texturasDosIcones(icones,normais,new Set(),{}).every(t=>t.url.startsWith('normal/'))).toBe(true);
  expect(texturasDosIcones(icones,normais,new Set(['stone']),pintados).some(t=>t.chave===chaveDoIcone('stone'))).toBe(false);
  expect(texturasDosIcones(icones,{},new Set(),{})).toHaveLength(0);
 });
});
