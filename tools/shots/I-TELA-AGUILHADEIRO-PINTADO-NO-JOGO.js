'use strict';
const fs=require('node:fs');
const {URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');
const cfg=require('../../data/aguilhadeiro-pintado-base.json');
const terreno=require('../../data/terrain.json');
async function roteiro(ctx){
 const {page,estado,capturar,afirmar}=ctx;
 const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';
 const save=fs.readFileSync(`${dir}/aguilhadeiro-pintado.save.json`,'utf8');
 const fixture=JSON.parse(fs.readFileSync(`${dir}/aguilhadeiro-pintado-posicoes.json`,'utf8'));
 const pedidos=[];
 page.on('response',r=>{if(r.url().includes('/assets/depuracao/pintados/bases/')&&r.url().includes('.png'))pedidos.push(r.url());});
 await page.addInitScript(s=>window.localStorage.setItem('cangaco:partida',s),save);
 await page.goto(new URL(`/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=serf,laborer,${cfg.unidades.map(u=>u.id).join(',')}`,page.url()).href);
 await page.waitForFunction(()=>window.__cangaco?.pronto);
 await page.waitForTimeout(250);
 const rect=await retanguloDoCanvas(page);
 await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(fixture.origem.gx+3.5)*terreno.tile_px-rect.width/2,scrollY:(fixture.origem.gy+0.5)*terreno.tile_px-rect.height/2});
 await page.waitForTimeout(200);
 const inicial=await estado();
 fs.writeFileSync(`${dir}/aguilhadeiro-pintado-inicial.json`,JSON.stringify(inicial,null,2));
 for(const {id} of cfg.unidades){
  afirmar(pedidos.some(p=>p.includes(`/${id}.png`)),`${id}: atlas carregado`);
  afirmar(inicial.unidadesRenderizadas.some(u=>u.id===`base-pintada-${id}`&&u.visivel&&u.frame?.startsWith(`${id}/parado/`)&&u.sprite===`unidade:${id}:atlas`),`${id}: base em repouso no mundo`);
 }
 const canvas=await retanguloDoCanvas(page);
 async function zoom(n){
  await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);
  for(let i=0;i<12&&(await estado()).camera.zoom!==n;i++){
   await page.mouse.wheel(0,(await estado()).camera.zoom>n?200:-200);await page.waitForTimeout(100);
  }
  afirmar((await estado()).camera.zoom===n,`zoom ${n}`);
  await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(fixture.origem.gx+3.5)*terreno.tile_px-canvas.width/2,scrollY:(fixture.origem.gy+0.5)*terreno.tile_px-canvas.height/2});
  await page.waitForTimeout(150);
 }
 for(const z of [2,1,0.5]){await zoom(z);await capturar(`aguilhadeiro-pintado-no-jogo-zoom-${z}`);}
 await page.evaluate(()=>window.__cangaco.avancar(3));await page.waitForTimeout(150);
 afirmar((await estado()).tick>inicial.tick,'step real avanca sem erro');
 // Nao simular caminhada por troca de pose: o roteiro existente aciona uma obra pelo input.
 await require('./arquivo/F-SPR').roteiro(ctx);
 const final=await estado();
 afirmar(final.unidadesRenderizadas.some(u=>['serf','laborer'].includes(u.tipo)&&u.animacao!=='parado'&&u.frame),'personagem em movimento/trabalho usa animacao existente');
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(`${dir}/aguilhadeiro-pintado-no-jogo-estado.json`,JSON.stringify({pedidos,inicial,final},null,2));
}
module.exports={roteiro};
