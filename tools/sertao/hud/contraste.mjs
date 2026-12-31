// node tools/sertao/hud/contraste.mjs <largura> <altura>: o painel nao vaza (o trecho de telas.mjs) e os piores contrastes de cada aba.
// Antes, em outro terminal: node tools/sertao/hud/servir.mjs
import {mkdirSync,readFileSync} from 'node:fs';import {chromium} from 'playwright';import {NUVEM,comMenosPontos} from '../navegador.mjs';
const [L,A]=process.argv.slice(2,4).map(Number);mkdirSync('test-output/hud',{recursive:true});
const N=await chromium.launch(NUVEM ?? { args: ['--enable-gpu', '--use-angle=d3d11'] });const aba=await N.newPage({viewport:{width:L,height:A}});await comMenosPontos(aba,0.06);
await aba.goto('http://localhost:5499/sertao.html?pausado');await aba.waitForFunction(()=>window.__cangaco?.pronto===true);for(let i=0;i<4;i++)await aba.keyboard.press('Escape');
await aba.evaluate((t)=>{const {estado}=JSON.parse(t);delete estado.descoberto;window.__sertao.substituir(estado)},readFileSync('docs/propostas/evidencias/cadeias/vila.json','utf8'));await aba.waitForTimeout(500);
const largura=L;const afirmar=(ok,t)=>console.log(ok?'ok  ':'FALHA',t);
const s=readFileSync('tools/sertao/telas.mjs','utf8').replaceAll('\r\n','\n');
const i=s.indexOf('    // ------------------------------------------------------------ o painel nao vaza'),f=s.indexOf('    await aba.close();\n',i);
await (new (Object.getPrototypeOf(async function(){}).constructor)('aba','largura','afirmar',s.slice(i,f)))(aba,largura,afirmar);
// contraste: a foto sem letra atras de cada texto contra a cor da letra
const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};const lum=([r,g,b])=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
for(const [aba1] of [['construir'],['opcoes'],['estatisticas'],['distribuicao']]){await aba.click(`#abas [data-aba="${aba1}"]`);await aba.waitForTimeout(900);await aba.screenshot({path:'test-output/hud/contraste-'+L+'-'+aba1+'.jpg',type:'jpeg'});
 const t=await aba.evaluate(()=>{const v=[];for(const e of document.querySelectorAll('body *')){if(!e.checkVisibility({visibilityProperty:true})||!e.closest('#barra,#barra-rapida,#dica,#objetivos-da-fase,#relogio-do-sol')||e.closest('[aria-disabled="true"],:disabled'))continue;const n=[...e.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!n)continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect();if(b.width<4||b.right>window.innerWidth||b.bottom>window.innerHeight)continue;const q=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);v.push({x:b.x,y:b.y,w:b.width,h:b.height,c:window.getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number),t:e.textContent.trim().slice(0,20),visto:q!==null&&(e.contains(q)||window.getComputedStyle(e).pointerEvents==='none')})}return v.filter(x=>x.visto)});
 await aba.addStyleTag({content:'#gibao *{color:transparent!important;text-shadow:none!important}'}).then(async h=>{const foto=(await aba.screenshot({type:'png'})).toString('base64');await h.evaluate(e=>e.remove());
 const med=await aba.evaluate(async({foto,t})=>{const im=new window.Image();im.src='data:image/png;base64,'+foto;await im.decode();const k=document.createElement('canvas');k.width=im.width;k.height=im.height;const x=k.getContext('2d');x.drawImage(im,0,0);return t.map(q=>{const d=x.getImageData(q.x,q.y,Math.max(1,q.w),Math.max(1,q.h)).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4;return[r/n,g/n,b/n]})},{foto,t});
 const r=t.map((q,i)=>{const a=lum(q.c),b=lum(med[i]);return[(Math.max(a,b)+.05)/(Math.min(a,b)+.05),q.t]}).sort((a,b)=>a[0]-b[0]);console.log(aba1,r.length,'textos; piores',r.slice(0,6).map(q=>q[0].toFixed(1)+' '+q[1]).join(' | '))});}
await N.close();
