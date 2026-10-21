'use strict';

const fs = require('node:fs');

const { URL } = require('node:url');

const { retanguloDoCanvas } = require('./_canvas');

async function roteiro({page,estado,afirmar,capturar}) {

  const base = new URL(page.url()).origin;

  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';

  await page.setViewportSize({width:1280,height:1000});
  await page.goto(base + '/' + dir + '/depuracao-unidades.html');

  await page.waitForFunction(()=>window.__unidades?.ready && window.document.querySelectorAll('.unit').length===29);

  afirmar(await page.locator('.unit').count()===29,'29 linhas');

  await page.locator('#pause').click();

  const paused = await page.evaluate(()=>window.__unidades.clock);

  await page.waitForTimeout(120);

  afirmar(await page.evaluate(()=>window.__unidades.clock)===paused,'pausa congela as poses');

  await page.locator('#step').click();

  afirmar(await page.evaluate(()=>window.__unidades.clock)>paused,'avanço manual real');

  for (const d of ['s','se','l','ne','n','no','o','so']) {

    await page.locator('#direction').selectOption(d); await page.waitForTimeout(30);

    const tracks = await page.evaluate(()=>window.__unidades.tracks);

    afirmar(tracks.every(t=>t.frames>0),'todas as animações disponíveis resolvem em '+d);

  }

  await page.locator('#direction').selectOption('s');

  const candidate = await page.evaluate(()=>window.__unidades.tracks.filter(t=>t.id==='woodcutter'));

  afirmar(candidate.some(t=>t.action==='andar'&&t.frames===16&&t.source.includes('candidata')),'caminhada16 frontal candidata');

  afirmar(candidate.some(t=>t.action==='trabalhar'&&t.frames===16),'corte16 frontal candidato');

  const metrics = await page.evaluate(()=>window.__unidades.tracks);

  afirmar(metrics.every(t=>t.metrics && t.metrics.figure.every(n=>n>0)), 'todo quadro disponível possui dimensões e densidade');

  const wood = metrics.find(t=>t.id==='woodcutter'&&t.action==='andar');

  afirmar(wood.metrics.texture.join('x')==='192x320'&&wood.metrics.percent===100,'Lenhador 192x320 sem ampliação no zoom2');

  const legacy = metrics.find(t=>t.id==='stonemason'&&t.action==='andar');

  afirmar(legacy.metrics.texture.join('x')==='64x96'&&legacy.metrics.percent===50,'caminhada legada ampliada2x: densidade50%');

  const serf=metrics.find(t=>t.id==='serf'&&t.action==='parado');
  afirmar(serf.frames===4&&serf.metrics.texture.join('x')==='64x96'&&!serf.source.includes('master'),'Serf repouso é o atlas atual, sem imagem histórica');
  const native = metrics.find(t=>t.id===legacy.id&&t.action==='parado');

  afirmar(native.metrics.figure[1]>legacy.metrics.figure[1]*2&&native.metrics.percent===100,'base master preserva mais pixels que animação legada');

  await page.locator('#zoom').selectOption('1');

  const small=await page.evaluate(id=>window.__unidades.tracks.find(t=>t.id===id&&t.action==='andar').metrics,legacy.id);

  afirmar(small.percent===100&&small.display[1]===legacy.metrics.figure[1],'zoom1 reduz exibição e retira ampliação legada');

  await page.locator('#step').click();

  const updated=await page.evaluate(()=>window.__unidades.tracks.find(t=>t.id==='woodcutter'&&t.action==='andar'));

  afirmar(updated.frame!==wood.frame&&updated.metrics.figure[1]>0,'métricas acompanham avanço do quadro');

  await page.locator('#zoom').selectOption('2');

  await page.locator('#search').fill(legacy.id);

  await capturar('pagina-pixels-base-nativa');

  await page.locator('#search').fill('lenhador');

  afirmar(await page.locator('.unit:visible').count()===1,'filtro por unidade');

  await capturar('pagina-lenhador-frente');

  await page.locator('#search').fill('');

  // Preservação de partida: o link não substitui uma gaveta que já existe.

  await page.evaluate(()=>window.localStorage.setItem('cangaco:partida','save-sentinela'));

  const popupPromise = page.waitForEvent('popup');

  await page.locator('#game').click();

  const popup = await popupPromise; await popup.close();

  afirmar(await page.evaluate(()=>window.localStorage.getItem('cangaco:partida'))==='save-sentinela','partida existente preservada');

  const evidence={gallery:candidate,metrics,cases:[]};
  await page.setViewportSize({width:1280,height:720});

  for (const action of ['corte','andar']) {

    const save = fs.readFileSync(dir+'/lenhador-piloto-'+action+'.save.txt','utf8');

    const pos = JSON.parse(fs.readFileSync(dir+'/lenhador-piloto-'+action+'.json','utf8'));

    await page.evaluate(s=>window.localStorage.setItem('cangaco:partida',s),save);

    await page.goto(base+'/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=woodcutter&lenhadorPiloto=1');

    await page.waitForFunction(()=>window.__cangaco?.pronto);

    const rect=await retanguloDoCanvas(page);

    await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:p.gx*64-p.w/2,scrollY:p.gy*64-p.h/2}),{...pos,w:rect.width,h:rect.height});

    await page.waitForTimeout(120);

    const frames=new Set();let unit;

    for(let i=0;i<20;i++) {

      await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(35);

      unit=(await estado()).unidadesRenderizadas.find(u=>u.id===pos.id);

      if(unit?.sprite==='unidade:woodcutter:piloto'&&unit.animacao===(action==='corte'?'trabalhar':'andar'))frames.add(unit.frame);

    }

    afirmar(frames.size>=3,action+': múltiplos quadros reais do atlas novo');

    afirmar(Math.round(unit.corpoPx.x1-unit.corpoPx.x0)===96,'display96 de textura192');

    for(const zoom of [.5,1,2]){

      const canvas=await retanguloDoCanvas(page);await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);

      for(let n=0;n<12&&(await estado()).camera.zoom!==zoom;n++){

        await page.mouse.wheel(0,(await estado()).camera.zoom>zoom?200:-200);await page.waitForTimeout(80);

      }

      afirmar((await estado()).camera.zoom===zoom,'zoom '+zoom);

      await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:p.gx*64-p.w/2,scrollY:p.gy*64-p.h/2}),{...pos,w:canvas.width,h:canvas.height});

      await page.waitForTimeout(100);await capturar(action+'-zoom-'+zoom);

    }

    evidence.cases.push({action,frames:[...frames],unit});

    await page.keyboard.press('p');await page.waitForTimeout(250);await page.keyboard.press('p');

    afirmar((await estado()).tick>pos.tick,'simulação real despausada');

  }

  await page.goto(base+'/?gaveta=1&pausado&semNevoa');

  await page.waitForFunction(()=>window.__cangaco?.pronto);

  const normal=await estado();

  afirmar(!normal.unidadesRenderizadas.some(u=>u.sprite==='unidade:woodcutter:piloto'),'URL normal sem substituição candidata');

  fs.writeFileSync(dir+'/depuracao-unidades-runtime.json',JSON.stringify(evidence,null,2));

}

module.exports={roteiro};



