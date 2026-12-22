'use strict';
const fs=require('node:fs'),{URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');
const cfg=require('../../data/toco-pintado-piloto.json'),terreno=require('../../data/terrain.json');
async function roteiro({page,estado,afirmar,capturar}){
 const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output',meta=JSON.parse(fs.readFileSync(dir+'/toco-pintado-ciclo.json','utf8'));
 const save=fs.readFileSync(dir+'/toco-pintado-plantio.save.json','utf8'),[gx,gy]=meta.key.split(',').map(Number);
 await page.addInitScript(()=>{const s=window.sessionStorage.getItem('toco-fixture');if(s)window.localStorage.setItem('cangaco:partida',s);const criar=URL.createObjectURL;window.__tocoBlobs=new Map();URL.createObjectURL=b=>{const u=criar.call(URL,b);window.__tocoBlobs.set(u,b);return u;};});
 await page.evaluate(s=>window.sessionStorage.setItem('toco-fixture',s),save);
 const abrir=async pintado=>{await page.goto(new URL('/?gaveta=1&pausado&semNevoa'+(pintado?'&arte=pintada&depuracao=serf,woodcutter':'&arte=antiga'),page.url()).href);await page.waitForFunction(()=>window.__cangaco?.pronto);};
 await abrir(true);const canvas=await retanguloDoCanvas(page),rows=[];
 const centrar=async()=>{await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(gx+.5)*terreno.tile_px-canvas.width/2,scrollY:(gy+.5)*terreno.tile_px-canvas.height/2});await page.waitForTimeout(180);};
 const zoom=async z=>{await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(100);}afirmar((await estado()).camera.zoom===z,'zoom'+z);await centrar();await page.mouse.move(canvas.left-5,canvas.top+canvas.height/2);};
 for(const z of [2,1,.5]){await zoom(z);const s=await estado(),v=s.tocos.naVista[meta.key];afirmar(Boolean(v),'toco visivel');afirmar(v.textura===cfg.chave,'textura exata');afirmar(JSON.stringify(v.resolucao)===JSON.stringify(cfg.tamanhoTextura),'textura2x');afirmar(JSON.stringify(v.tamanhoNoMundo)===JSON.stringify(cfg.tamanhoLogico)&&v.escala===1/cfg.densidade,'porte logico');afirmar(v.marcadorAlpha===0,'marcador oculto');afirmar(v.pe[0]===(gx+.5)*terreno.tile_px&&v.pe[1]===(gy+.5)*terreno.tile_px,'apoio centro');afirmar(v.profundidade===(gy+1)*terreno.tile_px-1,'depth madeira caida');
 const hash=await page.evaluate(async u=>{const b=window.__tocoBlobs.get(u);if(!b)throw Error('Blob ausente');return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',await b.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');},v.arquivo);afirmar(hash===cfg.sha2562x,'SHA256 do Blob real');
 const antes=s.tocos;await page.waitForTimeout(300);const depois=(await estado()).tocos;afirmar(antes.criacoes===depois.criacoes&&antes.remocoes===depois.remocoes&&antes.recalculos===depois.recalculos,'quadros repetidos nao recriam');rows.push({zoom:z,visual:v,contadores:depois});await capturar('toco-zoom-'+z);}
 await zoom(2);const de=(await estado()).tick;afirmar(meta.muda>de,'replantio futuro');await page.evaluate(n=>window.__cangaco.avancar(n),meta.muda-de);await page.waitForFunction(t=>window.__cangaco.tick===t,meta.muda);await page.waitForTimeout(300);
 const muda=await estado();afirmar(!muda.tocos.naVista[meta.key],'toco removido no replantio');afirmar(muda.tocos.remocoes>0,'imagem removida');afirmar(Boolean(muda.vegetacaoNaVista[meta.key]),'muda voltou');await capturar('muda-zoom-2');
 await abrir(false);await zoom(2);const controle=await estado();afirmar(Object.keys(controle.tocos.naVista).length===0&&controle.tocos.criacoes===0,'normal sem toco pintado');await capturar('controle-normal-zoom-2');
 fs.writeFileSync(dir+'/toco-pintado-no-jogo.json',JSON.stringify({meta,rows,muda:{tick:muda.tick,tocos:muda.tocos},controle:controle.tocos},null,2));
}
module.exports={roteiro};
