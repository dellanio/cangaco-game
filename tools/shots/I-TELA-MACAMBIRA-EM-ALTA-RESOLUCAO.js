'use strict';
const fs=require('node:fs');const {URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');const terreno=require('../../data/terrain.json');
const cfg=require('../../data/macambira-pintada-piloto.json');
const hd=require('../../data/macambira-alta-resolucao.json');
async function roteiro(ctx){
 const {page,estado,capturar,afirmar}=ctx,dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';
 const fixture=JSON.parse(fs.readFileSync(`${dir}/macambira-pintada-posicoes.json`,'utf8')),requests=[];
 page.on('response',r=>{if(r.url().includes('/vegetation/pintados/macambira/')&&r.url().includes('.png'))requests.push({url:r.url(),status:r.status()});});
 await page.addInitScript(()=>{
  const s=window.sessionStorage.getItem('macambira-pintada-fixture');if(s)window.localStorage.setItem('cangaco:partida',s);
  // Instrumentacao da prova: Phaser revoga a URL depois de decodificar, entao guardar o Blob original.
  const criar=window.URL.createObjectURL;window.__macambiraBlobs=new Map();
  window.URL.createObjectURL=blob=>{const url=criar.call(window.URL,blob);window.__macambiraBlobs.set(url,blob);return url;};
 });
 const medidas={requests,estacoes:{}};
 for(const estacao of ['inverno','seca']){
  const save=fs.readFileSync(`${dir}/macambira-pintada-${estacao}.save.json`,'utf8');
  await page.evaluate(s=>window.sessionStorage.setItem('macambira-pintada-fixture',s),save);
  await page.goto(new URL('/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=serf,woodcutter',page.url()).href);
  await page.waitForFunction(()=>window.__cangaco?.pronto);
  const canvas=await retanguloDoCanvas(page);
  async function centrar(){await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(fixture.alvo.gx+.5)*terreno.tile_px-canvas.width/2,scrollY:(fixture.alvo.gy+1)*terreno.tile_px-(cfg.tamanho[1]-cfg.pe+cfg.altura/2)-canvas.height/2});await page.waitForTimeout(150);}
  async function zoom(z){await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(100);}afirmar((await estado()).camera.zoom===z,`zoom${z}`);await centrar();await page.mouse.move(canvas.left-5,canvas.top+canvas.height/2);await page.waitForTimeout(150);}
  await centrar();const inicial=await estado(),alvo=inicial.vegetacaoNaVista[fixture.alvo.key];
  fs.writeFileSync(dir+'/macambira-diagnostico.json',JSON.stringify({alvo,requests},null,2));
  afirmar(alvo?.textura===`vegetacao:tree:${estacao==='inverno'?'macambira':'seca:macambira'}`,`${estacao}:estado real do sprite`);
  // Phaser usa uma URL blob: na imagem; comparar bytes e mais estrito que testar o nome da URL.
  const hash=await page.evaluate(async url=>{
   const blob=window.__macambiraBlobs.get(url);if(!blob)throw new Error('Blob da textura ausente');
   const bytes=await blob.arrayBuffer(),digest=await window.crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  },alvo.arquivo);
  afirmar(hash===hd.estados[estacao==='inverno'?'macambira':'seca:macambira'].sha256,`${estacao}:SHA256 do PNG usado pela textura corresponde a arte pintada`);
  afirmar(alvo.quantidade===fixture.quantidade,`${estacao}:quantidade do recurso preservada`);
  afirmar(JSON.stringify(alvo.resolucao)===JSON.stringify(hd.tamanhoTextura),`${estacao}:PNG2x real carregado`);
  afirmar(JSON.stringify(alvo.tamanhoNoMundo)===JSON.stringify(hd.tamanhoLogico),`${estacao}:mesmo canvas logico`);
  afirmar(alvo.escala===1/hd.densidade,`${estacao}:densidade compensada`);
  for(const id of fixture.ids)afirmar(inicial.unidadesRenderizadas.some(u=>u.id===id&&u.visivel&&u.frame?.includes('/parado/')),`${id}:ao lado da arvore`);
  for(const z of [2,1,.5]){await zoom(z);await capturar(`macambira-2x-${estacao}-zoom-${z}`);}
  await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(150);
  const final=await estado();afirmar(final.tick===inicial.tick+1,'step real');afirmar(final.vegetacaoNaVista[fixture.alvo.key]?.quantidade===fixture.quantidade,'step nao altera o recurso da prova');
  afirmar(JSON.stringify(final.vegetacaoNaVista[fixture.alvo.key]?.pe)===JSON.stringify(alvo.pe),'step preserva o apoio');afirmar(final.vegetacaoNaVista[fixture.alvo.key]?.profundidade===alvo.profundidade,'step preserva profundidade');
  medidas.estacoes[estacao]={inicial,final};
 }
 afirmar(['inverno','seca'].every(s=>requests.some(r=>r.url.includes(`/${s}-2x.png`)&&r.status===200)),'as duas fontes pintadas foram carregadas com200');
 fs.writeFileSync(`${dir}/macambira-alta-resolucao-no-jogo.json`,JSON.stringify(medidas,null,2));
}
module.exports={roteiro};
