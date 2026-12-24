import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const raiz = process.env.RAIZ ?? 'D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const v=await createServer({root:raiz,configFile:false,cacheDir:'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/.vite-tres',server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const {step}=await v.ssrLoadModule('/src/sim/tick.ts');const {gameData}=await v.ssrLoadModule('/src/sim/data/index.ts');const {carregar}=await v.ssrLoadModule('/src/sim/save.ts');
const O=await v.ssrLoadModule('/src/ui/ordem-militar.ts');
let s=carregar(readFileSync(raiz+'/test-output/F26b.save.txt','utf8'),gameData);
const ids=['sold1','sold2','sold3'];const ver=()=>ids.map(i=>{const u=s.unidades.porId[i];return `${i} ${u.tipo}@${u.gx},${u.gy} ${u.fsm} d${u.direcao}`}).join(' | ');
console.log(s.tick,ver(),JSON.stringify(s.grupos?.lista));
const o=O.ordemDoBotaoDireito(s,gameData,0,ids,{gx:31,gy:41},[],{});console.log(JSON.stringify(o));
s=step(s,o.comandos,gameData);let ant='';
for(let i=0;i<200;i++){const a=ver();if(a!==ant&&(i<4||i%10===0||s.unidades.porId.sold1.fsm==='ocioso'))console.log(s.tick,a);ant=a;s=step(s,[],gameData);}
console.log(ver(),JSON.stringify(s.grupos?.lista));
await v.close();
