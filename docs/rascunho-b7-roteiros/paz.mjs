import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const raiz=process.cwd().replaceAll('\\','/');
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const s=await createServer({root:raiz,configFile:false,cacheDir:'C:/Users/della/AppData/Local/Temp/vite-paz',server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const { criarPartidaEmRede } = await s.ssrLoadModule('/src/sim/cenario.ts');
const { gameData } = await s.ssrLoadModule('/src/sim/data/index.ts');
const { step } = await s.ssrLoadModule('/src/sim/tick.ts');
const { classeDaUnidade } = await s.ssrLoadModule('/src/sim/condicao.ts');
let e=criarPartidaEmRede('sertao-128',900255276,[{lado:0,tipo:'humano'},{lado:1,tipo:'humano'}],gameData);
const L=[]; const diga=(...a)=>L.push(a.join(' '));
const tropa=(l)=>e.unidades.ordem.map(i=>e.unidades.porId[i]).filter(u=>u.lado===l&&classeDaUnidade(u.tipo,gameData)==='militar'&&u.tipo!=='priest');
diga('paz ate', e.pazAteTick, 'homens', tropa(0).length, tropa(1).length);
const conta={}; let antes='';
while(e.tick<6300){ const c=[];
 if(e.tick===26) c.push({type:'MoveUnits',unidades:tropa(0).map(u=>u.id),destino:{gx:45,gy:55},lado:0});
 if(e.tick===35) c.push({type:'MoveUnits',unidades:tropa(1).map(u=>u.id),destino:{gx:51,gy:61},lado:1});
 e=step(e,c);
 for(const v of e.events){ if(['projectile-fired','unit-struck','unit-killed'].includes(v.type)){ const q=v.atacante??v.unidade??v.atirador??v.unitId; const u=e.unidades.porId[q]; const k=`${v.type}/${u?.lado}/${u?.tipo}`; conta[k]??={primeiro:e.tick,naPaz:0,depois:0}; conta[k][e.tick<=e.pazAteTick?'naPaz':'depois']++; }}
 const a=`${tropa(0).length}x${tropa(1).length}`; if(a!==antes&&(e.tick%200===0||antes==='')){ diga(e.tick,a, JSON.stringify([...new Set(tropa(0).map(u=>u.fsm))]), JSON.stringify([...new Set(tropa(1).map(u=>u.fsm))])); antes=a; }
}
diga(JSON.stringify(conta,null,1)); diga('fim', tropa(0).length, tropa(1).length);
writeFileSync('C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/paz.txt',L.join('\n')); await s.close();
