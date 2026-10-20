'use strict';
const fs=require('node:fs'),{URL}=require('node:url');const cfg=require('../../data/clima-visual.json'),clima=require('../../data/clima.json'),tempo=require('../../data/time.json');
async function roteiro({page,estado,afirmar,capturar}){
 await page.goto(new URL('/?pausado&semNevoa',page.url()).href);await page.waitForFunction(()=>window.__cangaco?.pronto&&window.__cangaco.qualidadeDaChuva);
 const conferir=async()=>{const s=await estado(),q=s.qualidadeDaChuva;afirmar(q.pool===cfg.chuva.maximo&&q.texturas===1,'pool fixo e material unico');afirmar(q.ativas===s.clima.gotas,'imagens reais seguem gotas da estacao');afirmar(q.niveisDeAlfa>100,'material real tem alfa suave');for(const k of ['x','y','largura','altura'])afirmar(Math.abs(s.clima.limites[k]-s.clima.vista[k])<.01,'cobertura '+k);return s;};
 const rows=[];let s=await conferir();afirmar(s.clima.estacao==='inverno','partida em inverno');afirmar(new Set(s.qualidadeDaChuva.amostras.map(a=>a.comprimentoTela)).size>1,'comprimentos variam');afirmar(new Set(s.qualidadeDaChuva.amostras.map(a=>a.alfa)).size>1,'profundidades variam');
 const pontos=s.qualidadeDaChuva.amostras.map(a=>[a.xTela,a.yTela]);
 for(const z of [.5,1,2]){const c=await page.locator('#jogo canvas').boundingBox();await page.mouse.move(c.x+c.width/2,c.y+c.height/2);for(let i=0;i<14&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom<z?-120:120);await page.waitForTimeout(80);}s=await conferir();afirmar(s.camera.zoom===z,'zoom '+z);afirmar(s.qualidadeDaChuva.amostras.every((a,i)=>Math.abs(a.xTela-pontos[i][0])<.01&&Math.abs(a.yTela-pontos[i][1])<.01),'pingos fixos na tela ao mudar zoom');rows.push({zoom:z,chuva:s.qualidadeDaChuva});await capturar('inverno-zoom-'+z);}
 await page.evaluate(c=>window.__cangaco.fixarCamera({scrollX:c.scrollX+128,scrollY:c.scrollY+128}),s.camera);await page.waitForTimeout(120);s=await conferir();afirmar(s.qualidadeDaChuva.amostras.every((a,i)=>Math.abs(a.xTela-pontos[i][0])<.01&&Math.abs(a.yTela-pontos[i][1])<.01),'pan preserva pingos de tela');
 const tick=s.tick;await page.keyboard.press('p');await page.waitForFunction(t=>window.__cangaco.tick>t,tick);await page.keyboard.press('p');await page.waitForTimeout(100);s=await conferir();afirmar(s.tick>tick&&s.qualidadeDaChuva.amostras.some((a,i)=>Math.abs(a.yTela-pontos[i][1])>.1),'movimento em passo despausado');await capturar('inverno-outro-instante');
 await page.setViewportSize({width:1024,height:768});await page.waitForTimeout(150);s=await conferir();afirmar(s.qualidadeDaChuva.resolucao[0]===64&&s.qualidadeDaChuva.resolucao[1]===256,'resize conserva material');await capturar('inverno-resize');
 const alvo=clima.ciclo.slice(0,2).reduce((v,f)=>v+Math.round(f.duracao_segundos_base/tempo.escalas[clima.escala]*tempo.tickHz),0)+1;
 while((await estado()).tick<alvo){const t=(await estado()).tick,n=Math.min(500,alvo-t);await page.evaluate(k=>window.__cangaco.avancar(k),n);await page.waitForFunction(t=>window.__cangaco.tick>=t,t+n);}
 s=await conferir();afirmar(s.clima.estacao==='seca'&&s.qualidadeDaChuva.ativas===0&&s.clima.calor>0,'seca sem chuva preserva calor');await capturar('controle-seca');
 const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';fs.writeFileSync(dir+'/chuva-pingos-suaves-no-jogo.json',JSON.stringify({rows,seca:s.qualidadeDaChuva},null,2));
}
module.exports={roteiro};
