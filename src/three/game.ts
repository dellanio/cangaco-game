/** Opt-in adapter. GameState is read-only; only the external Sessao advances it. */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Ferramenta } from '../input/ferramenta';
import type { EntradaDoMapa } from '../input/colocar';
import type { Navegacao } from '../input/navegacao';
import type { SelecaoMilitar } from '../input/selecao-militar';
import type { GameState } from '../sim/state';
import { posicaoDaUnidade } from '../sim/selectors';
import { canPlace } from '../sim/placement';
import { gameData } from '../sim/data';
import { ehDescoberto, ehVisivel, visaoDe } from '../sim/nevoa';
import { inimigosForaDaVista, prediosInimigosForaDaVista } from '../render/nevoa';
import { configDoMapa as mapa, terrenoDeRender as terreno, centroDaVilaInicial } from '../render/mapa';
import { deslocamentoDaUnidade } from '../render/grid';
import { criarMemoriaDePosicoes, interpolarPosicao } from '../render/interpolacao';
import { publicarEstadoDebug } from '../render/debug';
import type { RelogioVisivel } from '../render/debug';
import { proximoNivel } from '../render/zoom';
import { cameraDoGrid, pontoDoCanvas, projetarTile } from './projecao';
import './debug';
import { normalizarModelo } from './modelo';
import { legendaDaUnidade, deveAnimar, iniciarPoseParada } from './apresentacao';

