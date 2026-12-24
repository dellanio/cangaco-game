import { createRequire } from 'node:module';
const raiz=process.env.RAIZ??'D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const v=await createServer({root:raiz,configFile:false,cacheDir:'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/.vite-tres',server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const {step}=await v.ssrLoadModule('/src/sim/tick.ts');const {gameData}=await v.ssrLoadModule('/src/sim/data/index.ts');
const {criarEscaramuca}=await v.ssrLoadModule('/src/sim/cenario.ts');
let base=criarEscaramuca(gameData.economia.estadoInicial.semente);let ruins=0,casos=0;
const N=Number(process.argv[2]??80);
for(let t=0;t<N;t++){
  const ids=base.unidades.ordem.filter(i=>{const u=base.unidades.porId[i];return u.lado===0&&u.tipo==='militia'});
  const us=ids.map(i=>base.unidades.porId[i]);const mx=Math.round(us.reduce((n,u)=>n+u.gx,0)/us.length),my=Math.round(us.reduce((n,u)=>n+u.gy,0)/us.length);
  let s=step(base,[{type:'MoveUnits',unidades:ids,destino:{gx:mx,gy:my-6},direcao:4}],gameData);
  let parou=-1;for(let i=0;i<400;i++){s=step(s,[],gameData);if(parou<0&&ids.every(k=>s.unidades.porId[k].fsm==='ocioso'))parou=i;}
  const tortos=ids.filter(k=>(s.unidades.porId[k].direcao??4)!==4||s.unidades.porId[k].fsm!=='ocioso');casos++;
  if(tortos.length){ruins++;if(ruins<=6)console.log('ordem no passo',base.tick,'parou em',parou,tortos.map(k=>{const u=s.unidades.porId[k];return `${k} ${u.gx},${u.gy} d${u.direcao} ${u.fsm}`}).join(' | '));}
  base=step(base,[],gameData);
}
console.log('casos',casos,'com alguem torto',ruins);
await v.close();
