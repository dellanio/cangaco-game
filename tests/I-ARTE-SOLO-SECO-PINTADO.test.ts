import { mascarasDoSoloPintado } from '../src/render/mistura-do-solo-pintado';
import { mascarasDaBorda } from '../src/render/terreno-natural';
import natural from '../data/terreno-natural.json';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/solo-seco-pintado-piloto.json';
import piloto from '../assets/depuracao/pintados/solo-seco-manifesto.json';
import normal from '../assets/manifest.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {texturasDoSoloSecoPintado} from '../src/render/solo-seco-pintado-piloto';
import {texturasParaCarregar} from '../src/render/sprites';
import type {Manifesto} from '../src/render/manifesto';
interface Arquivo {readonly arquivo:string;readonly master:string;readonly sha256:string;readonly sha256Master:string}
const arquivos=cfg.arquivos as Record<string,Record<string,Arquivo>>;
const sha=(p:string)=>createHash('sha256').update(readFileSync('assets/'+p)).digest('hex');
const ler=(p:string)=>decodePng(readFileSync('assets/'+p));
function medidas(a:ReturnType<typeof ler>){let sum=0,sq=0;const rgb=[0,0,0],n=a.width*a.height;for(let p=0;p<a.data.length;p+=4){const l=cfg.luminancia.reduce((v,k,i)=>v+k*a.data[p+i]!,0);sum+=l;sq+=l*l;for(let k=0;k<3;k++)rgb[k]!+=a.data[p+k]!;}return{rgb:rgb.map(v=>v/n),media:sum/n,desvio:Math.sqrt(sq/n-(sum/n)**2)};}
describe('I-ARTE-SOLO-SECO-PINTADO — superficiessecas e bordas',()=>{
 it('tres entradas/oito campos,exatos40URLs e44estados normais protegidos',()=>{
  expect(piloto.assets.map(a=>a.id)).toEqual(['grama','areia','rocha']);let normais=0,total=0;
  for(const e of piloto.assets){expect(Object.keys(e).sort()).toEqual(['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'].sort());expect(e.tipo).toBe('terreno');expect(e.footprint).toEqual([1,1]);expect(e.tamanho).toEqual([64,64]);expect(e.anchor).toEqual([.5,1]);const old=(cfg.entradasNormais as Record<string,unknown>)[e.id];expect(normal.assets.find(a=>a.id===e.id&&a.tipo==='terreno')).toEqual(old);
   const keys=e.id==='grama'?cfg.estados:[...cfg.estados,...Array.from({length:16},(_,i)=>'borda-grama-m'+i)];expect(Object.keys(e.estados).sort()).toEqual([...keys].sort());total+=Object.keys(arquivos[e.id]!).length;
   for(const[s,v]of Object.entries((cfg.normais as Record<string,Record<string,{arquivo:string;sha256:string}>>)[e.id]!)){normais++;expect(sha(v.arquivo)).toBe(v.sha256);if(e.id==='rocha'&&cfg.estados.includes(s))expect((e.estados as Record<string,string>)[s]).toBe(v.arquivo);}
  }expect(total).toBe(40);expect(normais).toBe(44);
 });
 itFontes('fontes/proveniencia,derivados64 e masters128 comhashes corretos',()=>{
  expect(cfg.fontes.areia.sha256).toBe('90e9c9f1736f210f850b9914c14c52bd8aeb6b94c78f98803c4b5da4d85d1c36');
  for(const v of Object.values(cfg.fontes)){expect(sha(v.arquivo)).toBe(v.sha256);expect(v.geracao).toMatch(/^exec-/);expect(readFileSync('assets/'+v.prompt,'utf8').length).toBeGreaterThan(0);}
  for(const[id,estados]of Object.entries(arquivos))for(const[s,v]of Object.entries(estados)){expect(sha(v.arquivo)).toBe(v.sha256);expect(sha(v.master)).toBe(v.sha256Master);expect((piloto.assets.find(a=>a.id===id)!.estados as Record<string,string>)[s]).toBe(v.arquivo);const a=ler(v.arquivo),b=ler(v.master);expect([a.width,a.height]).toEqual([cfg.tamanho,cfg.tamanho]);expect([b.width,b.height]).toEqual([cfg.master,cfg.master]);}
 });
 it('solo terroso,areia mais clara,contraste baixo semcor chapada e quatrovariantesopacas',()=>{
  for(const id of['grama','areia']){const hashes=new Set<string>();for(const s of cfg.estados){const v=arquivos[id]![s]!,a=ler(v.arquivo),q=medidas(a);hashes.add(v.sha256);expect(q.rgb[0]!).toBeGreaterThan(q.rgb[1]!);expect(q.rgb[0]!).toBeGreaterThan(q.rgb[2]!);expect(q.desvio).toBeGreaterThanOrEqual(cfg.desvioMin);expect(q.desvio).toBeLessThanOrEqual(cfg.desvioMax);for(let i=3;i<a.data.length;i+=4)expect(a.data[i]).toBe(255);}expect(hashes.size).toBe(4);}
  expect(medidas(ler(arquivos.areia!.padrao!.arquivo)).media-medidas(ler(arquivos.grama!.padrao!.arquivo)).media).toBeGreaterThanOrEqual(cfg.diferencaMinDeLuminosidade);
 });
 it('costuras de todosospares de variantes e eixos dentro do contrato',()=>{
  for(const id of['grama','areia']){const imgs=cfg.estados.map(s=>ler(arquivos[id]![s]!.arquivo));for(const a of imgs)for(const b of imgs)for(const eixo of['x','y']){const n=a.width;let total=0;for(let t=0;t<n;t++)for(let k=0;k<3;k++){const pa=eixo==='x'?(t*n+n-1)*4+k:((n-1)*n+t)*4+k,pb=eixo==='x'?(t*n)*4+k:t*4+k;total+=Math.abs(a.data[pa]!-b.data[pb]!);}expect(total/(n*3)).toBeLessThanOrEqual(cfg.costuraMax);}}
 });
 it('variantesrotacionam a mesma pintura de albedo,sem criar sombras ou detalhes novos',()=>{
  for(const id of['grama','areia']){const b=ler(arquivos[id]!.padrao!.arquivo),n=b.width;cfg.estados.forEach((s,i)=>{const a=ler(arquivos[id]![s]!.arquivo);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let sx=x,sy=y;for(let j=0;j<cfg.rotacoes[i]!;j++){const nx=n-1-sy;sy=sx;sx=nx;}for(let k=0;k<4;k++)expect(a.data[(y*n+x)*4+k]).toBe(b.data[(sy*n+sx)*4+k]);}});}
 });
 itFontes('32mascaras cardinais64/128:meiosativos,inativoslivres,centrolivre e m0transparente',()=>{
  for(const id of['areia','rocha'])for(let mask=0;mask<16;mask++){const v=arquivos[id]!['borda-grama-m'+mask]!;for(const arquivo of[v.arquivo,v.master]){const a=ler(arquivo),n=a.width,alpha=(x:number,y:number)=>a.data[(y*n+x)*4+3]!;expect(alpha(Math.floor(n/2),Math.floor(n/2))).toBe(0);for(const[bit,x,y]of[[1,Math.floor(n/2),0],[2,n-1,Math.floor(n/2)],[4,Math.floor(n/2),n-1],[8,0,Math.floor(n/2)]] as const)expect(alpha(x,y)>=128).toBe(Boolean(mask&bit));if(mask===0)for(let i=3;i<a.data.length;i+=4)expect(a.data[i]).toBe(0);}}
 });
 itFontes('bordas recortam a mesma terra castanha,sem introduzir franja verde por cor',()=>{
  for(const pasta of['arquivo','master'] as const){const solo=ler(arquivos.grama!.padrao![pasta]);for(const id of['areia','rocha'])for(let mask=0;mask<16;mask++){const a=ler(arquivos[id]!['borda-grama-m'+mask]![pasta]);let divergentes=0;for(let p=0;p<a.data.length;p+=4)for(let k=0;k<3;k++)if(a.data[p+k]!==solo.data[p+k])divergentes++;expect(divergentes,id+' m'+mask+' '+pasta).toBe(0);}}
 });
 it('loader mudasomente40URLs;rocha4normal e outrosestadosconservados',()=>{
  const old=Object.values(cfg.entradasNormais),m={versao:1,assets:old} as unknown as Manifesto,urls=Object.fromEntries(old.flatMap(a=>Object.values(a.estados).map(p=>[p,'normal:'+p])));
  const esperado=Object.entries(arquivos).flatMap(([id,estados])=>Object.keys(estados).map(s=>'terreno:'+id+':'+s));expect(Object.keys(texturasDoSoloSecoPintado).sort()).toEqual(esperado.sort());
  const a=texturasParaCarregar(m,urls,new Set(),undefined,{}),b=texturasParaCarregar(m,urls,new Set(),undefined,{...texturasDoSoloSecoPintado,'terreno:grama:outono':'indevido'});expect(a).toHaveLength(44);expect(b).toHaveLength(44);
  for(const e of old)for(const[s,p]of Object.entries(e.estados)){const chave='terreno:'+e.id+':'+s,v=arquivos[e.id]![s];expect(a.find(t=>t.chave===chave)!.url).toBe('normal:'+p);expect(b.find(t=>t.chave===chave)!.url).toBe(v?texturasDoSoloSecoPintado[chave]:'normal:'+p);}
 });
 it('mistura continua atravessa limite grama/areia;sonda antiga acusa salto e outrosdominios ficam livres',()=>{
  const n=natural.amostrasPorTile,w=4*n,h=n,tipo=(gx:number):'grama'|'areia'|'outro'=>gx===0?'grama':gx===1?'areia':'outro';
  const g=medidas(ler(arquivos.grama!.padrao!.arquivo)).rgb,a=medidas(ler(arquivos.areia!.padrao!.arquivo)).rgb;
  const misturar=(base:number[],alfa:number,frente:number[])=>base.map((v,i)=>v*(1-alfa)+frente[i]!*alfa);
  for(const f of[0,.25,.5,.75,1]){const campo={largura:w,altura:h,areia:new Float32Array(w*h).fill(f)},antes=new Float32Array(campo.areia),m=mascarasDoSoloPintado(campo,tipo,n);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x<2*n){expect(m.grama[i]).toBe(255);expect(m.areia[i]).toBe(Math.round(f*255));}else{expect(m.grama[i]).toBe(0);expect(m.areia[i]).toBe(0);}}
   expect(campo.areia).toEqual(antes);const esquerda=n-1,direita=n;expect(misturar(g,m.areia[esquerda]!/255,a)).toEqual(misturar(g,m.areia[direita]!/255,a));
   const velha=mascarasDaBorda(campo,tipo,n),alphaA=(velha.areia[esquerda]!+velha.areia[direita]!)/(2*255),alphaG=(velha.grama[esquerda]!+velha.grama[direita]!)/(2*255);
   const oldG=misturar(misturar(g,alphaA,a),alphaG,g),oldA=misturar(misturar(a,alphaA,a),alphaG,g);expect(oldG.some((v,i)=>Math.abs(v-oldA[i]!)>1)).toBe(true);
  }
 });
});
