import {gameData} from '../src/sim/data';
import {createInitialState} from '../src/sim/state';
import {step} from '../src/sim/tick';
import {salvar} from '../src/sim/save';
import {canPlowField} from '../src/sim/campos';
import {describe,it,expect} from 'vitest';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {alfaDoRocado,atlasDosRocados,indiceComBordaDoRocado,vizinhosDoRocado,recuoDaBordaDaRoca} from '../src/render/roca-bordas';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import milho from '../data/chao-arado-pintado-piloto.json';
const n=64,rec={tipo:'corn',quantidade:0} as const;
const primeiro=(a:Uint8ClampedArray,x:number)=>{for(let y=0;y<n;y++)if(a[y*n+x]!>=128)return y;return -1;};
describe('I-TELA-ROCADOS-CONTORNO-IRREGULAR — cobertura natural',()=>{
 it('16vizinhancas contam ambas culturas, inclusive pousio, sem mutar o estado',()=>{
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]] as const;
  for(let mask=0;mask<16;mask++){
   const recursos:Record<string,typeof rec|{tipo:'grapes';quantidade:number}>={'0,0':rec};
   dirs.forEach(([x,y],i)=>{if(mask&(1<<i))recursos[x+','+y]={tipo:'grapes',quantidade:0};});
   const before=JSON.stringify(recursos);expect(vizinhosDoRocado(recursos,0,0)).toBe(mask);expect(JSON.stringify(recursos)).toBe(before);
   const alfa=alfaDoRocado(n,mask,0,123);expect(alfa[32*n+32]).toBe(255);
   for(let side=0;side<4;side++){
    const coords=[[32,0],[63,32],[32,63],[0,32]][side]!;
    expect(alfa[coords[1]!*n+coords[0]!]).toBe(mask&(1<<side)?255:0);
   }
  }
 });
 it('mesma posicao/perfil/semente reproduz; contorno varia, mas extremos coincidem entre tiles',()=>{
  const a=alfaDoRocado(n,14,0,123);expect(alfaDoRocado(n,14,0,123)).toEqual(a);expect(alfaDoRocado(n,14,0,124)).not.toEqual(a);
  const perfil=Array.from({length:n},(_,x)=>primeiro(a,x));expect(Math.max(...perfil)-Math.min(...perfil)).toBeGreaterThanOrEqual(2);
  const b=alfaDoRocado(n,14,3,123);for(let y=0;y<n;y++)expect(a[y*n+n-1]).toBe(b[y*n]);
  for(let v=0;v<16;v++){expect(recuoDaBordaDaRoca(0,v,123)).toBe(recuoDaBordaDaRoca(1,v,123));}
 });
 it('terreno arado inicial conserva cobertura quando recurso nao existe, inclusive no reload',()=>{
  const solos=new Set(['0,0','1,0']);expect(vizinhosDoRocado({},0,0,solos)).toBe(2);expect(vizinhosDoRocado({'1,0':rec},0,0,solos)).toBe(2);expect(vizinhosDoRocado({},0,0)).toBe(0);
 });
 it('retangulo,L,buraco e isolado recalculam as bordas quando vizinho entra/sai',()=>{
  const r:Record<string,typeof rec>={};for(let y=0;y<3;y++)for(let x=0;x<3;x++)r[x+','+y]=rec;
  expect(vizinhosDoRocado(r,1,1)).toBe(15);delete r['1,0'];expect(vizinhosDoRocado(r,1,1)).toBe(14);r['1,0']=rec;expect(vizinhosDoRocado(r,1,1)).toBe(15);
  delete r['1,1'];expect(vizinhosDoRocado(r,0,1)&2).toBe(0);expect(vizinhosDoRocado({'0,0':rec},0,0)).toBe(0);
  expect(vizinhosDoRocado({'0,0':rec,'1,0':rec,'0,1':rec},0,0)).toBe(6);
 });
 it('step adiciona roçado de verdade e muda a borda do vizinho sem tocar no estado anterior',()=>{
  const antes=createInitialState(1,gameData),tile={gx:31,gy:35};
  expect(canPlowField(antes,'corn',[tile]).ok).toBe(true);const mascara=vizinhosDoRocado(antes.recursos,30,35);expect(mascara&2).toBe(0);
  let depois=step(antes,[{type:'PlowField',recurso:'corn',tiles:[tile]}],gameData);
  for(let i=0;i<2500&&!depois.recursos['31,35'];i++)depois=step(depois,[],gameData);
  expect(depois.recursos['31,35']?.tipo).toBe('corn');expect(vizinhosDoRocado(depois.recursos,30,35)&2).toBe(2);
  expect(vizinhosDoRocado(antes.recursos,30,35)).toBe(mascara);
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});
  writeFileSync(dir+'/borda-antes-step.save.txt',salvar(antes));writeFileSync(dir+'/borda-depois-step.save.txt',salvar(depois));
 });
 it('indices nao colidem; tiles internos conservam1..8; atlas2D e gutters copiam somente seu proprio tile',()=>{
  const indexes=new Set<number>();for(let b=1;b<=8;b++)for(let m=0;m<16;m++){const i=indiceComBordaDoRocado(b,m);expect(indexes.has(i)).toBe(false);indexes.add(i);if(m===15)expect(i).toBe(b);}
  expect(indexes.size).toBe(128);
  const fontes=Object.values(milho.arquivos).map(v=>new Uint8ClampedArray(decodePng(readFileSync('assets/'+v.arquivo)).data));
  const antes=fontes.map(a=>a.slice()),a=atlasDosRocados([...fontes,...fontes],n,123,true);expect([a.largura,a.altura]).toEqual([1088,612]);expect(a.largura).toBeLessThan(2048);
  const at=(idx:number,x:number,y:number)=>{const passo=n+a.espacamento;return (Math.floor(idx/a.colunas)*passo+a.margem+y)*a.largura*4+((idx%a.colunas)*passo+a.margem+x)*4;};
  for(const m of [0,7,14,15]){const idx=indiceComBordaDoRocado(1,m);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=at(idx,x,y);for(let c=0;c<3;c++)expect(a.pixels[p+c]).toBe(fontes[0]![(y*n+x)*4+c]);if(m===15)expect(a.pixels[p+3]).toBe(255);}}
  for(let x=0;x<n;x++)for(let c=0;c<4;c++)expect(a.pixels[at(121,x,-1)+c]).toBe(a.pixels[at(121,x,0)+c]);
  expect(fontes).toEqual(antes);const normal=atlasDosRocados([...fontes,...fontes],n,123,false);expect(normal.quantidade).toBe(9);expect([normal.largura,normal.altura]).toEqual([612,68]);
 });
});
