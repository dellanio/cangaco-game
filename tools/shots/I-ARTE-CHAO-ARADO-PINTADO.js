'use strict';
const fs=require('node:fs'),{URL}=require('node:url');
const{retanguloDoCanvas}=require('./_canvas');
const cfg=require('../../data/chao-arado-pintado-piloto.json'),terreno=require('../../data/terrain.json');
async function roteiro({page,estado,capturar,afirmar}){
 const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output',save=fs.readFileSync(dir+'/chao-arado-pintado.save.txt','utf8'),fixture=JSON.parse(fs.readFileSync(dir+'/chao-arado-pintado-posicoes.json','utf8'));
 await page.addInitScript(()=>{const s=window.sessionStorage.getItem('chao-arado-fixture');if(s)window.localStorage.setItem('cangaco:partida',s);const criar=window.URL.createObjectURL;window.__aradoBlobs=new Map();window.URL.createObjectURL=b=>{const u=criar.call(window.URL,b);window.__aradoBlobs.set(u,b);return u;};});
 await page.evaluate(s=>window.sessionStorage.setItem('chao-arado-fixture',s),save);
 const abrir=async pintado=>{await page.goto(new URL('/?gaveta=1&pausado&semNevoa'+(pintado?'&arte=pintada&depuracao=serf,woodcutter,farmer':'&arte=antiga'),page.url()).href);await page.waitForFunction(()=>window.__cangaco?.pronto);await page.waitForTimeout(250);};
 await abrir(true);const canvas=await retanguloDoCanvas(page),gx=fixture.tiles.reduce((v,t)=>v+t.gx,0)/fixture.tiles.length+.5,gy=fixture.tiles.reduce((v,t)=>v+t.gy,0)/fixture.tiles.length+.5;
 const zoom=async z=>{await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(100);}afirmar((await estado()).camera.zoom===z,'zoom'+z);await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:gx*terreno.tile_px-canvas.width/2,scrollY:gy*terreno.tile_px-canvas.height/2});await page.mouse.move(canvas.left-5,canvas.top+canvas.height/2);await page.waitForTimeout(200);};
 const inicial=await estado(),hashes={};afirmar(Object.keys(inicial.chaoAradoPintado).length===4,'4texturas alternativas');
 for(const[s,v]of Object.entries(cfg.arquivos)){const real=inicial.chaoAradoPintado['terreno:campoArado:'+s];afirmar(JSON.stringify(real.resolucao)==='[64,64]','64x64 '+s);const hash=await page.evaluate(async u=>{const b=window.__aradoBlobs.get(u);if(!b)throw Error('Blob da textura ausente');return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',await b.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');},real.arquivo);afirmar(hash===v.sha256,'SHA256real '+s);hashes[s]=hash;}
 const rows=[];for(const z of[2,1,.5]){await zoom(z);const s=await estado();afirmar(s.chaoDaCanaDesenhado>=fixture.tiles.length,'camada real cobre roçado');afirmar(s.losangoNaTira.pousio===0&&s.losangoNaTira.esgotado>0,'pousio semlosango,controle esgotado acusa');rows.push({zoom:z,tick:s.tick,chao:s.chaoDaCanaDesenhado});await capturar('arado-pintado-zoom-'+z);}
 const antes=(await estado()).tick;await page.keyboard.press('p');await page.waitForFunction(t=>window.__cangaco.tick>t,antes);await page.keyboard.press('p');const depois=await estado();afirmar(depois.tick>antes,'passo real despausado');afirmar(Object.keys(depois.chaoAradoPintado).length===4,'alternativas mantidas aposstep');
 await abrir(false);await zoom(2);const normal=await estado();afirmar(Object.keys(normal.chaoAradoPintado).length===0,'controle normal semalternativas');afirmar(normal.chaoDaCanaDesenhado>=fixture.tiles.length,'controle comomesmochao');await capturar('controle-normal');
 fs.writeFileSync(dir+'/chao-arado-pintado-no-jogo.json',JSON.stringify({hashes,rows,tickAntes:antes,tickDepois:depois.tick,normal:{chao:normal.chaoDaCanaDesenhado,alternativas:normal.chaoAradoPintado}},null,2));
}
module.exports={roteiro};
