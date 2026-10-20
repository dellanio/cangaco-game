'use strict';
const fs=require('node:fs'),{URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');
const cfg=require('../../data/arvore-derrubada-pintada-piloto.json'),terreno=require('../../data/terrain.json');
async function roteiro({page,estado,afirmar,capturar}){
 const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output',meta=JSON.parse(fs.readFileSync(dir+'/arvore-derrubada-pintada-marcos.json','utf8')),save=fs.readFileSync(dir+'/arvore-derrubada-pintada-inicio.save.json','utf8'),[gx,gy]=meta.key.split(',').map(Number);
 await page.addInitScript(()=>{const s=window.sessionStorage.getItem('arvore-derrubada-fixture');if(s)window.localStorage.setItem('cangaco:partida',s);const criar=URL.createObjectURL;window.__derrubadaBlobs=new Map();URL.createObjectURL=b=>{const u=criar.call(URL,b);window.__derrubadaBlobs.set(u,b);return u;};});
 await page.evaluate(s=>window.sessionStorage.setItem('arvore-derrubada-fixture',s),save);
 await page.goto(new URL('/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=serf,woodcutter',page.url()).href);await page.waitForFunction(()=>window.__cangaco?.pronto);
 const canvas=await retanguloDoCanvas(page),rows=[];
 const centrar=async()=>{await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:(gx+.5)*terreno.tile_px-canvas.width/2,scrollY:(gy+.5)*terreno.tile_px-canvas.height/2});await page.waitForTimeout(150);};
 const zoom=async z=>{await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(100);}afirmar((await estado()).camera.zoom===z,'zoom'+z);await centrar();await page.mouse.move(canvas.left-5,canvas.top+canvas.height/2);};
 const avancarAte=async tick=>{const de=(await estado()).tick;afirmar(tick>=de,'relogio monotono');if(tick>de){await page.evaluate(n=>window.__cangaco.avancar(n),tick-de);await page.waitForFunction(t=>window.__cangaco.tick===t,tick);}await page.waitForTimeout(900);};
 const hashUrl=async url=>page.evaluate(async u=>{const b=window.__derrubadaBlobs.get(u);if(!b)throw Error('Blob ausente');return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',await b.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');},url);
 await zoom(2);let posicao=null,depth=null;
 for(const n of[3,2,1]){const marco=meta.marcos.find(m=>m.estado==='caida_'+n);afirmar(Boolean(marco),'marco real '+n);await avancarAte(marco.tick);const s=await estado(),v=s.arvoresDerrubadasNaVista[meta.key];afirmar(s.arvoresNaTela[meta.key]==='caida-'+n,'estado consumido '+n);afirmar(v?.textura==='trabalho:arvore-caida:caida_'+n,'textura '+n);afirmar(await hashUrl(v.arquivo)===cfg.estados['caida_'+n].sha256Derivado,'SHA256 real '+n);afirmar(JSON.stringify(v.resolucao)===JSON.stringify(cfg.tamanhoTextura),'resolucao2x '+n);afirmar(JSON.stringify(v.tamanhoNoMundo)===JSON.stringify(cfg.tamanhoLogico)&&v.escala===.5,'porte logico '+n);if(posicao){afirmar(JSON.stringify(v.pe)===JSON.stringify(posicao),'corte basal nao salta '+n);afirmar(v.profundidade===depth,'depth estavel '+n);}else{posicao=v.pe;depth=v.profundidade;}rows.push({n,tick:s.tick,visual:v});
  if(n===3){for(const z of[2,1,.5]){await zoom(z);await capturar('caida-3-zoom-'+z);}await zoom(2);}else await capturar('caida-'+n+'-zoom-2');
 }
 await avancarAte(meta.tickFinal);const final=await estado();afirmar(!final.arvoresDerrubadasNaVista[meta.key],'sem madeira apos esgotar');afirmar(final.quedasDeArvore>=1,'queda real ocorreu');await capturar('esgotada-zoom-2');
 const hashes=await page.evaluate(async()=>Promise.all([...window.__derrubadaBlobs.values()].map(async b=>Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',await b.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join(''))));for(const[s,v]of Object.entries(cfg.estados))afirmar(hashes.includes(v.sha256Derivado),'loader carregou '+s);
 fs.writeFileSync(dir+'/arvore-derrubada-pintada-no-jogo.json',JSON.stringify({key:meta.key,rows,finalTick:final.tick,quedas:final.quedasDeArvore},null,2));
}
module.exports={roteiro};
