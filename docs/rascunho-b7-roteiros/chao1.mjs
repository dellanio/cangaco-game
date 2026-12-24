import { createServer } from 'vite';
const root=process.env.RAIZ; const v=await createServer({root,configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
const f=await v.ssrLoadModule('/src/sim/fase.ts'); const m=await v.ssrLoadModule('/src/sim/mapa.ts');
const id='fase-01-pianco'; const d=f.dadosDaFase(id); const s=f.criarFase(id,d);
const [x0,y0,x1,y1]=process.argv.slice(2).map(Number); const cat={};
const pred={}; for(const pid of s.predios.ordem){const p=s.predios.porId[pid]; const def=d.predios.find(q=>q.id===p.tipo); console.log(p.tipo,p.lado,p.gx,p.gy); for(let y=0;y<def.altura||y<(def.footprint?.altura??0);y++)for(let x=0;x<(def.largura??def.footprint?.largura);x++)pred[`${p.gx+x},${p.gy+y}`]='P';}
for(let y=y0;y<=y1;y++){let l=String(y).padStart(3)+' ';for(let x=x0;x<=x1;x++){const k=`${x},${y}`;const t=m.tipoDoTile(x,y,d);const r=s.recursos[k];l+=pred[k]??(s.estradas?.[k]?'#':r?({tree:'T',corn:'c',rock:'R',stone:'S'}[r.tipo]??r.tipo[0].toUpperCase()):(cat[t]??=(m.ehTransponivel(x,y,d)?String.fromCharCode(97+Object.keys(cat).length):'~')));}console.log(l);}
console.log(cat, s.unidades.ordem.map(i=>{const u=s.unidades.porId[i];return `${u.tipo}${u.lado}@${u.gx},${u.gy}`}).join(' ')); await v.close();
