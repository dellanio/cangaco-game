'use strict';
const { carregarGaveta } = require('./_partida');
const {URL}=require('node:url');
const {readFileSync,writeFileSync}=require('node:fs');
const {retanguloDoCanvas}=require('./_canvas');
async function roteiro({page,estado,afirmar,capturar}) {
  const abrir=async(busca)=>{await page.goto(new URL(`/${busca}`,page.url()).href);await page.waitForFunction(()=>window.__cangaco?.pronto);};
  await abrir('?vitrine=militia');
  let s=await estado();
  afirmar(s.pesDosQuadrosDoSerf.length===192,'militia deve resolver 24 quadros × oito direções');
  afirmar(s.pesDosQuadrosDoSerf.every((p)=>p.peY===0),'pé deve permanecer constante');
  afirmar(s.pesDosQuadrosDoSerf.every((p)=>p.espelhado===['so','o','no'].includes(p.direcao)),'espelho deve ser oeste');
  await capturar('vitrine-militar-arma-escudo');
  await abrir('?pausado&depuracao=militia');
  const carregar=async(nome)=>{
    await page.evaluate((texto)=>window.localStorage.setItem('cangaco:partida',texto),readFileSync(`test-output/D-TELA-05b-${nome}.save.txt`,'utf8'));
    await carregarGaveta(page);await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const st=await estado(),u=st.unidadesRenderizadas.find((v)=>v.id==='piloto'),c=await retanguloDoCanvas(page);
    await page.evaluate((cam)=>window.__cangaco.fixarCamera(cam),{scrollX:u.gx*64-c.width/2,scrollY:u.gy*64-c.height/2});
    await page.waitForTimeout(150);
  };
  await carregar('inicio');s=await estado();
  afirmar(s.unidadesRenderizadas.find((u)=>u.id==='piloto')?.direcao==='l','militar parado deve olhar direção lógica leste');
  await capturar('parado-direcao-da-sim');
  await carregar('marcha');
  const passos=[];
  for(let i=0;i<600;i++) {
    await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(20);
    s=await estado();const u=s.unidadesRenderizadas.find((v)=>v.id==='piloto');
    afirmar(u.frame && u.peY===0,'militar deve usar atlas com pé constante');
    passos.push({tick:s.tick,direcao:u.direcao,quadro:u.quadro,distancia:u.distanciaAnimada,fsm:u.fsm});
    if(u.animacao==='andar') afirmar(u.quadro===Math.floor(u.distanciaAnimada/2*8)%8,'passada deve seguir distância');
    if(u.fsm==='ocioso') break;
  }
  // I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA: o piloto marcha para o SUL e para virado ao norte. Andando, ele olha para onde
  // anda (antes este roteiro o aceitava marchando de costas, ja virado ao norte); parado, gira ate a direcao final.
  const andando=passos.filter((p)=>p.fsm==='marchando').slice(2);
  afirmar(andando.length>0&&andando.every((p)=>p.direcao==='s'),'marchando para o sul, olha para o sul: '+JSON.stringify(andando.map((p)=>p.direcao)));
  // A sim termina na direção final; a virada visual aprovada termina seus degraus (um octante por quadro desenhado).
  for(let i=0;i<12;i++){await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(60);}
  await page.waitForTimeout(150);
  s=await estado();afirmar(s.unidadesRenderizadas.find((u)=>u.id==='piloto')?.direcao==='n','formação deve terminar olhando norte: agora '+s.unidadesRenderizadas.find((u)=>u.id==='piloto')?.direcao);
  await page.keyboard.press('p');await page.waitForTimeout(150);await page.keyboard.press('p');await page.waitForTimeout(150);
  s=await estado();afirmar(s.animacoesDeUnidadeTrabalhadas===0,'pausa deve dar zero trabalho de animação');
  await capturar('formacao-direcao-final');
  writeFileSync('test-output/D-TELA-05b-roteiro.json',JSON.stringify({passos,memoria:s.memoriaDeTexturas},null,2));
  const pedidos=[];page.on('request',(r)=>{const u=r.url();
    // os manifestos da camada pintada (medidas da jazida e da mina, JSON) valem no jogo normal; atlas e PNG de depuracao, nao
    if(u.includes('/assets/depuracao/')&&!/\/pintados\/(jazida-carvao|mina-ferro)-manifesto\.json/.test(u))pedidos.push(u);});
  await abrir('?pausado');afirmar(pedidos.length===0,'jogo normal não deve importar fixtures: '+pedidos.join());
}
module.exports={roteiro};