const files:Record<string,string>={serf:'serf--10-meshy--serf-walk.glb',woodcutter:'woodcutter--walk.glb',stonemason:'stonemason--walk.glb',woodcutters:'woodcutters--model-original.glb',quarry:'quarry--model-original.glb',tree:'arvore-otimizada--arvore-lod-16k.glb'};
interface Visual {obj:T.Object3D; label:HTMLDivElement|null; mixer:T.AnimationMixer|null; action:T.AnimationAction|null; tipo:string; animationMs:number}
export function iniciarJogo(ferramenta:Ferramenta,entrada:EntradaDoMapa,relogio:RelogioVisivel,navegacao:Navegacao,selecao:SelecaoMilitar,aoCarregar?:(n:number)=>void){
 const pai=document.getElementById('jogo')!;
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.info.autoReset=false;renderer.setClearColor(0x191915);pai.append(renderer.domElement);renderer.domElement.style.display='block';
 const scene=new T.Scene(), centro={gx:centroDaVilaInicial.gx,gy:centroDaVilaInicial.gy};
 let zoom=mapa.zoom.inicial,w=1,h=1,camera=cameraDoGrid(w,h,centro,zoom);
 const light=new T.DirectionalLight(0xffffff,3);light.position.set(centro.gx,30,centro.gy+16);light.target.position.set(centro.gx,0,centro.gy);scene.add(light,light.target);
 light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-20;light.shadow.camera.right=20;light.shadow.camera.top=20;light.shadow.camera.bottom=-20;light.shadow.camera.far=100;light.shadow.bias=-0.001;
 const debug=publicarEstadoDebug(relogio);
 const perf:NonNullable<Window['__migRender']>=window.__migRender={calls:0,triangles:0,frames:0,frameMs:[] as number[],modelos:0,erros:[] as string[]};
 const areia=new T.MeshStandardMaterial({color:0xbcb29a,roughness:1}), box=new T.BoxGeometry(1,1,1), plano=new T.PlaneGeometry(1,1);plano.rotateX(-Math.PI/2);
 const dummy=new T.Object3D(),color=new T.Color();
 const ground=new T.InstancedMesh(plano,new T.MeshStandardMaterial({roughness:1}),mapa.largura*mapa.altura);ground.receiveShadow=true;scene.add(ground);
 for(let y=0;y<mapa.altura;y++)for(let x=0;x<mapa.largura;x++){dummy.position.set(x+0.5,0,y+0.5);dummy.updateMatrix();ground.setMatrixAt(y*mapa.largura+x,dummy.matrix);}
 const roads=new T.InstancedMesh(box,areia,16384),resources=new T.InstancedMesh(box,areia,16384),fields=new T.InstancedMesh(plano,new T.MeshStandardMaterial({color:0x725735}),16384);scene.add(roads,resources,fields);roads.count=resources.count=fields.count=0;
 const marker=new T.Mesh(new T.RingGeometry(0.28,0.4,32),new T.MeshBasicMaterial({color:0xeac66b,side:T.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
 const preview=new T.Mesh(box,new T.MeshBasicMaterial({color:0x88cc88,transparent:true,opacity:0.35,depthWrite:false}));preview.visible=false;scene.add(preview);
 const rings=new T.InstancedMesh(new T.RingGeometry(0.28,0.34,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffd35a,side:T.DoubleSide}),512);scene.add(rings);rings.count=0;
 // Keep #jogo static, as in Phaser: positioning this later grid item paints
 // its canvas over the original help panel (which deliberately has z-index:auto).
 const labels=document.createElement('div');labels.style.cssText='position:fixed;pointer-events:none;overflow:hidden';pai.append(labels);
 // Grid items accept z-index without positioning: retain the original layout,
 // but keep help above the Three-only positioned label layer as well as canvas.
 const ajuda=document.getElementById('ajuda');if(ajuda)ajuda.style.zIndex='1';
 const treeParts:T.InstancedMesh[]=[];
 const cache=new Map<string,GLTF>(), units=new Map<string,Visual>(),buildings=new Map<string,Visual>(),memory=criarMemoriaDePosicoes();
 let current:GameState|null=null,hidden=new Set<string>(),mouse:{gx:number;gy:number}|null=null,previous=0,destinationUntil=0;
 const projected=new Map<string,{x:number;y:number}>(),resourceLabels=new Map<string,HTMLDivElement>();
 Object.defineProperty(perf,'recursosVisiveis',{get:()=>resources.count+(treeParts[0]?.count??0)});
 Object.defineProperty(perf,'proxiesRecursos',{get:()=>resources.count});
 perf.cabeca=(id:string)=>{const v=units.get(id);if(!v)return null;const p=v.obj.position.clone();p.y+=0.7;p.project(camera);const r=canvas.getBoundingClientRect();return{x:r.left+(p.x+1)*w/2,y:r.top+(1-p.y)*h/2};};
 function resetCamera(){camera=cameraDoGrid(w,h,centro,zoom);light.position.set(centro.gx,30,centro.gy+16);light.target.position.set(centro.gx,0,centro.gy);if(current)refreshResources(current);}
 function resize(){w=pai.clientWidth;h=pai.clientHeight;renderer.setSize(w,h);const r=renderer.domElement.getBoundingClientRect();labels.style.left=`${r.left}px`;labels.style.top=`${r.top}px`;labels.style.width=`${r.width}px`;labels.style.height=`${r.height}px`;resetCamera();}new ResizeObserver(resize).observe(pai);resize();
 const canvas=renderer.domElement;
 perf.projetar=(t:{gx:number;gy:number})=>{const p=projetarTile(camera,t,w,h),r=canvas.getBoundingClientRect();return{x:p.x+r.left,y:p.y+r.top};};
 perf.centrar=(t:{gx:number;gy:number})=>{centro.gx=t.gx;centro.gy=t.gy;resetCamera();};
 function hit(e:PointerEvent|WheelEvent){const r=canvas.getBoundingClientRect();return pontoDoCanvas(camera,e.clientX-r.left,e.clientY-r.top,w,h);}
 function point(p:{gx:number;gy:number}){return {x:p.gx*mapa.tilePx,y:p.gy*mapa.tilePx};}
 function tile(p:{gx:number;gy:number}){return {gx:Math.floor(p.gx),gy:Math.floor(p.gy)};}
 let pan:{x:number;y:number}|null=null;
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{const p=hit(e);if(navegacao.espacoApertado||e.button===1){pan={x:e.clientX,y:e.clientY};entrada.aoSairDoMapa();return;}if(e.button===2)entrada.aoClicarDireito(tile(p),point(p));else entrada.aoClicar(tile(p),point(p),e.shiftKey);});
 canvas.addEventListener('pointermove',e=>{const p=hit(e);mouse=tile(p);debug.tileSobMouse=mouse;if(pan){const before=hit(e);const r=canvas.getBoundingClientRect(),after=pontoDoCanvas(camera,pan.x-r.left,pan.y-r.top,w,h);centro.gx+=after.gx-before.gx;centro.gy+=after.gy-before.gy;pan={x:e.clientX,y:e.clientY};resetCamera();}else if(e.buttons&1)entrada.aoArrastar(tile(p),point(p));});
 canvas.addEventListener('pointerup',e=>{const p=hit(e);if(pan){pan=null;return;}if(e.button===2)entrada.aoSoltarDireito(point(p));else entrada.aoSoltar(tile(p),point(p));});
 canvas.addEventListener('pointerleave',()=>{pan=null;mouse=null;entrada.aoSairDoMapa();});
 canvas.addEventListener('wheel',e=>{e.preventDefault();const a=hit(e);zoom=proximoNivel(mapa.zoom.niveis,zoom,e.deltaY<0?1:-1);resetCamera();const b=hit(e);centro.gx+=a.gx-b.gx;centro.gy+=a.gy-b.gy;resetCamera();},{passive:false});
 debug.fixarCamera=scroll=>{const v=view();centro.gx=((scroll.scrollX??v.x)+v.width/2)/64;centro.gy=((scroll.scrollY??v.y)+v.height/2)/64;resetCamera();};
 function view(){const a=pontoDoCanvas(camera,0,0,w,h),b=pontoDoCanvas(camera,w,h,w,h);return {x:a.gx*64,y:a.gy*64,width:(b.gx-a.gx)*64,height:(b.gy-a.gy)*64};}
 function label(text:string){const e=document.createElement('div');e.textContent=text;e.style.cssText='position:absolute;color:#fff0d0;background:#29261dd9;font:10px sans-serif;white-space:nowrap;transform:translate(-50%,-100%);padding:1px 3px';labels.append(e);return e;}
 function make(tipo:string,unit:boolean):Visual {
  const asset=cache.get(tipo);let obj:T.Object3D,mixer:T.AnimationMixer|null=null,action:T.AnimationAction|null=null;
  if(asset){obj=clone(asset.scene);obj.traverse(o=>{if(o instanceof T.Light)o.removeFromParent();if(o instanceof T.Mesh){o.castShadow=unit;o.receiveShadow=true;}});
   obj=normalizarModelo(obj,unit?0.85:2.6,unit);
   if(unit&&asset.animations[0]){mixer=new T.AnimationMixer(obj);action=mixer.clipAction(asset.animations[0]);iniciarPoseParada(mixer,action);}
  }else{obj=new T.Group();const m=new T.Mesh(box,areia);m.scale.set(unit?0.35:1,unit?0.75:1,unit?0.35:1);m.position.y=m.scale.y/2;obj.add(m);}
  scene.add(obj);return {obj,label:label(asset?tipo:`sem asset 3D: ${tipo}`),mixer,action,tipo,animationMs:0};
 }
 function remove(v:Visual){scene.remove(v.obj);v.label?.remove();v.mixer?.stopAllAction();}
 const loader=new GLTFLoader();
 // Each animated type uses its OWN walk scene/clip; no cross-model retargeting.
 const ready=Promise.all(Object.entries(files).map(async([tipo,file])=>{try{cache.set(tipo,await loader.loadAsync(`${import.meta.env.BASE_URL}meshy/${file}`));perf.modelos++;}catch(e){perf.erros.push(`${tipo}: ${String(e)}`);}})).then(()=>{const treeAsset=cache.get('tree');if(treeAsset){const tree=normalizarModelo(clone(treeAsset.scene),1.8,true);tree.updateMatrixWorld(true);tree.traverse(o=>{if(o instanceof T.Mesh){const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);const part=new T.InstancedMesh(geo,o.material,16384);part.count=0;scene.add(part);treeParts.push(part);}});}for(const v of units.values())remove(v);units.clear();for(const v of buildings.values())remove(v);buildings.clear();if(current)update(current);debug.pronto=true;aoCarregar?.(1);});
 ready.catch(e=>{console.error('MIG assets',e);});
 function update(s:GameState){
  current=s;hidden=new Set(inimigosForaDaVista(s));const hideB=prediosInimigosForaDaVista(s),vision=visaoDe(s);
  debug.prediosRenderizados=0;debug.prediosDoEstado={};
  for(let y=0;y<mapa.altura;y++)for(let x=0;x<mapa.largura;x++){const i=y*mapa.largura+x; color.set(terreno.cores[terreno.codigos[i]??0]??'#887755');if(!ehDescoberto(s,0,x,y))color.multiplyScalar(0.08);else if(!ehVisivel(vision,x,y))color.multiplyScalar(0.4);ground.setColorAt(i,color);}if(ground.instanceColor)ground.instanceColor.needsUpdate=true;
  let n=0;for(const [key]of Object.entries(s.estradas)){const [x,y]=key.split(',').map(Number);dummy.position.set(x!+0.5,0.025,y!+0.5);dummy.scale.set(0.8,0.04,0.8);dummy.updateMatrix();roads.setMatrixAt(n++,dummy.matrix);}roads.count=n;roads.instanceMatrix.needsUpdate=true;
  refreshResources(s);
  for(const [id,v]of buildings)if(!s.predios.porId[id]){remove(v);buildings.delete(id);}
  for(const id of s.predios.ordem){const p=s.predios.porId[id]!;let v=buildings.get(id);if(!v){v=make(p.tipo,false);buildings.set(id,v);}const def=gameData.predios.find(d=>d.id===p.tipo)!;v.obj.position.set(p.gx+def.tamanho[0]!/2,0,p.gy+def.tamanho[1]!/2);v.obj.visible=!hideB.has(id);if(!cache.has(p.tipo))v.obj.scale.set(def.tamanho[0]!,p.estado==='obra'?0.2:1,def.tamanho[1]!);else v.obj.scale.setScalar(p.estado==='obra'?0.35:1);if(v.obj.visible)debug.prediosRenderizados++;}
  for(const [id,v]of units)if(!s.unidades.porId[id]){remove(v);units.delete(id);memory.esquecer(id);}
  for(const id of s.unidades.ordem){const u=s.unidades.porId[id]!;if(!units.has(id))units.set(id,make(u.tipo,true));const p=posicaoDaUnidade(s,u);memory.observar(id,s.tick,p);}
 }
 function refreshResources(s:GameState){
  let n=0,nt=0;const seen=new Set<string>(),v=view();const x0=v.x/64-3,x1=(v.x+v.width)/64+3,y0=v.y/64-3,y1=(v.y+v.height)/64+3;
  for(const [key,r]of Object.entries(s.recursos)){const [x,y]=key.split(',').map(Number);if(r.quantidade<=0||x!<x0||x!>x1||y!<y0||y!>y1||!ehDescoberto(s,0,x!,y!))continue;
   dummy.position.set(x!+0.5,0,y!+0.5);dummy.rotation.set(0,0,0);
   if(r.tipo==='tree'&&treeParts.length){dummy.scale.set(1,1,1);dummy.updateMatrix();for(const part of treeParts)part.setMatrixAt(nt,dummy.matrix);nt++;}
   else{dummy.position.y=0.2;dummy.scale.set(.6,.4,.6);dummy.updateMatrix();resources.setMatrixAt(n++,dummy.matrix);
    let e=resourceLabels.get(key);if(!e){e=label(`sem asset 3D: ${r.tipo}`);e.dataset.migResource=key;resourceLabels.set(key,e);}seen.add(key);
    const p=new T.Vector3(x!+0.5,0.55,y!+0.5).project(camera);e.hidden=Math.abs(p.x)>1||Math.abs(p.y)>1;e.style.left=`${(p.x+1)*w/2}px`;e.style.top=`${(1-p.y)*h/2}px`;
   }
  }for(const [key,e]of resourceLabels)if(!seen.has(key)){e.remove();resourceLabels.delete(key);}resources.count=n;resources.instanceMatrix.needsUpdate=true;for(const part of treeParts){part.count=nt;part.instanceMatrix.needsUpdate=true;}
 }
 function placeLabel(v:Visual){if(!v.label)return;const p=v.obj.position.clone();p.y+=1.1;p.project(camera);v.label.hidden=!v.obj.visible||Math.abs(p.x)>1||Math.abs(p.y)>1;v.label.style.left=`${(p.x+1)*w/2}px`;v.label.style.top=`${(1-p.y)*h/2}px`;}
 function frame(now:number){const start=performance.now(),dt=previous?Math.min(now-previous,100):0;previous=now;const move=navegacao.avancar(dt);if(move.dx||move.dy){centro.gx+=move.dx/64;centro.gy+=move.dy/64;resetCamera();}
  projected.clear();rings.count=0;let shadowUnits=0;
  if(current){for(const [id,v]of units){const u=current.unidades.porId[id];if(!u)continue;const p=posicaoDaUnidade(current,u),a=memory.observar(id,current.tick,p),q=interpolarPosicao(a,p,relogio.alfa(),1),offset=deslocamentoDaUnidade(id,1,1);v.obj.position.set(q.gx+0.5+offset.x,0,q.gy+0.5+offset.y);v.obj.visible=!hidden.has(id);const path=u.fsmData.caminho?.[0];if(path)v.obj.rotation.y=Math.atan2(path.gx-u.gx,path.gy-u.gy);if(v.action){v.action.paused=!path;if(!path)v.action.time=0;}
    const screen=projetarTile(camera,{gx:v.obj.position.x-0.5,gy:v.obj.position.z-0.5},w,h);const onscreen=screen.x>-64&&screen.x<w+64&&screen.y>-64&&screen.y<h+64;
    v.animationMs+=relogio.pausado?0:dt;
    const distante=Math.hypot(q.gx-centro.gx,q.gy-centro.gy)>12;
    if(v.mixer&&deveAnimar(v.animationMs,onscreen,distante)){v.mixer.update(v.animationMs/1000);v.animationMs=0;}
    if(!onscreen)v.animationMs=0;
    const cast=v.obj.visible&&onscreen&&shadowUnits++<32;v.obj.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=cast;});
    if(v.label){v.label.textContent=legendaDaUnidade(u,cache.has(u.tipo));v.label.style.display=cache.has(u.tipo)&&!u.fsmData.carga&&!selecao.ids.includes(id)?'none':'';}
    if(v.obj.visible)projected.set(id,{x:v.obj.position.x*64,y:v.obj.position.z*64});
    if(v.obj.visible&&selecao.ids.includes(id)){dummy.position.set(v.obj.position.x,0.04,v.obj.position.z);dummy.scale.set(1,1,1);dummy.updateMatrix();rings.setMatrixAt(rings.count++,dummy.matrix);}placeLabel(v);
   }for(const v of buildings.values())placeLabel(v);
  }rings.instanceMatrix.needsUpdate=true;
  preview.visible=mouse!==null&&ferramenta.modo!=='nenhum';if(preview.visible&&mouse){let sx=1,sy=1,ok=true;if(ferramenta.predioAtivo){const def=gameData.predios.find(p=>p.id===ferramenta.predioAtivo);if(def){sx=def.tamanho[0]!;sy=def.tamanho[1]!;}if(current)ok=canPlace(current,ferramenta.predioAtivo,mouse.gx,mouse.gy).ok;}preview.scale.set(sx,0.08,sy);preview.position.set(mouse.gx+sx/2,0.05,mouse.gy+sy/2);(preview.material as T.MeshBasicMaterial).color.set(ok?0x88cc88:0xdd5555);}
  if(destinationUntil<now)marker.visible=false;
  renderer.info.reset();renderer.render(scene,camera);perf.calls=renderer.info.render.calls;perf.triangles=renderer.info.render.triangles;perf.frames++;perf.frameMs.push(performance.now()-start);if(perf.frameMs.length>1200)perf.frameMs.shift();
  const v=view();debug.camera={scrollX:v.x,scrollY:v.y,zoom};debug.selecaoMilitar=[...selecao.ids];requestAnimationFrame(frame);
 }requestAnimationFrame(frame);
 return {atualizar:update,reiniciarApresentacao(){for(const id of units.keys())memory.esquecer(id);},unidadesNoPonto(p:{x:number;y:number}){
  const screen=new T.Vector3(p.x/64,0,p.y/64).project(camera),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(screen.x,screen.y),camera);
  const roots=new Map([...units].filter(([,v])=>v.obj.visible).map(([id,v])=>[v.obj,id] as const)),ids:string[]=[];
  for(const hit of ray.intersectObjects([...roots.keys()],true)){let obj=hit.object;while(obj.parent&&!roots.has(obj))obj=obj.parent;const id=roots.get(obj);if(id&&!ids.includes(id))ids.push(id);}
  for(const [id] of [...projected].filter(([,q])=>Math.hypot(p.x-q.x,p.y-q.y)<24).sort((a,b)=>Math.hypot(p.x-a[1].x,p.y-a[1].y)-Math.hypot(p.x-b[1].x,p.y-b[1].y)))if(!ids.includes(id))ids.push(id);
  return ids;
 },unidadesNaCaixa(a:{x:number;y:number},b:{x:number;y:number}){return [...projected].filter(([,p])=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)).map(([id])=>id);},vistaDaCamera:view,centrarCameraEm(t:{gx:number;gy:number}){centro.gx=t.gx;centro.gy=t.gy;resetCamera();},marcarDestino(t:{gx:number;gy:number}){marker.position.set(t.gx+0.5,0.04,t.gy+0.5);marker.visible=true;destinationUntil=performance.now()+1000;},apagarDestino(){marker.visible=false;}};
}
