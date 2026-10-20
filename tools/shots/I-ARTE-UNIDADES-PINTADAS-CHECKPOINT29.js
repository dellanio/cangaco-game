'use strict';
const fs=require('node:fs');
const {URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');
const cfg=require('../../docs/planos/2026-10-18-producao-unidades-pintadas-checkpoint29.json');
const terreno=require('../../data/terrain.json');
async function roteiro(ctx){
 const {page,estado,capturar,afirmar}=ctx,dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';
 const save=fs.readFileSync(`${dir}/unidades-pintadas29.save.json`,'utf8');
 const fixture=JSON.parse(fs.readFileSync(`${dir}/unidades-pintadas29-posicoes.json`,'utf8'));
 await page.addInitScript(s=>window.localStorage.setItem('cangaco:partida',s),save);
 await page.goto(new URL(`/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=${cfg.unidades.map(u=>u.id).join(',')}`,page.url()).href);
 await page.waitForFunction(()=>window.__cangaco?.pronto);
 const canvas=await retanguloDoCanvas(page);
 async function centrar(){
  await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(fixture.origem.gx+5.5)*terreno.tile_px-canvas.width/2,scrollY:(fixture.origem.gy+4.5)*terreno.tile_px-canvas.height/2});
  await page.waitForTimeout(200);
 }
 async function zoom(z){
  await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);
  for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){
   await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(100);
  }
  afirmar((await estado()).camera.zoom===z,`zoom ${z}`);await centrar();
 }
 await zoom(1);const inicial=await estado();
 const vistos=inicial.unidadesRenderizadas.filter(u=>fixture.ids.includes(u.id)&&u.visivel);
 afirmar(vistos.length===29,'29personagens visiveis no zoom1');
 for(const u of cfg.unidades){
  const r=vistos.find(v=>v.id===`checkpoint29-${u.id}`);
  afirmar(r?.sprite===`unidade:${u.id}:atlas`&&r.frame?.startsWith(`${u.id}/parado/`),`${u.id}: repouso do piloto em jogo`);
 }
 await capturar('29-identidades-zoom-1');
 for(const z of [0.5,2]){await zoom(z);await capturar(`29-identidades-zoom-${z}`);}
 await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(150);
 const final=await estado();afirmar(final.tick===inicial.tick+1,'step real sem alterar formato da sim');
 fs.writeFileSync(`${dir}/unidades-pintadas29-estado.json`,JSON.stringify({vistos:vistos.map(u=>({id:u.id,frame:u.frame,sprite:u.sprite})),inicial,final},null,2));
}
module.exports={roteiro};
