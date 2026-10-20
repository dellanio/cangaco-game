'use strict';
const fs=require('node:fs');
const {retanguloDoCanvas}=require('./_canvas');
const {carregarGaveta}=require('./_partida');
const cfg=require('../../data/cargas-pintadas-piloto.json');
const terreno=require('../../data/terrain.json');
const manifesto=require('../../assets/manifest.json');
const produtos=require('../../assets/depuracao/pintados/mercadorias/manifesto.json');
const atlas=require('../../assets/depuracao/pintados/serf.json');
const tema=require('../../data/theme-sertao.json');
async function roteiro(ctx){
 const {page,estado,capturar,afirmar}=ctx,ids=cfg.icones.categorias.flatMap(c=>c.ids),pedidos=new Set(),amostras=[];
 page.on('response',r=>{for(const id of ids)if(r.url().includes('/assets/depuracao/pintados/mercadorias/'+id+'.png'))pedidos.add(id);});
 await require('./I-ARTE-CIVIS-PINTADOS-PILOTO').roteiro(ctx);
 afirmar(ids.every(id=>pedidos.has(id)),'os29 PNGs pintados foram carregados');
 let canvas=await retanguloDoCanvas(page);
 async function zoom(n){await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);for(let i=0;i<12&&(await estado()).camera.zoom!==n;i++){await page.mouse.wheel(0,(await estado()).camera.zoom>n?200:-200);await page.waitForTimeout(100);}afirmar((await estado()).camera.zoom===n,'zoom '+n);}
 async function centro(gx,gy){await page.evaluate(scroll=>window.__cangaco.fixarCamera(scroll),{scrollX:(gx+0.5)*terreno.tile_px-canvas.width/2,scrollY:gy*terreno.tile_px-canvas.height/2});await page.waitForTimeout(80);}
 async function achar(mercadoria){for(let i=0;i<240;i++){const us=await page.evaluate(()=>window.__cangaco.unidadesRenderizadas),u=us.find(u=>u.tipo==='serf'&&u.carga===mercadoria&&u.visivel&&u.cargaPx&&!u.cargaPx.atras);if(u)return u;await page.evaluate(()=>window.__cangaco.avancar(5));await page.waitForTimeout(20);}throw new Error('Nao observou carga real '+mercadoria);}
 async function fotografar(mercadoria){const u=await achar(mercadoria);
  afirmar(u.frame.startsWith('serf/carregando/'),'carga em marcha usa a pose sem bolsa: '+mercadoria);
  afirmar(u.cargaPx.textura==='icone:'+mercadoria+':mercadoria','produto real: '+mercadoria);
  afirmar(!u.placaDaCarga,'carga sem placa escura');
  const p=cfg.cargaNasMaos.pontos[u.direcao];afirmar(u.cargaPx.x===p.x&&u.cargaPx.y===p.y&&u.cargaPx.atras===p.atras,'ancoragem e profundidade do produto real');
  amostras.push(u);for(const z of [2,1,0.5]){await zoom(z);await centro(u.gxDesenhado,u.gyDesenhado);await capturar(mercadoria+'-nas-maos-zoom-'+z);}
 }
 await fotografar('stone');
 // O save e carregado pelo caminho do jogador; a sim prossegue pelo step real.
 const save=fs.readFileSync('saves/teste-operador-vila-pronta.txt','utf8'),salvo=JSON.parse(save).estado;
 await page.evaluate(v=>window.localStorage.setItem('cangaco:partida',v),save);
 await page.keyboard.press('p');
 const aba=page.locator('#abas [data-aba="opcoes"]');const box=await aba.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(150);await page.mouse.up();
 if(!(await estado()).pausado)await page.keyboard.press('p');
 await carregarGaveta(page);await page.keyboard.press('Escape');await page.waitForTimeout(150);
 if(!(await estado()).pausado)await page.keyboard.press('p');
 const casa=salvo.predios.ordem.map(id=>salvo.predios.porId[id]).find(p=>p.tipo==='storehouse'&&p.lado===0);
 await zoom(1);await centro(casa.gx+1,casa.gy+3);
 await fotografar('timber');
 // Observa espera com carga sem impor qualquer estado a unidade.
 let espera=null;
 for(let i=0;i<120;i++){espera=(await page.evaluate(()=>window.__cangaco.unidadesRenderizadas)).find(u=>u.tipo==='serf'&&u.carga&&u.animacao==='carregando_parado')||null;if(espera)break;await page.evaluate(()=>window.__cangaco.avancar(2));await page.waitForTimeout(15);}
 afirmar(espera!==null,'serf parado com carga usa a pose de sustentar');
 amostras.push(espera);
 await zoom(2);await centro(espera.gxDesenhado,espera.gyDesenhado);await capturar('espera-com-produto-sem-bolsa');
 fs.mkdirSync('test-output',{recursive:true});fs.writeFileSync('test-output/cargas-pintadas-amostras.json',JSON.stringify({pedidos:[...pedidos],amostras},null,2));
 // Prancha de composicao: desenho dos arquivos reais sobre os tres solos, nao evidencia de simulacao.
 await page.setViewportSize({width:1280,height:1000});
 for(const solo of ['grama','areia','rocha'])for(const tint of [1,0.8]){
  const arquivoSolo=manifesto.assets.find(a=>a.tipo==='terreno'&&a.id===solo).estados.padrao;
  await page.evaluate(async({produtos,atlas,config,nomes,solo,tint,arquivoSolo})=>{
   const doc=window.document;doc.getElementById('prancha-cargas')?.remove();
   const root=doc.createElement('div');root.id='prancha-cargas';Object.assign(root.style,{position:'fixed',inset:'0',background:'#251c14',zIndex:'999999'});doc.body.appendChild(root);
   const canvas=doc.createElement('canvas');canvas.width=1280;canvas.height=1000;root.appendChild(canvas);const c=canvas.getContext('2d');
   const carregar=(p)=>new Promise((ok,fail)=>{const i=new window.Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error(p));i.src='/assets/'+p;});
   const corpo=await carregar('depuracao/pintados/serf.png'),chao=await carregar(arquivoSolo);
   c.fillStyle='#251c14';c.fillRect(0,0,1280,1000);c.fillStyle='#f0dec0';c.font='22px Georgia';c.fillText('Prancha visual: 29 produtos + pose sem bolsa — '+solo+' / tint '+tint,28,34);
   c.font='15px Georgia';c.fillText('Composicao dos PNGs; nao altera nem representa o estado de uma partida.',28,62);
   for(const [i,a]of produtos.assets.entries()){
    const x=25+i%6*205,y=90+Math.floor(i/6)*170,peX=x+50,peY=y+130,q=atlas.frames['serf/carregando/s/0000'].frame,icone=await carregar(a.estados.unidade);
    c.save();c.beginPath();c.rect(x,y,190,158);c.clip();c.fillStyle=c.createPattern(chao,'repeat');c.fillRect(x,y,190,158);
    c.drawImage(corpo,q.x,q.y,q.w,q.h,peX-32,peY-96,64,96);
    const p=config.cargaNasMaos.pontos.s,t=config.cargaNasMaos.tamanhoPx;c.drawImage(icone,peX+p.x-t/2,peY+p.y-t/2,t,t);
    c.drawImage(icone,x+112,y+22,64,64);
    if(tint<1){c.globalCompositeOperation='multiply';c.fillStyle='rgb('+Math.round(tint*255)+','+Math.round(tint*255)+','+Math.round(tint*255)+')';c.fillRect(x,y,190,158);c.globalCompositeOperation='source-over';}
    c.fillStyle='#251c14';c.fillRect(x,y+136,190,22);c.fillStyle='#f7ead1';c.font='14px Georgia';c.fillText(nomes[a.id]||a.id,x+5,y+152);c.restore();
   }
  },{produtos,atlas,config:cfg,nomes:tema.mercadorias,solo,tint,arquivoSolo});
  await capturar('prancha29-'+solo+'-tint-'+tint);
 }
 await page.evaluate(()=>window.document.getElementById('prancha-cargas')?.remove());
}
module.exports={roteiro};
