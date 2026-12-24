import { createRequire } from 'node:module';
const raiz=process.cwd().replaceAll('\\','/');
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const s=await createServer({root:raiz,configFile:false,cacheDir:'C:/Users/della/AppData/Local/Temp/vite-luta',server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const { criarRecorte } = await s.ssrLoadModule('/src/three/sertao/recorte.ts');
const { step } = await s.ssrLoadModule('/src/sim/tick.ts');
for (const [sem,mx,my,bx,ta] of [[5,55,43,46,130],[5,56,45,46,140]]) {
 let e=criarRecorte(sem); console.log('== milicia',mx,my,'atiradores',bx,'ataque',ta);
 const de=(lado,t)=>e.unidades.ordem.map(i=>e.unidades.porId[i]).filter(u=>u.lado===lado&&t.includes(u.tipo)); let ant='';
 while(e.tick<216){ const c=[]; const t=e.tick; const alvo=e.unidades.ordem.find(i=>e.unidades.porId[i].lado===1);
  if(t===2) c.push({type:'MoveUnits',unidades:de(0,['militia']).map(u=>u.id),destino:{gx:mx,gy:my},direcao:2,colunas:3,lado:0},{type:'MoveUnits',unidades:de(0,['bowman']).map(u=>u.id),destino:{gx:bx,gy:43},direcao:2,colunas:3,lado:0},{type:'MoveUnits',unidades:de(0,['knight']).map(u=>u.id),destino:{gx:62,gy:41},direcao:4,lado:0});
  if(t>=ta&&t<ta+3) c.push({type:'AttackUnit',unidades:de(0,['militia','knight']).map(u=>u.id),alvo,lado:0});
  if(t===ta+40) c.push({type:'AttackUnit',unidades:de(0,['bowman']).map(u=>u.id),alvo,lado:0});
  e=step(e,c);
  const f={}; for(const i of e.unidades.ordem){const u=e.unidades.porId[i]; if(['militia','bowman','knight'].includes(u.tipo)&&u.fsm!=='ocioso'&&u.fsm!=='marchando'){const k=u.lado+u.fsm;f[k]=(f[k]??0)+1;}} const agora=JSON.stringify(f)+' vivos '+de(0,['militia','knight','bowman']).length+'x'+de(1,['militia']).length;
  if(e.tick>172&&(f['0lutando']??0)>=2) console.log(e.tick,agora,'proj',e.projeteis?.length??0,'|',de(1,['militia']).map(u=>u.gx+','+u.gy).join(' '),'|',de(0,['militia','knight']).map(u=>u.gx+','+u.gy).join(' ')); ant=agora;
 }}
await s.close();
