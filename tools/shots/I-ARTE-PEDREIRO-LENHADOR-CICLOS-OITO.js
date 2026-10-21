'use strict';
const fs=require('node:fs');
const {URL}=require('node:url');
const {retanguloDoCanvas}=require('./_canvas');
async function roteiro({page,estado,afirmar,capturar}) {
  const base=new URL(page.url()).origin;
  const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';
  const evidence=[];
  await page.setViewportSize({width:1280,height:720});
  for(const nome of ['pedreiro-oficio','lenhador-oficio','pedreiro-andar','pedreiro-andar-oeste','lenhador-andar']) {
    const pos=JSON.parse(fs.readFileSync(dir+'/ciclos-oito-'+nome+'.json','utf8'));
    const tipo=nome.startsWith('pedreiro')?'stonemason':'woodcutter';
    const oficio=nome.endsWith('oficio');
    await page.goto(base+'/?pausado&semNevoa&arte=pintada&depuracao=woodcutter,stonemason&unidadesPiloto=1&lenhadorPiloto=1&cenarioUnidades='+nome);
    await page.waitForFunction(()=>window.__cangaco?.pronto);
    afirmar(await page.locator('#estado-pilotos-unidades').count()===1,'aviso explícito da prévia parcial');
    const frames=new Set();let unit;
    for(let i=0;i<(oficio?18:4);i++) {
      await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(60);
      unit=(await estado()).unidadesRenderizadas.find(u=>u.id===pos.id);
      if(unit?.animacao===(oficio?'trabalhar':'andar'))frames.add(unit.frame);
    }
    afirmar(frames.size>1,nome+': animação real muda quadro');
    afirmar(oficio?unit.sprite==='unidade:'+tipo+':ciclos-oito':!unit.sprite.includes('ciclos-oito'),nome+': origem nova ou fallback correto');
    if(nome==='pedreiro-andar-oeste') {
      afirmar(unit.direcao==='o'&&unit.espelhado===true,'Pedreiro anda para oeste com o atlas leste espelhado');
      afirmar(unit.frame.includes('/andar/l/'),'esquerda usa quadros completos do leste');
    }
    if(oficio)afirmar(Math.round(unit.corpoPx.x1-unit.corpoPx.x0)===96,'atlas192 exibido96');
    for(const zoom of [.5,1,2]) {
      const rect=await retanguloDoCanvas(page);
      await page.mouse.move(rect.left+rect.width/2,rect.top+rect.height/2);
      for(let n=0;n<12&&(await estado()).camera.zoom!==zoom;n++) {
        await page.mouse.wheel(0,(await estado()).camera.zoom>zoom?200:-200);await page.waitForTimeout(80);
      }
      afirmar((await estado()).camera.zoom===zoom,'zoom'+zoom);
      await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:p.gx*64-p.w/2,scrollY:p.gy*64-p.h/2}),{...pos,w:rect.width,h:rect.height});
      await page.waitForTimeout(100);await capturar(nome+'-zoom-'+zoom);
    }
    evidence.push({nome,frames:[...frames],unit});
    await page.keyboard.press('p');await page.waitForTimeout(350);await page.keyboard.press('p');
    afirmar((await estado()).tick>pos.tick,'snapshot roda na simulação real');
  }
  for(const nome of ['pedreiro-oficio','lenhador-oficio']) {
    await page.goto(base+'/?pausado&semNevoa&arte=pintada&depuracao=woodcutter,stonemason&unidadesPiloto=1&alvosDaPrevia=translucidos&cenarioUnidades='+nome);
    await page.waitForFunction(()=>window.__cangaco?.pronto);
    const rect=await retanguloDoCanvas(page);await page.mouse.move(rect.left+rect.width/2,rect.top+rect.height/2);
    for(let n=0;n<8&&(await estado()).camera.zoom!==2;n++){await page.mouse.wheel(0,-200);await page.waitForTimeout(80);}
    await page.evaluate(()=>window.__cangaco.avancar(3));await page.waitForTimeout(150);
    afirmar(await page.locator('#estado-pilotos-unidades').innerText().then(t=>t.includes('18%')),'inspeção translúcida explicitada');
    await capturar(nome+'-inspecao-translucida');
  }
  await page.goto(base+'/?pausado&semNevoa');await page.waitForFunction(()=>window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u=>u.sprite.includes('ciclos-oito')),'URL normal preserva padrão');
  afirmar(await page.locator('#estado-pilotos-unidades').count()===0,'normal sem painel DEV');
  fs.writeFileSync(dir+'/ciclos-oito-runtime.json',JSON.stringify(evidence,null,2));
}
module.exports={roteiro};
