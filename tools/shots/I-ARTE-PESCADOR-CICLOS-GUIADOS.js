const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { retanguloDoCanvas, pontoDoTileNaTela, pontoParaApertar } = require('./_canvas');
async function roteiro({page,estado,afirmar,capturar}) {
  page.setDefaultTimeout(20000);
  const base=new URL(page.url()).origin; const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';fs.mkdirSync(dir,{recursive:true});const result={walks:[],idle:[],fallback:[]};
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())fs.appendFileSync(path.join(dir,'navegacoes.log'),frame.url()+'\n');});
  page.on('crash',()=>fs.appendFileSync(path.join(dir,'etapas.log'),'PAGE CRASH\n'));
  const query='/?pausado&semNevoa&arte=pintada&depuracao=fisherman&unidadesPiloto=1&cenarioUnidades=pescador-andar-';
  async function zoom(z,u) {
    await page.waitForFunction(()=>window.__cangaco?.pronto && window.__cangaco?.camera);
    fs.appendFileSync(path.join(dir,'etapas.log'),'zoom '+z+' '+page.url()+'\n');
    const rect=await retanguloDoCanvas(page);await page.mouse.move(rect.left+rect.width/2,rect.top+rect.height/2);
    for(let i=0;i<12&&(await estado()).camera.zoom!==z;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>z?200:-200);await page.waitForTimeout(80);}
    afirmar((await estado()).camera.zoom===z,'zoom '+z);
    await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:(p.gx+.5)*64-p.w/2,scrollY:(p.gy+.5)*64-p.h/2}),{gx:u.gxDesenhado,gy:u.gyDesenhado,w:rect.width,h:rect.height});await page.mouse.move(12,12);await page.waitForTimeout(80);
  }
  async function capture(label,u){const file=await capturar(label);const dest=path.join(dir,path.basename(file));fs.copyFileSync(file,dest);return {file:dest,frame:u.frame,unit:u};}
  for(const direction of ['l','o']) for(const novo of [false,true]) {
    await page.goto(base+query+direction+(novo?'&pescadorPintado=1':''));await page.waitForFunction(()=>window.__cangaco?.pronto);
    if(novo) afirmar((await page.locator('#estado-pilotos-unidades').innerText()).includes('Passagem não identificada'),'limite visual declarado');
    fs.appendFileSync(path.join(dir,'etapas.log'),'cenario '+direction+' novo='+novo+'\n');
    const seen=new Set();const motion=[];let fallback=false;let idle=false;
    for(let n=0;n<250;n++){
      await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(40);let u=(await estado()).unidadesRenderizadas.find(u=>u.id==='pescador');
      if(!u){
        // O percurso O continua para norte depois do trecho horizontal; acompanhar o civil real evita confundir culling com ausencia de oficio.
        const actual=await page.evaluate(()=>JSON.parse(window.__cangacoPartida.estadoSerializado()).unidades.porId['pescador']);
        const rect=await retanguloDoCanvas(page);await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:(p.gx+.5)*64-p.w/2,scrollY:(p.gy+.5)*64-p.h/2}),{gx:actual.gx,gy:actual.gy,w:rect.width,h:rect.height});
        continue;
      }
      // O debug inclui itens fora do viewport com animacao suspensa por culling.
      // Reenquadrar a posicao real e esperar o render antes de avaliar a acao.
      const liveRect=await retanguloDoCanvas(page);await page.evaluate(p=>window.__cangaco.fixarCamera({scrollX:(p.gx+.5)*64-p.w/2,scrollY:(p.gy+.5)*64-p.h/2}),{gx:u.gxDesenhado,gy:u.gyDesenhado,w:liveRect.width,h:liveRect.height});await page.waitForTimeout(40);
      u=(await estado()).unidadesRenderizadas.find(u=>u.id==='pescador');
      if(u.animacao==='andar'&&u.direcao===direction){
        afirmar((u.sprite==='unidade:fisherman:pescador-pintado')===novo,'textura segundo duplo optin');
        if(!seen.has(u.frame)){seen.add(u.frame);await zoom(2,u);motion.push(await capture('pescador-andar-'+direction+(novo?'-pintado-':'-atual-')+u.frame.split('/').pop(),u));if(seen.size===1)for(const z of [.5,1,2]){await zoom(z,u);await capture('pescador-andar-zoom-'+direction+(novo?'-pintado-':'-atual-')+z,u);}}
      }
      if(u.animacao==='parado'&&u.direcao===direction&&!idle){idle=true;for(const z of [.5,1,2]){await zoom(z,u);result.idle.push(await capture('pescador-repouso-'+direction+(novo?'-pintado-':'-atual-')+z,u));}}
      if(u.animacao==='trabalhar') {afirmar(!u.sprite.includes('pescador-pintado'),'oficio continua legado completo');if(!fallback){await zoom(2,u);result.fallback.push(await capture('pescador-oficio-atual-'+direction+(novo?'-com-piloto':'-sem-piloto'),u));fallback=true;}}
      if(fallback&&seen.size>0)break;
    }
    afirmar(seen.size>0,'caminhada real observada '+direction);afirmar(fallback,'pesca real observada');
    result.walks.push({direction,novo,frames:[...seen],motionFiles:motion,coverage:seen.size+'/8 observados, selecao8 validada em teste'});
    const first=motion[0].unit;for(const z of [.5,1,2]){await zoom(z,first);}
    // Repouso por pausa real da casa durante o percurso, preservando o rumo observado.
    await page.goto(base+query+direction+(novo?'&pescadorPintado=1':''));await page.waitForFunction(()=>window.__cangaco?.pronto);await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(100);
    const e=await estado();const casa=e.prediosDoEstado['pesc1'];const rect=await retanguloDoCanvas(page);
    await zoom(.5,{gxDesenhado:casa.gx+1,gyDesenhado:casa.gy+1});
    const point=pontoDoTileNaTela(rect,{gx:casa.gx+1,gy:casa.gy+1},(await estado()).camera,64);await page.mouse.click(point.x,point.y);await page.waitForTimeout(100);
    afirmar(await page.locator('#painel-predio [data-pausar]').count()===1,'casa do Pescador selecionada');const button=await pontoParaApertar(page,'#painel-predio [data-pausar]');
    await page.keyboard.press('p');await page.mouse.move(button.x,button.y);await page.mouse.down();await page.waitForTimeout(150);await page.mouse.up();await page.waitForTimeout(100);await page.keyboard.press('p');await page.evaluate(()=>window.__cangaco.avancar(2));await page.waitForTimeout(100);
    afirmar((await estado()).prediosDoEstado['pesc1'].pausado,'pausa real da casa');const stopped=(await estado()).unidadesRenderizadas.find(u=>u.id==='pescador');afirmar(stopped?.animacao==='parado'&&stopped.direcao===direction,'repouso preserva rumo '+direction);afirmar((stopped.sprite==='unidade:fisherman:pescador-pintado')===novo,'repouso usa optin');
    for(const z of [.5,1,2]){await zoom(z,stopped);result.idle.push(await capture('pescador-repouso-real-'+direction+(novo?'-pintado-':'-atual-')+z,stopped));}
    const before=(await estado()).tick;await page.keyboard.press('p');await page.waitForTimeout(400);await page.keyboard.press('p');afirmar((await estado()).tick>before,'sim avanca despausada');
  }
  await page.goto(base+'/?pausado&semNevoa&arte=pintada&depuracao=fisherman&unidadesPiloto=1&pedreiroPixelPintado=1&cabraPintado=1&roceiroPintado=1&pescadorPintado=1&cenarioUnidades=pescador-andar-l');await page.waitForFunction(()=>window.__cangaco?.pronto);await page.evaluate(()=>window.__cangaco.avancar(2));await page.waitForTimeout(100);
  // A virada visual S->SE->L preserva corretamente SE legado antes de alcancar L.
  for(let n=0;n<5&&!(await estado()).unidadesRenderizadas.some(u=>u.sprite==='unidade:fisherman:pescador-pintado');n++){await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(100);}
  afirmar((await estado()).unidadesRenderizadas.some(u=>u.sprite==='unidade:fisherman:pescador-pintado'),'composicao de flags preserva novo piloto');
  await page.goto(base+'/?pausado&semNevoa');await page.waitForFunction(()=>window.__cangaco?.pronto);afirmar(!(await estado()).unidadesRenderizadas.some(u=>u.sprite.includes('pescador-pintado')),'URL normal preservada');afirmar(await page.locator('#estado-pilotos-unidades').count()===0,'sem avisoDEV normal');
  fs.writeFileSync(path.join(dir,'pescador-runtime.json'),JSON.stringify(result,null,2));
}
module.exports={roteiro};
