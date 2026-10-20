import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import cfg from '../data/clima-visual.json';
import vento from '../data/vento.json';
import {perlin2D} from '../src/render/perlin';
import {gotasDaChuva} from '../src/render/clima-visual';
import {transformacaoDoVento,faseDoTile,fatoresDaArvore} from '../src/render/vento';
import {faseNoTick} from '../src/sim/clima';
import {validarInterface,validarVento} from '../tools/data-rules.js';
import {ARQUIVOS,ARQUIVOS_DA_INTERFACE} from '../tools/data-schema.js';
import {gravarEvidencia} from './helpers/evidence';
const base={...cfg,chuva:{...cfg.chuva,perlin:{...cfg.chuva.perlin,intensidade:0}}};
const inverno=faseNoTick(0);
describe('I-TELA-CLIMA-RUIDO-PERLIN — chuva e vento organicos',()=>{
 it('gradientes semeados, negativos, limites e zero na grade; campos distintos por semente',()=>{
  let distintos=0,maximo=0;
  for(let x=-8;x<=8;x++)for(let y=-8;y<=8;y++){
   expect(perlin2D(x,y,93)).toBe(0);
   const a=perlin2D(x+.31,y+.67,93);expect(a).toBe(perlin2D(x+.31,y+.67,93));expect(Number.isFinite(a)).toBe(true);
   expect(Math.abs(a)).toBeLessThanOrEqual(1);maximo=Math.max(maximo,Math.abs(a));
   if(a!==perlin2D(x+.31,y+.67,94))distintos++;
  }
  expect(distintos).toBeGreaterThan(200);expect(maximo).toBeGreaterThan(.2);
 });
 it('continuidade de valor e derivada nas duas fronteiras da grade e amostras proximas',()=>{
  const e=1e-4;
  for(let n=-3;n<=3;n++)for(const trocar of [false,true]){
   const f=(v:number)=>trocar?perlin2D(.37,v,1930):perlin2D(v,.37,1930);
   expect(Math.abs(f(n+e)-f(n-e))).toBeLessThan(.001);
   const esquerda=(f(n)-f(n-e))/e,direita=(f(n+e)-f(n))/e;
   expect(Math.abs(esquerda-direita)).toBeLessThan(.001);
   expect(Math.abs(f(n+.24+e)-f(n+.24))).toBeLessThan(.001);
  }
 });
 it('chuva conserva numero/queda, usa deriva limitada, tangente consistente e sem dependencia de camera',()=>{
  let maiorDeriva=0;
  for(const t of [0,7.25,48,123.7,500]){
   const atual=gotasDaChuva(inverno,t,1280,720,cfg),antes=gotasDaChuva(inverno,t,1280,720,base);
   expect(atual).toEqual(gotasDaChuva(inverno,t,1280,720,cfg));expect(atual).toHaveLength(cfg.chuva.maximo);
   for(let i=0;i<atual.length;i++){
    const a=atual[i]!,b=antes[i]!;
    expect(a.y).toBe(b.y);expect(a.dy).toBe(b.dy);expect(b.dx).toBe(-cfg.chuva.comprimentoPx*cfg.chuva.inclinacao);
    expect(a.x-b.x).toBeCloseTo(a.derivaPx,10);expect(Math.abs(a.derivaPx)).toBeLessThanOrEqual(cfg.chuva.perlin.intensidade);
    maiorDeriva=Math.max(maiorDeriva,Math.abs(a.derivaPx));
   }
  }
  const a=gotasDaChuva(inverno,8,1280,720,cfg),b=gotasDaChuva(inverno,8.001,1280,720,cfg);
  for(let i=0;i<a.length;i++)expect(Math.abs(a[i]!.derivaPx-b[i]!.derivaPx)).toBeLessThan(.01);
  const de=gotasDaChuva(inverno,7.5,1280,720,cfg),meio=gotasDaChuva(inverno,8,1280,720,cfg),ate=gotasDaChuva(inverno,8.5,1280,720,cfg);
  let conferidos=0;
  for(let i=0;i<de.length;i++)if(ate[i]!.y>de[i]!.y){expect(meio[i]!.dx/meio[i]!.dy).toBeCloseTo((ate[i]!.x-de[i]!.x)/(ate[i]!.y-de[i]!.y),8);conferidos++;}
  expect(conferidos).toBeGreaterThan(190);expect(maiorDeriva).toBeGreaterThan(2);
  expect(gotasDaChuva(null,8,1280,720,cfg)).toHaveLength(0);expect(gotasDaChuva(faseNoTick(3601),8,1280,720,cfg)).toHaveLength(0);
  gravarEvidencia('I-TELA-CLIMA-RUIDO-PERLIN',{maiorDerivaPx:maiorDeriva,limiteDerivaPx:cfg.chuva.perlin.intensidade,tangentesConferidas:conferidos});
 });
 it('vento mistura ruido real, preserva teto/pe/forca zero e atraso das rajadas',()=>{
  const sem={...vento,perlin:{...vento.perlin,intensidade:0}};
  const valores=new Set<number>();let diferencas=0;
  for(let t=0;t<180;t+=3)for(const [x,y] of [[3,4],[4,4],[20,7]]){
   const a=transformacaoDoVento(vento,t,.2,x!,y!,13,17),b=transformacaoDoVento(sem,t,.2,x!,y!,13,17);
   expect(a).toEqual(transformacaoDoVento(vento,t,.2,x!,y!,13,17));expect(a.intensidadeDaRajada).toBe(b.intensidadeDaRajada);
   expect([a.xPe,a.yPe,a.origem]).toEqual([13,17,[.5,1]]);expect(Math.abs(a.deslocamentoGraus)).toBeLessThanOrEqual(vento.amplitudeMaximaGraus);
   const f=fatoresDaArvore(vento,'presente',x!,y!);
   const antiga=vento.amplitudeMaximaGraus*f.amplitude*vento.forca*Math.sin((t+.2)/f.periodoTicks*Math.PI*2+faseDoTile(x!,y!)*Math.PI*2)*(1+b.intensidadeDaRajada)/2;
   expect(b.deslocamentoGraus).toBeCloseTo(antiga,12);
   expect(transformacaoDoVento({...vento,forca:0},t,.2,x!,y!,13,17).deslocamentoGraus).toBe(0);
   valores.add(a.ruido);if(a.deslocamentoGraus!==b.deslocamentoGraus)diferencas++;
   const proximo=transformacaoDoVento(vento,t,.201,x!,y!,13,17);expect(Math.abs(proximo.ruido-a.ruido)).toBeLessThan(.001);
  }
  expect(valores.size).toBeGreaterThan(100);expect(diferencas).toBeGreaterThan(100);
 });
 it('reprova ruido ausente, semente invalida, escalas nulas/infinitas e mistura fora de limite',()=>{
  const ler=(ns:readonly string[])=>Object.fromEntries(ns.map(n=>[n,JSON.parse(readFileSync('data/'+n+'.json','utf8'))]));const dados=ler(ARQUIVOS),ui=ler(ARQUIVOS_DA_INTERFACE);
  expect(validarInterface(dados,ui)).toEqual([]);
  for(const p of [undefined,{...vento.perlin,semente:-1},{...vento.perlin,periodoTicks:0},{...vento.perlin,escalaEspacial:Infinity},{...vento.perlin,intensidade:1.01}]){
   const erros:string[]=[];validarVento({...vento,perlin:p},erros);expect(erros.some(e=>e.includes('perlin'))).toBe(true);
  }
  for(const p of [undefined,{...cfg.chuva.perlin,intensidade:-1},{...cfg.chuva.perlin,periodoTicks:NaN}])expect(validarInterface(dados,{...ui,'clima-visual':{...cfg,chuva:{...cfg.chuva,perlin:p}}}).some(e=>e.includes('perlin'))).toBe(true);
 });
});
