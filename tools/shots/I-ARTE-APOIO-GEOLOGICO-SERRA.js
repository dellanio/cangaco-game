'use strict';
const fs=require('node:fs'),{URL}=require('node:url');
const original=require('./I-ARTE-SERRA-OESTE-PINTADA');
const cfg=require('../../data/apoio-geologico-serra-pintada.json');
const {retanguloDoCanvas}=require('./_canvas');
async function roteiro(ctx){
 const {page,estado,afirmar}=ctx,dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';
 const reference=JSON.parse(fs.readFileSync(dir+'/apoio-serra-referencia.json','utf8')),proofs=[];
 async function check(name){
  const initial=await estado();
  if(initial.apoioSerraPintada.ativo)await page.waitForFunction(()=>Boolean(window.__cangaco.apoioSerraPintada.rasterSha256));
  const s=await estado(),a=s.apoioSerraPintada;
  afirmar(a.erro===null,'sem erro no apoio');
  const keys=Object.keys(cfg.baseline.indicesOriginais);
  afirmar(keys.length===39&&keys.every(k=>a.indicesOriginais[k]===cfg.baseline.indicesOriginais[k]),'39indices originais preservados');
  if(s.serraOestePintada.ativo){
   afirmar(a.ativo,'apoio ativo junto da serra');
   afirmar(keys.every(k=>a.alfasOriginais[k]===0),'39tiles de chao antigo ocultos apenas por alfa');
   afirmar(a.composicoes===1&&a.repinturas===2,'uma composicao de solo e duas imagens sem repintura por fase/zoom');
   afirmar(a.rasterSha256===reference.sha256,'solo real coincide com bytes/variantes/fase da regra pura');
   afirmar(a.pixels===reference.width*reference.height,'custo em pixels real');
   afirmar(JSON.stringify(a.solo.resolucao)===JSON.stringify([512,576]),'solo regional real512x576');
   afirmar(a.solo.profundidade===cfg.camada,'solo abaixo das transicoes');
   const i=a.saia,p=cfg.saia;
   afirmar(i.chave===p.key,'saia nativa real');
   afirmar(JSON.stringify(i.resolucao)===JSON.stringify([p.width,p.height]),'resolucao real da saia');
   afirmar(JSON.stringify(i.tamanho)===JSON.stringify([p.width/p.density,p.height/p.density]),'display real da saia');
   afirmar(JSON.stringify(i.posicao)===JSON.stringify([p.gx*64,p.gy*64]),'registro mundial real');
   afirmar(JSON.stringify(i.origem)===JSON.stringify([p.anchorX,p.anchorY])&&i.escala.every(x=>x===1/p.density),'origem e escala reais');
   afirmar(i.profundidade===p.camada,'saia abaixo de recursos/unidades');
   const digest=await page.evaluate(async url=>{const b=window.__serraOesteBlobs.get(url);if(!b)throw Error('Blob saia ausente');return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',await b.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');},i.arquivo);
   afirmar(digest===p.sha256,'hash do Blob da saia realmente carregada');
   afirmar(a.materiais.length===4,'quatro fontes reais de solo');
  }else{
   afirmar(!a.ativo&&a.saia===null&&a.solo===null,'normal sem apoio/solo novos');
   afirmar(keys.every(k=>a.alfasOriginais[k]===1),'normal restaura opacidade original');
  }
  proofs.push({name,zoom:s.camera.zoom,apoio:a,tick:s.tick});
 }
 const capturar=async name=>{await check(name);return ctx.capturar(name)};
 await original.roteiro({...ctx,capturar});
 await page.goto(new URL('/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=serf,miner',page.url()).href);
 await page.waitForFunction(()=>window.__cangaco?.pronto);
 for(const z of[2,1,.5]){
  const c=await retanguloDoCanvas(page);await page.mouse.move(c.left+c.width/2,c.top+c.height/2);
  for(let n=0;n<12&&(await estado()).camera.zoom!==z;n++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(80);}
  afirmar((await estado()).camera.zoom===z,'zoomRua'+z);
  await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:704-c.width/2,scrollY:2240-c.height/2});
  await page.click('[data-ferramenta="estrada"]');await page.waitForTimeout(150);
  afirmar(await page.getAttribute('[data-ferramenta="estrada"]','aria-pressed')==='true','Rua selecionada');
  await page.mouse.move(c.left-5,c.top+c.height/2);await capturar('rua-zoom-'+z);await page.keyboard.press('Escape');await page.waitForTimeout(100);await capturar('esc-zoom-'+z);
 }
 const tick=(await estado()).tick;await page.keyboard.press('p');await page.waitForFunction(t=>window.__cangaco.tick>t,tick);await page.keyboard.press('p');await check('passo-final');
 fs.writeFileSync(dir+'/apoio-serra-no-jogo.json',JSON.stringify({reference,proofs},null,2));
}
module.exports={roteiro};
