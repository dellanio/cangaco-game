'use strict';
const fs=require('node:fs'),{URL}=require('node:url'),{execFileSync}=require('node:child_process');
const {retanguloDoCanvas}=require('./_canvas');
const cfg=require('../../data/obreiro-spritecook-pintado.json'),record=require('../../assets/base/units/obreiro-spritecook-pintado/derivacao.json');
async function roteiro({page,estado,capturar,afirmar}){
 const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output',fixture=JSON.parse(fs.readFileSync(dir+'/obreiro-spritecook-fixture.json')),proofs=[];
 await page.addInitScript(()=>{const save=window.sessionStorage.getItem('obreiro-spritecook-save');if(save)window.localStorage.setItem('cangaco:partida',save);window.__obreiroBlobs=new Map();const create=window.URL.createObjectURL;window.URL.createObjectURL=blob=>{const url=create.call(window.URL,blob);window.__obreiroBlobs.set(url,blob);return url;};});
 const open=async(name,pintado=true)=>{await page.evaluate(save=>window.sessionStorage.setItem('obreiro-spritecook-save',save),fs.readFileSync(dir+'/obreiro-spritecook-'+name+'.save.txt','utf8'));await page.goto(new URL('/?gaveta=1&livre&pausado&semNevoa&depuracao=serf,laborer'+(pintado?'&arte=pintada':''),page.url()).href);await page.waitForFunction(()=>window.__cangaco?.pronto);await page.waitForTimeout(100);};
 const unit=async name=>{const s=await estado(),u=s.unidadesRenderizadas.find(u=>u.id===fixture[name].id);afirmar(Boolean(u?.frame),'Builder com quadro real');afirmar(u.sprite==='unidade:laborer:atlas','atlas efetivo do Obreiro');return{s,u};};
 const digest=async u=>page.evaluate(async url=>{const blob=window.__obreiroBlobs.get(url);if(!blob)throw Error('Blob efetivo do atlas ausente');return Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');},u.arquivoDoAtlas);
 const advance=async n=>{const t=(await estado()).tick;await page.evaluate(n=>window.__cangaco.avancar(n),n);await page.waitForFunction(t=>window.__cangaco.tick>t,t);await page.waitForTimeout(20);};
 const zoomAndCenter=async(z,u)=>{const c=await retanguloDoCanvas(page);await page.mouse.move(c.left+c.width/2,c.top+c.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(70);}afirmar((await estado()).camera.zoom===z,'zoom real '+z);await page.evaluate(p=>window.__cangaco.fixarCamera(p),{scrollX:u.gxDesenhado*64-c.width/2,scrollY:(u.gyDesenhado-.5)*64-c.height/2});await page.mouse.move(c.left-5,c.top+c.height/2);await page.waitForTimeout(80);};
 for(const name of['andar','nivelar','martelar']){
  await open(name);const initial=await unit(name);await zoomAndCenter(2,initial.u);afirmar(await digest(initial.u)===record.atlasSha256,'hash do Blob realmente desenhado');
  const seen=new Map();
  for(let i=0;i<90;i++){const{s,u}=await unit(name);proofs.push({fixture:name,tick:s.tick,unit:u});if(['andar','arar','martelar','assentar'].includes(u.animacao))seen.set(u.animacao,(seen.get(u.animacao)??new Set()).add(u.quadro));if([...seen.values()].some(v=>v.size>=6))break;await advance(1);}
  fs.writeFileSync(dir+'/obreiro-spritecook-observacoes-parciais.json',JSON.stringify({fixture,proofs,seen:Object.fromEntries([...seen].map(([k,v])=>[k,[...v]]))},null,2));
  afirmar([...seen.values()].some(v=>v.size>=6),'ao menos6quadros efetivos diferentes no '+name);
  const{s,u}=await unit(name);afirmar(s.tick>=fixture[name].tick,'fixture real avancada');
  if(name==='martelar')afirmar(proofs.some(p=>p.fixture===name&&p.unit.fsm==='martelando'&&['martelar','assentar'].includes(p.unit.animacao)),'obra real pelo step usa o novo ciclo');
  for(const z of[2,1,.5]){await zoomAndCenter(z,u);await capturar(name+'-zoom-'+z);}
  const t=(await estado()).tick;await page.keyboard.press('p');await page.waitForFunction(t=>window.__cangaco.tick>t,t);await page.keyboard.press('p');afirmar((await estado()).tick>t,'passo despausado '+name);
 }
 await open('andar',false);const normal=await unit('andar');afirmar(await digest(normal.u)!==record.atlasSha256,'controle normal preserva seu atlas anterior');await zoomAndCenter(1,normal.u);await capturar('controle-normal');
 fs.writeFileSync(dir+'/obreiro-spritecook-no-jogo.json',JSON.stringify({fixture,proofs,normal:normal.u,config:cfg},null,2));
 // a pagina de ciclos nao e versionada: o roteiro a gera, para rodar tambem num clone limpo
 execFileSync(process.execPath,['tools/prever-obreiro-spritecook.mjs'],{stdio:'inherit'});
 await page.goto(new URL('/'+dir+'/obreiro-spritecook-ciclos.html',page.url()).href);await page.waitForFunction(()=>window.__preview?.pronto);await page.click('#pause');
 for(const ground of['grama','areia','rocha'])for(const zoom of['.5','1','2'])for(const tint of['1','.8']){await page.selectOption('#ground',ground);await page.selectOption('#zoom',zoom);await page.selectOption('#tint',tint);const p=await page.evaluate(()=>window.__preview);afirmar(p.solo===ground&&p.zoom===Number(zoom)&&p.tint===Number(tint),'previa real de contraste e escala');await capturar('previa-'+ground+'-zoom-'+zoom+'-tint-'+tint);}
 for(const action of['andar','assentar','arar']){await page.selectOption('#action',action);await page.selectOption('#zoom','1');await page.selectOption('#tint','1');await page.selectOption('#ground','grama');await capturar('previa-ciclo-'+action);}
}
module.exports={roteiro};
