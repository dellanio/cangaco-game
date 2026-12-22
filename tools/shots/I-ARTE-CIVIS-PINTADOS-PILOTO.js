'use strict';
const fs = require('node:fs');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');
const terreno = require('../../data/terrain.json');

async function roteiro(ctx) {
  const {page,estado,capturar,afirmar} = ctx;
  const pedidos = [];
  page.on('response', (r) => { if (/\/assets\/(depuracao\/pintados|sprites\/units\/obreiro-spritecook-pintado)\//.test(r.url()) && r.url().includes('.png')) pedidos.push(r.url()); }); // o Obreiro pintado e o do SpriteCook
  await page.goto(new URL('/?pausado&depuracao=serf,laborer&arte=pintada',page.url()).href);
  await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(pedidos.some((p) => p.includes('serf.png')) && pedidos.some((p) => p.includes('laborer.png')), 'loader trouxe os dois atlas pintados');
  const inicial = await estado();
  for (const tipo of ['serf','laborer']) {
    afirmar(inicial.unidadesRenderizadas.some((u) => u.tipo===tipo && u.frame?.startsWith(`${tipo}/parado/`) && u.sprite===`unidade:${tipo}:atlas`), `${tipo}: quadro pintado inicial no atlas`);
  }
  const canvas = await retanguloDoCanvas(page);
  async function centrarNosCivis() {
    const unidades = (await estado()).unidadesRenderizadas.filter((u) => ['serf','laborer'].includes(u.tipo) && u.visivel);
    const xs = unidades.map((u)=>u.gxDesenhado), ys = unidades.map((u)=>u.gyDesenhado);
    const gx = (Math.min(...xs)+Math.max(...xs))/2+0.5;
    const gy = (Math.min(...ys)+Math.max(...ys))/2;
    await page.evaluate((scroll)=>window.__cangaco.fixarCamera(scroll),{
      scrollX:gx*terreno.tile_px-canvas.width/2,
      scrollY:gy*terreno.tile_px-canvas.height/2,
    });
    await page.waitForTimeout(150);
  }
  async function zoom(nivel) {
    await page.mouse.move(canvas.left+canvas.width/2,canvas.top+canvas.height/2);
    for(let i=0;i<12 && (await estado()).camera.zoom!==nivel;i++) {
      await page.mouse.wheel(0,(await estado()).camera.zoom>nivel?200:-200);
      await page.waitForTimeout(120);
    }
    afirmar((await estado()).camera.zoom===nivel,`zoom ${nivel}`);
  }
  await centrarNosCivis();
  for (const z of [2,1,0.5]) { await zoom(z); await centrarNosCivis(); await capturar(`civis-pintados-parados-zoom-${z}`); }
  await zoom(1);
  // Mesmo roteiro de nao-regressao: cria rua pelo input e avanca a simulacao verdadeira.
  await require('./arquivo/F-SPR').roteiro(ctx);
  await zoom(2);
  await centrarNosCivis();
  const s = await estado();
  afirmar(s.tick>inicial.tick,'partida real avancou');
  afirmar(s.unidadesRenderizadas.some((u) => ['serf','laborer'].includes(u.tipo) && u.frame && u.animacao!=='parado'),'ao menos um civil em movimento/trabalho');
  await capturar('civis-pintados-em-servico-zoom-2');
  let trabalho = null;
  for(let i=0;i<200 && trabalho===null;i++) {
    const atual = await estado();
    trabalho = atual.unidadesRenderizadas.find((u)=>u.tipo==='laborer' && ['martelar','assentar','arar','trabalhar'].includes(u.animacao)) ?? null;
    if(trabalho===null) { await page.evaluate(()=>window.__cangaco.avancar(5)); await page.waitForTimeout(30); }
  }
  afirmar(trabalho!==null,'Obreiro executa o oficio com a pose pintada');
  await centrarNosCivis();
  await capturar('obreiro-trabalhando-zoom-2');
  fs.mkdirSync('test-output',{recursive:true});
  fs.writeFileSync('test-output/civis-pintados-piloto-estado.json',JSON.stringify({pedidos,tick:s.tick,unidades:s.unidadesRenderizadas.filter((u)=>['serf','laborer'].includes(u.tipo))},null,2));
}
module.exports = {roteiro};
