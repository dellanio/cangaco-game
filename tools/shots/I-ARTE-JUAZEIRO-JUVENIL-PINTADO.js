'use strict';
const fs=require('node:fs');const {URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');const terreno=require('../../data/terrain.json');
const juvenil=require('../../data/vegetacao-juvenil-pintada-piloto.json');
const adulto=require('../../data/vegetacao-pintada-piloto.json');
async function roteiro(ctx){
 const {page,estado,capturar,afirmar}=ctx,dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';
 const fixture=JSON.parse(fs.readFileSync(dir+'/juazeiro-juvenil-posicoes.json','utf8'));
 await page.addInitScript(()=>{
  const s=window.sessionStorage.getItem('juazeiro-juvenil-fixture');if(s)window.localStorage.setItem('cangaco:partida',s);
  const criar=window.URL.createObjectURL;window.__juazeiroBlobs=new Map();
  window.URL.createObjectURL=blob=>{const url=criar.call(window.URL,blob);window.__juazeiroBlobs.set(url,blob);return url;};
 });
 await page.evaluate(s=>window.sessionStorage.setItem('juazeiro-juvenil-fixture',s),fs.readFileSync(dir+'/juazeiro-juvenil.save.json','utf8'));
 await page.goto(new URL('/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=serf,woodcutter',page.url()).href);
 await page.waitForFunction(()=>window.__cangaco?.pronto);
 const canvas=await retanguloDoCanvas(page),medidas=[];
 async function centrar(){await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(fixture.gx+.5)*terreno.tile_px-canvas.width/2,scrollY:(fixture.gy+1)*terreno.tile_px-(adulto.tamanho[1]-adulto.pe+adulto.altura/2)-canvas.height/2});await page.waitForTimeout(150);}
 async function zoom(z){await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(100);}afirmar((await estado()).camera.zoom===z,`zoom${z}`);await centrar();}
 await zoom(1);
 for(const f of fixture.fronteiras){
  const antes=await estado();if(f.tick>antes.tick)await page.evaluate(n=>window.__cangaco.avancar(n),f.tick-antes.tick);await page.waitForTimeout(200);
  const s=await estado(),alvo=s.vegetacaoNaVista[fixture.key];afirmar(s.tick===f.tick,'fronteira pelo relogio real');
  afirmar(alvo?.textura===`vegetacao:tree:${f.estado}`,`${f.estado}:estado real do sprite`);afirmar(alvo.quantidade===fixture.quantidade,'quantidade preservada');
  const hash=await page.evaluate(async url=>{const blob=window.__juazeiroBlobs.get(url);if(!blob)throw Error('Blob da textura ausente');const digest=await window.crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');},alvo.arquivo);
  const cfg=f.estado==='presente'?adulto.estados.presente:juvenil.estados[f.estado];afirmar(hash===cfg.sha256Derivado,`${f.estado}:SHA256 do PNG realmente usado`);
  for(const id of fixture.ids)afirmar(s.unidadesRenderizadas.some(u=>u.id===id&&u.visivel&&u.frame?.includes('/parado/')),`${id}:presente na cena`);
  if(f.estado!=='presente')afirmar(s.crescimentoDasArvores[fixture.key]?.estado===f.estado&&s.crescimentoDasArvores[fixture.key]?.fonte==='png','juvenil com arte propria');
  await capturar(`${f.estado}-zoom-1`);medidas.push({estado:f.estado,tick:s.tick,hash,alvo});
  if(f.estado==='crescendo_2'){for(const z of [.5,2]){await zoom(z);await capturar(`${f.estado}-zoom-${z}`);}await zoom(1);}
 }
 fs.writeFileSync(dir+'/juazeiro-juvenil-no-jogo.json',JSON.stringify(medidas,null,2));
}
module.exports={roteiro};
