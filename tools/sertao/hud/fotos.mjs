// P=0.06 node tools/sertao/hud/fotos.mjs <largura> <altura> [estados]: fotografa cada estado da HUD em test-output/hud e lista texto cortado e o que sai da mesa.
// Estados: menu,campanha,som,vila,guerra,armazem,quartel,escola,opcoes,estatisticas,distribuicao,recolhida,tropa,falas,objetivo.
// Antes, em outro terminal: node tools/sertao/hud/servir.mjs
import {mkdirSync,readFileSync} from 'node:fs';import {fotoInteira} from '../navegador.mjs';
const S=process.env.HUD_SAIDA ?? 'test-output/hud/';const [L,A]=process.argv.slice(2,4).map(Number);const so=process.argv[4]?.split(',');
import {chromium} from 'playwright';import {NUVEM,comMenosPontos} from '../navegador.mjs';
mkdirSync(S,{recursive:true});
const N=await chromium.launch(NUVEM ?? { args: ['--enable-gpu', '--use-angle=d3d11'] });
const j={erros:[],async abrir(q,{ate}={}){const a=await N.newPage({viewport:{width:L,height:A}});a.on('pageerror',e=>j.erros.push(String(e)));await comMenosPontos(a,Number(process.env.P??0.12));await a.goto('http://localhost:5499/sertao.html'+q);if(ate)await a.waitForSelector(ate,{timeout:90000});else await a.waitForFunction(()=>window.__cangaco?.pronto===true,null,{timeout:240000});return a},fechar:()=>N.close()};
const T0=Date.now();
const medir=(a)=>a.evaluate(()=>{const r=[];const w=window.innerWidth,h=window.innerHeight;for(const e of document.querySelectorAll('body *')){if(!e.checkVisibility({visibilityProperty:true}))continue;const b=e.getBoundingClientRect();const txt=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!txt||e.id==='dica-ajuda'||b.width<3||b.height<3||window.getComputedStyle(e).clipPath!=='none'&&b.width<3)continue;const f=parseFloat(window.getComputedStyle(e).fontSize);const n=(e.id||e.className||e.tagName)+':'+e.textContent.trim().slice(0,22);if(f<11)r.push('miudo '+f+' '+n);if(e.scrollWidth>e.clientWidth+1&&e.clientWidth>0&&window.getComputedStyle(e).display!=='inline')r.push('corta '+n);if((b.right>w+1||b.bottom>h+1||b.left<-1||b.top<-1)&&b.width>1)r.push('fora '+n+' '+[b.left,b.top,b.right,b.bottom].map(Math.round))}return r.slice(0,25)});
const foto=async(a,n)=>{if(so&&!so.includes(n))return;await a.waitForTimeout(350);await fotoInteira(a,{timeout:120000,path:S+n+'-'+L+'.jpg',type:'jpeg',quality:86});console.log(n,n==="menu"||n==="campanha"||n==="som"?"":JSON.stringify(await largo(a)),((Date.now()-T0)/1000|0)+'s',JSON.stringify(await medir(a)))};
const largo=async(a)=>a.evaluate(()=>{const m=document.querySelector("#corpo-aba").getBoundingClientRect();const x=[...document.querySelectorAll("#corpo-aba *")].filter(e=>e.checkVisibility()&&e.id!=="recolher-mesa"&&!e.closest(".subabas")&&e.getBoundingClientRect().right>m.right-6).map(e=>e.className||e.tagName);return{alto:Math.round(m.height),largo:Math.round(m.width),passa:[...new Set(x)].slice(0,4)}});const quer=(...n)=>!so||n.some(x=>so.includes(x));
let a;
if(quer('menu','campanha','som')){a=await j.abrir('',{ate:'#menu-inicial'});await a.waitForTimeout(500);await a.locator('#menu-inicial .logo-do-menu').waitFor({ state: 'visible' });await foto(a,'menu');if(quer('campanha')){await a.click('#menu-inicial [data-acao="novo"]');await a.click('#menu-inicial [data-acao="campanha"]');await foto(a,'campanha')}if(quer('som')){await a.reload();await a.waitForSelector('#menu-inicial [data-acao="opcoes"]');await a.click('#menu-inicial [data-acao="opcoes"]');await foto(a,'som')}await a.close()}
if(quer('vila','guerra','armazem','quartel','escola','opcoes','estatisticas','distribuicao','recolhida','ajuda','fim')){a=await j.abrir('?pausado');for(let i=0;i<4;i++)await a.keyboard.press('Escape');
await a.evaluate((t)=>{const {estado}=JSON.parse(t);delete estado.descoberto;window.__sertao.substituir(estado)},readFileSync('docs/propostas/evidencias/cadeias/vila.json','utf8'));await a.waitForTimeout(900);
await a.click('#abas [data-aba="construir"]');await foto(a,'vila');
if (quer('vila')) {
  if (await a.locator('#logo').isVisible()) throw new Error('Placa na partida');
  await a.getByText('Apagar roça', { exact: true }).first().waitFor({ state: 'visible' });
}
if(quer('guerra')){await a.click('.subaba[data-grupo="guerra"]');await foto(a,'guerra')}
for(const [t,n] of [['storehouse','armazem'],['barracks','quartel'],['schoolhouse','escola']]){if(!quer(n))continue;const ok=await a.evaluate((t)=>{const s=window.__sertao.estado();const p=s.predios.ordem.map(i=>s.predios.porId[i]).find(x=>x.tipo===t&&x.lado===0);if(!p)return null;window.__sertao.palco.definirZoom(44);window.__sertao.palco.centrarEm({gx:p.gx+1,gy:p.gy+3});return{gx:p.gx,gy:p.gy}},t);if(!ok){console.log('sem',t);continue}await a.waitForTimeout(400);const c=await a.evaluate((q)=>window.__sertao.palco.telaDaCelula({gx:q.gx+1,gy:q.gy}),ok);await a.mouse.click(c.x,c.y);await foto(a,n)}
await a.keyboard.press('Escape');
for(const n of ['opcoes','estatisticas','distribuicao']){if(!quer(n))continue;await a.click(`#abas [data-aba="${n}"]`);await foto(a,n)}
if(quer('recolhida')){await a.click('#recolher-mesa');await foto(a,'recolhida')}
await a.close()}
if(quer('tropa')){a=await j.abrir('?recorte&pausado');for(let i=0;i<4;i++)await a.keyboard.press('Escape');
await a.evaluate(()=>{const s=window.__sertao.estado();const u=s.unidades.ordem.map(i=>s.unidades.porId[i]).filter(v=>v.lado===0&&['militia','bowman','knight'].includes(v.tipo));window.__sertao.palco.definirZoom(44);window.__sertao.palco.centrarEm({gx:u.reduce((x,v)=>x+v.gx,0)/u.length,gy:u.reduce((x,v)=>x+v.gy,0)/u.length})});await a.waitForTimeout(500);await a.mouse.move(L*.27,A*.24);await a.mouse.down();await a.mouse.move(L*.75,A*.72,{steps:5});await a.mouse.up();await foto(a,'tropa');await a.close()}
if(quer('falas','objetivo')){a=await j.abrir('?campanha=fase-01-pianco');await foto(a,'falas');for(let i=0;i<6;i++)await a.keyboard.press('Escape');await foto(a,'objetivo');await a.close()}
console.log('erros',j.erros);await j.fechar();process.exit(j.erros.length ? 1 : 0);
