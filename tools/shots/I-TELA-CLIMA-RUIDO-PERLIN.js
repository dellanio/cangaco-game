'use strict';
const fs=require('node:fs');
const {URL}=require('node:url');
const chuva=require('./I-TELA-CHUVA-PINGOS-SUAVES');
const mapa=require('../../data/maps/sertao-128.json');
async function roteiro(ctx){
 const {page,estado,afirmar,capturar}=ctx;
 await page.goto(new URL('/?pausado&semNevoa&arte=pintada&previaCorrecoes=1',page.url()).href);
 await page.waitForFunction(()=>window.__cangaco?.pronto&&window.__cangaco.qualidadeDaChuva);
 let melhor={x:0,y:0,n:0};
 for(let y=0;y<mapa.altura-8;y+=4)for(let x=0;x<mapa.largura-12;x+=4){const n=mapa.recursos.tree.filter(([gx,gy])=>gx>=x&&gx<x+12&&gy>=y&&gy<y+8).length;if(n>melhor.n)melhor={x,y,n};}
 await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:p.x*64,scrollY:p.y*64}),melhor);await page.waitForTimeout(150);
 const rows=[];
 for(const z of [.5,1,2]){
  const c=await page.locator('#jogo canvas').boundingBox();await page.mouse.move(c.x+c.width/2,c.y+c.height/2);
  for(let i=0;i<14&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom<z?-120:120);await page.waitForTimeout(80);}
  await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(120);
  const s=await estado(),arvores=Object.values(s.arvoresDoVentoNaVista);
  afirmar(s.camera.zoom===z,'zoom '+z);afirmar(arvores.some(a=>a.copa),'copa animada na vista');
  afirmar(arvores.length>0&&arvores.every(a=>Number.isFinite(a.ruido)&&Math.abs(a.ruido)<=1),'ruido real limitado no vento');
  afirmar(arvores.every(a=>a.rotacaoDoTronco===0),'troncos fixos');
  afirmar(s.qualidadeDaChuva.amostras.some(a=>Math.abs(a.derivaPx)>.01),'deriva Perlin aplicada aos pingos');
  rows.push({zoom:z,vento:s.arvoresDoVentoNaVista,chuva:s.qualidadeDaChuva});await capturar('vento-chuva-zoom-'+z);
 }
 const antes=await estado(),tick=antes.tick;
 await page.keyboard.press('p');await page.waitForFunction(t=>window.__cangaco.tick>=t+4,tick);await page.keyboard.press('p');await page.waitForTimeout(120);
 const depois=await estado();afirmar(Object.entries(depois.arvoresDoVentoNaVista).some(([k,a])=>antes.arvoresDoVentoNaVista[k]?.ruido!==a.ruido),'campo muda com tick real');
 afirmar(Object.entries(depois.arvoresDoVentoNaVista).some(([k,a])=>a.copa&&antes.arvoresDoVentoNaVista[k]?.anguloGraus!==a.anguloGraus),'copa muda no trecho despausado');
 await capturar('outro-instante');await page.waitForTimeout(120);afirmar((await estado()).vegetacaoBalancando===0,'pausa nao atualiza vegetacao');
 fs.writeFileSync((process.env.CANGACO_EVIDENCIA_DIR??'test-output')+'/perlin-no-jogo.json',JSON.stringify({rows,depois:depois.arvoresDoVentoNaVista},null,2));
 // Prova tambem cobertura, pan, resize, material unico e controle na seca.
 await chuva.roteiro(ctx);
}
module.exports={roteiro};
