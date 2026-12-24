import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const raiz='D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const v=await createServer({root:raiz,configFile:false,cacheDir:'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/.vite-tres',server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const {step}=await v.ssrLoadModule('/src/sim/tick.ts');const {gameData}=await v.ssrLoadModule('/src/sim/data/index.ts');const {carregar}=await v.ssrLoadModule('/src/sim/save.ts');
for(const extra of [true]){
  const salvo=JSON.parse(readFileSync(raiz+'/saves/teste-operador-vila-pronta.txt','utf8'));
  console.log('grupos no arquivo',JSON.stringify(salvo.estado.grupos)?.slice(0,200));
  if(extra){const u=salvo.estado.unidades;const m=u.porId.u7;u.porId['v2-militia']={...m,id:'v2-militia',tipo:'militia',gx:m.gx+2};u.ordem.push('v2-militia');console.log('u7',m.gx,m.gy,JSON.stringify(m));}
  let s=carregar(JSON.stringify(salvo),gameData);const t0=s;const mil=s.unidades.ordem.filter(i=>s.unidades.porId[i].tipo==='militia');
  for(const alvo of [0,1,2,30,900]){while(s.tick-t0.tick<alvo)s=step(s,[],gameData);console.log("passo",alvo,s.unidades.ordem.map(i=>s.unidades.porId[i]).filter(u=>u.gx>=23&&u.gx<=31&&u.gy>=37&&u.gy<=39).map(u=>`${u.id}:${u.tipo}@${u.gx},${u.gy}:${u.fsm}->${JSON.stringify(u.fsmData.destino??u.fsmData.alvo??null)}`).join(" "));}for(const id of s.predios.ordem){const p=s.predios.porId[id];if(p.gx>18&&p.gx<36&&p.gy>28&&p.gy<44)console.log(id,p.tipo,p.gx,p.gy,p.estado);}console.log("rua",Object.keys(s.estradas??{}).length, JSON.stringify(s.estradas).slice(0,160));
  const andou=mil.filter(i=>{const a=t0.unidades.porId[i],b=s.unidades.porId[i];return a.gx!==b.gx||a.gy!==b.gy});
  console.log('extra',extra,'andaram',andou.map(i=>`${i} ${t0.unidades.porId[i].gx},${t0.unidades.porId[i].gy}->${s.unidades.porId[i].gx},${s.unidades.porId[i].gy}`).join(' | '),'grupos',s.grupos?.lista.map(g=>`${g.id}:${g.lado}:${g.membros.length}`).join(' '));
}
await v.close();
