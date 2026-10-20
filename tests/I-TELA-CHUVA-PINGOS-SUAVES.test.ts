import {describe,it,expect} from 'vitest';
import type Phaser from 'phaser';
import {readFileSync} from 'node:fs';
import cfg from '../data/clima-visual.json';
import {estilosDaChuva,materialDaChuva,ChuvaSuave} from '../src/render/chuva-suave';
import {gotasDaChuva} from '../src/render/clima-visual';
import {faseNoTick} from '../src/sim/clima';
import {transformacaoDoClima} from '../src/render/cobertura-clima';
import {ARQUIVOS,ARQUIVOS_DA_INTERFACE} from '../tools/data-schema.js';
import {validarInterface} from '../tools/data-rules.js';
class Imagem {
 visible=false;alpha=0;displayWidth=0;displayHeight=0;x=0;y=0;
 setOrigin(){return this;}setScrollFactor(){return this;}setDepth(){return this;}setTint(){return this;}
 setAlpha(v:number){this.alpha=v;return this;}setVisible(v:boolean){this.visible=v;return this;}
 setPosition(x:number,y:number){this.x=x;this.y=y;return this;}setDisplaySize(w:number,h:number){this.displayWidth=w;this.displayHeight=h;return this;}setRotation(){return this;}
}
function cenaContada(){
 const imagens:Imagem[]=[],chaves=new Set<string>();let materiais=0;
 const cena={add:{image(){const i=new Imagem();imagens.push(i);return i;}},textures:{exists:(k:string)=>chaves.has(k),remove:(k:string)=>chaves.delete(k),createCanvas(k:string,w:number,h:number){materiais++;chaves.add(k);let dados=new Uint8ClampedArray(w*h*4);const ctx={createImageData:()=>({data:new Uint8ClampedArray(dados.length)}),putImageData:(i:{data:Uint8ClampedArray})=>{dados=i.data.slice();},getImageData:()=>({data:dados.slice()})};return{getContext:()=>ctx,refresh(){}};}}};
 return{cena:cena as unknown as Phaser.Scene,imagens,materiais:()=>materiais};
}
describe('I-TELA-CHUVA-PINGOS-SUAVES — material e pool da chuva',()=>{
 it('perfis estaveis por semente, tres camadas, comprimentos/larguras/opacidades distintos',()=>{
  const e=estilosDaChuva(cfg);expect(e).toHaveLength(cfg.chuva.maximo);expect(e).toEqual(estilosDaChuva(cfg));expect(e).not.toEqual(estilosDaChuva({...cfg,semente:cfg.semente+1}));expect(new Set(e.map(v=>v.camada)).size).toBe(3);
  for(const v of e){const c=cfg.chuva.acabamento.camadas[v.camada]!;expect(v.comprimento).toBeGreaterThanOrEqual(c.comprimento*(1-cfg.chuva.acabamento.variacao));expect(v.comprimento).toBeLessThanOrEqual(c.comprimento*(1+cfg.chuva.acabamento.variacao));expect(v.alfa).toBeGreaterThan(0);expect(v.alfa).toBeLessThanOrEqual(1);expect(v.larguraPx).toBeGreaterThan(0);}
  expect(new Set(e.map(v=>v.larguraPx)).size).toBeGreaterThan(100);
 });
 it('material real RGBA tem transparencia continua e margens transparentes, sem barra retangular',()=>{
  const m=materialDaChuva(cfg.chuva.acabamento);expect([m.largura,m.altura]).toEqual([64,256]);const alfas=new Set<number>();for(let y=0;y<m.altura;y++)for(let x=0;x<m.largura;x++){const a=m.pixels[(y*m.largura+x)*4+3]!;alfas.add(a);if(y===0||y===m.altura-1||x===0||x===m.largura-1)expect(a).toBe(0);}
  expect(alfas.size).toBeGreaterThan(100);expect(Math.max(...alfas)).toBeGreaterThan(200);
 });
 it('pool/material nao crescem com quadro/zoom/resize ou seca; largura na tela e trajetorias preservadas',()=>{
  const c=cenaContada(),chuva=new ChuvaSuave(c.cena,cfg,1),fase=faseNoTick(0),gotas=gotasDaChuva(fase,0,1280,720,cfg),antes=JSON.stringify(gotas);
  let larguras:readonly number[]=[];
  for(const zoom of [.5,1,2]){
   const ajuste=transformacaoDoClima(1280,720,zoom,.5,.5),d=chuva.atualizar(gotas,ajuste);expect(d.ativas).toBe(gotas.length);expect(d.pool).toBe(cfg.chuva.maximo);expect(d.texturas).toBe(1);
   const atuais=c.imagens.map(i=>i.displayWidth*zoom);if(larguras.length)expect(atuais).toEqual(larguras);larguras=atuais;
   expect((c.imagens[0]!.x-640)*zoom+640).toBeCloseTo(gotas[0]!.x,8);
  }
  expect(chuva.atualizar([],transformacaoDoClima(1024,768,1,.5,.5)).ativas).toBe(0);
  chuva.atualizar(gotas,transformacaoDoClima(1280,720,1,.5,.5));expect(c.materiais()).toBe(1);expect(c.imagens).toHaveLength(cfg.chuva.maximo);expect(JSON.stringify(gotas)).toBe(antes);
 });
 it('validador recusa configuracao nova incompleta ou sem perfil suave valido',()=>{
  const ler=(ns:readonly string[])=>Object.fromEntries(ns.map(n=>[n,JSON.parse(readFileSync('data/'+n+'.json','utf8'))]));const dados=ler(ARQUIVOS),ui=ler(ARQUIVOS_DA_INTERFACE);
  expect(validarInterface(dados,ui)).toEqual([]);
  const errado=structuredClone(cfg);errado.chuva.acabamento.material.superamostragem=0;expect(validarInterface(dados,{...ui,'clima-visual':errado})).toContain('interface/clima-visual: chuva.acabamento.material invalido');
  const perfil=structuredClone(cfg);perfil.chuva.acabamento.perfilAlfa[0]=[0,1];expect(validarInterface(dados,{...ui,'clima-visual':perfil})).toContain('interface/clima-visual: chuva.acabamento.perfilAlfa precisa de extremos transparentes e posicoes crescentes');
 });
});
