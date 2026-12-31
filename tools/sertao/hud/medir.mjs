// node tools/sertao/hud/medir.mjs <largura> <altura>: letra menor que 14 px, ilhas que se cruzam, margem menor que 16 px e quanto da tela a HUD cobre.
// Antes, em outro terminal: node tools/sertao/hud/servir.mjs. Em 1920 grava tambem seis quadros seguidos em test-output/hud.
import {mkdirSync,readFileSync} from 'node:fs';import {chromium} from 'playwright';import {NUVEM,comMenosPontos} from '../navegador.mjs';
const S='test-output/hud/';const [L,A]=process.argv.slice(2,4).map(Number);mkdirSync('test-output/hud',{recursive:true});
const N=await chromium.launch(NUVEM ?? { args: ['--enable-gpu', '--use-angle=d3d11'] });
const abre=async(q,p)=>{const a=await N.newPage({viewport:{width:L,height:A}});await comMenosPontos(a,p);await a.goto('http://localhost:5499/sertao.html'+q);await a.waitForFunction(()=>window.__cangaco?.pronto===true,null,{timeout:90000});for(let i=0;i<6;i++)await a.keyboard.press('Escape');return a};
const mede=async a=>{
 await a.locator('#corpo-aba').evaluate(async m=>{
   await new Promise(r=>window.requestAnimationFrame(r));
   await Promise.all(m.getAnimations().map(anim=>anim.finished));
 });
 return a.evaluate(()=>{const v=window.innerWidth,h=window.innerHeight;const peq={};for(const e of document.querySelectorAll('body *')){if(!e.checkVisibility({visibilityProperty:true,opacityProperty:true}))continue;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const b=e.getBoundingClientRect();if(b.width<3||e.clientWidth===1)continue;const f=parseFloat(window.getComputedStyle(e).fontSize);if(f<14)(peq[f]??=new Set()).add(e.textContent.trim().slice(0,18))}
 const veO=e=>e.checkVisibility({visibilityProperty:true});const ids=['logo','objetivos-da-fase','barra-rapida','faixa-alertas','dica','tempo','minimapa','relogio-do-sol','corpo-aba','abas'];const extra=[['legenda-estacao','#relogio-do-sol .legenda'],['subabas','#menu-build .subabas'],['dica-H','.dica-ajuda']];
 const c=[...ids.map(i=>[i,document.getElementById(i)]),...extra.map(([n,q])=>[n,document.querySelector(q)])].filter(([,e])=>e&&veO(e)).map(([n,e])=>{const r=e.getBoundingClientRect();return{n,x:r.x,y:r.y,r:r.right,b:r.bottom}}).filter(r=>r.r-r.x>2&&r.b-r.y>2);
 const cruza=[];for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const p=c[i],q=c[j];const w=Math.min(p.r,q.r)-Math.max(p.x,q.x),k=Math.min(p.b,q.b)-Math.max(p.y,q.y);if(w>1&&k>1)cruza.push(`${p.n}×${q.n} ${Math.round(w)}x${Math.round(k)}`)}
 const margem=c.map(r=>[r.n,Math.round(Math.min(r.x,r.y,v-r.r,h-r.b))]).filter(x=>x[1]<16).map(x=>x.join(':'));
 let n=0,tt=0;for(let y=2;y<h;y+=4)for(let x=2;x<v;x+=4){tt++;if(c.some(r=>x>=r.x&&x<r.r&&y>=r.y&&y<r.b))n++}const area=n/tt;
 return{letra:Object.fromEntries(Object.entries(peq).map(([k,s])=>[k,[...s].slice(0,9).join(',')+' ('+s.size+')'])),cruza,margem,coberto:(area*100).toFixed(1)+'%',topoTexto:Math.min(...[...document.querySelectorAll('#barra-rapida .valor')].map(n=>n.getBoundingClientRect().top))}});};
let a=await abre('?pausado',0.06);await a.evaluate(t=>{const {estado}=JSON.parse(t);delete estado.descoberto;window.__sertao.substituir(estado)},readFileSync('docs/propostas/evidencias/cadeias/vila.json','utf8'));await a.waitForTimeout(500);
console.log(L,'vila',JSON.stringify(await mede(a),null,0));
await a.click('#abas [data-aba="estatisticas"]');await a.waitForTimeout(200);console.log(L,'estat',JSON.stringify(await mede(a)));const lista=await a.locator('#estatisticas').evaluate(el=>{
  el.scrollTop=el.scrollHeight;
  const fim=[...el.querySelectorAll('li')].at(-1).getBoundingClientRect();
  return {total:el.scrollHeight,altura:el.clientHeight,visivel:fim.bottom<=el.getBoundingClientRect().bottom && fim.top>=el.getBoundingClientRect().top};
});
console.log('rolagem',lista);
if(!lista.visivel)throw new Error('Fim das estatísticas inacessível');
await a.close();
a=await abre('?recorte&pausado',0.06);await a.evaluate(()=>{const s=window.__sertao.estado();const u=s.unidades.ordem.map(i=>s.unidades.porId[i]).filter(v=>v.lado===0&&['militia','bowman','knight'].includes(v.tipo));window.__sertao.palco.definirZoom(44);window.__sertao.palco.centrarEm({gx:u.reduce((x,v)=>x+v.gx,0)/u.length,gy:u.reduce((x,v)=>x+v.gy,0)/u.length})});await a.waitForTimeout(400);await a.mouse.move(L*.27,A*.24);await a.mouse.down();await a.mouse.move(L*.75,A*.72,{steps:5});await a.mouse.up();await a.waitForTimeout(400);console.log(L,'tropa',JSON.stringify(await mede(a)));await a.close();
a=await abre('?campanha=fase-01-pianco&pausado',0.06);console.log(L,'fase',JSON.stringify(await mede(a)));await a.close();
if (L === 1920) {
  // Sem parâmetros a página abre o menu. Só retomar depois de carregar a vila das medidas.
  a = await abre('?pausado', Number(process.env.P ?? 0.35));
  await a.evaluate((t) => {
    const { estado } = JSON.parse(t);
    delete estado.descoberto;
    window.__sertao.substituir(estado);
    if (window.__sertao.laco.pausado) window.__sertao.laco.retomar();
  }, readFileSync('docs/propostas/evidencias/cadeias/vila.json', 'utf8'));
  await a.waitForTimeout(800);
  const passos = [];
  for (let i = 0; i < 6; i++) {
    passos.push(await a.evaluate(() => window.__sertao.estado().tick));
    await a.screenshot({ path: S + 'mov' + i + '.jpg', type: 'jpeg', quality: 80 });
    await a.waitForTimeout(100);
  }
  console.log(L, 'movimento', passos);
  if (!(passos.at(-1) > passos[0])) throw new Error('A partida não avançou nos seis quadros');
}
await N.close();
