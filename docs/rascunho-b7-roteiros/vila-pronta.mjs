import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const raiz='D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const v=await createServer({root:raiz,configFile:false,cacheDir:'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/.vite-tres',server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const {step}=await v.ssrLoadModule('/src/sim/tick.ts');const {gameData}=await v.ssrLoadModule('/src/sim/data/index.ts');const {carregar}=await v.ssrLoadModule('/src/sim/save.ts');
for(const extra of [false,true]){
  const salvo=JSON.parse(readFileSync(raiz+'/saves/teste-operador-vila-pronta.txt','utf8'));
  console.log('grupos no arquivo',JSON.stringify(salvo.estado.grupos)?.slice(0,200));
  if(extra){const u=salvo.estado.unidades;const m=u.porId.u7;u.porId['v2-militia']={...m,id:'v2-militia',tipo:'militia',gx:m.gx+2};u.ordem.push('v2-militia');console.log('u7',m.gx,m.gy,JSON.stringify(m));}
  let s=carregar(JSON.stringify(salvo),gameData);const t0=s;const mil=s.unidades.ordem.filter(i=>s.unidades.porId[i].tipo==='militia');
  for(let i=0;i<120;i++)s=step(s,[],gameData);
  const andou=mil.filter(i=>{const a=t0.unidades.porId[i],b=s.unidades.porId[i];return a.gx!==b.gx||a.gy!==b.gy});
  console.log('extra',extra,'andaram',andou.map(i=>`${i} ${t0.unidades.porId[i].gx},${t0.unidades.porId[i].gy}->${s.unidades.porId[i].gx},${s.unidades.porId[i].gy}`).join(' | '),'grupos',s.grupos?.lista.map(g=>`${g.id}:${g.lado}:${g.membros.length}`).join(' '));
}
await v.close();
