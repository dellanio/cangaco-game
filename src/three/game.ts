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
import type { AssetProvider } from './assets/catalog';
import type { FrameContext, LayerFactory, RenderLayer } from './layers/contracts';

const files:Record<string,string>={serf:'serf--10-meshy--serf-walk.glb',woodcutter:'woodcutter--walk.glb',stonemason:'stonemason--walk.glb',woodcutters:'woodcutters--model-original.glb',quarry:'quarry--model-original.glb',tree:'arvore-otimizada--arvore-lod-16k.glb'};
interface Visual {obj:T.Object3D; label:HTMLDivElement|null; mixer:T.AnimationMixer|null; action:T.AnimationAction|null; tipo:string; animationMs:number}
export function iniciarJogo(ferramenta:Ferramenta,entrada:EntradaDoMapa,relogio:RelogioVisivel,navegacao:Navegacao,selecao:SelecaoMilitar,aoCarregar?:(n:number)=>void,createLayers?:LayerFactory){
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
 const layers=new Set<RenderLayer>();
 let current:GameState|null=null,hidden=new Set<string>(),mouse:{gx:number;gy:number}|null=null,previous=0,destinationUntil=0;
 let pointer:{clientX:number;clientY:number}|null=null,disposed=false,frameId=0;
 const projected=new Map<string,{x:number;y:number}>(),resourceLabels=new Map<string,HTMLDivElement>();
 Object.defineProperty(perf,'recursosVisiveis',{get:()=>resources.count+(treeParts[0]?.count??0)});
 Object.defineProperty(perf,'proxiesRecursos',{get:()=>resources.count});
 perf.cabeca=(id:string)=>{const v=units.get(id);if(!v)return null;const p=v.obj.position.clone();p.y+=0.7;p.project(camera);const r=canvas.getBoundingClientRect();return{x:r.left+(p.x+1)*w/2,y:r.top+(1-p.y)*h/2};};
 function resetCamera(){camera=cameraDoGrid(w,h,centro,zoom);const v=view();const halfX=v.width/128,halfY=v.height/128;centro.gx=Math.max(Math.min(halfX,mapa.largura/2),Math.min(centro.gx,Math.max(mapa.largura-halfX,mapa.largura/2)));centro.gy=Math.max(Math.min(halfY,mapa.altura/2),Math.min(centro.gy,Math.max(mapa.altura-halfY,mapa.altura/2)));camera=cameraDoGrid(w,h,centro,zoom);light.position.set(centro.gx,30,centro.gy+16);light.target.position.set(centro.gx,0,centro.gy);if(current)refreshResources(current);}
 function resize(){w=Math.max(1,pai.clientWidth);h=Math.max(1,pai.clientHeight);renderer.setSize(w,h);const r=renderer.domElement.getBoundingClientRect();labels.style.left=`${r.left}px`;labels.style.top=`${r.top}px`;labels.style.width=`${r.width}px`;labels.style.height=`${r.height}px`;resetCamera();}const observer=new ResizeObserver(resize);observer.observe(pai);resize();
 const canvas=renderer.domElement;
 perf.projetar=(t:{gx:number;gy:number})=>{const p=projetarTile(camera,t,w,h),r=canvas.getBoundingClientRect();return{x:p.x+r.left,y:p.y+r.top};};
 perf.centrar=(t:{gx:number;gy:number})=>{centro.gx=t.gx;centro.gy=t.gy;resetCamera();};
 function hit(e:{clientX:number;clientY:number}){const r=canvas.getBoundingClientRect();return pontoDoCanvas(camera,e.clientX-r.left,e.clientY-r.top,w,h);}
 function point(p:{gx:number;gy:number}){return {x:p.gx*mapa.tilePx,y:p.gy*mapa.tilePx};}
 function tile(p:{gx:number;gy:number}){return {gx:Math.floor(p.gx),gy:Math.floor(p.gy)};}
 let pan:{x:number;y:number}|null=null;
 const controller=new AbortController(),events={signal:controller.signal};
 function inside(p:{gx:number;gy:number}){return p.gx>=0&&p.gy>=0&&p.gx<mapa.largura&&p.gy<mapa.altura;}
 function cancelPointer(){pan=null;pointer=null;mouse=null;debug.tileSobMouse=null;entrada.aoSairDoMapa();}
 function refreshPointer(){if(!pointer){mouse=null;return;}const r=canvas.getBoundingClientRect();if(pointer.clientX<r.left||pointer.clientX>=r.right||pointer.clientY<r.top||pointer.clientY>=r.bottom){cancelPointer();return;}const p=hit(pointer);mouse=inside(p)&&!pan?tile(p):null;debug.tileSobMouse=mouse;}
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),events);
 canvas.addEventListener('pointerdown',e=>{pointer={clientX:e.clientX,clientY:e.clientY};const p=hit(e);if(navegacao.espacoApertado||e.button===1){pan={x:e.clientX,y:e.clientY};entrada.aoSairDoMapa();return;}if(!inside(p))return;if(e.button===2)entrada.aoClicarDireito(tile(p),point(p));else if(e.button===0)entrada.aoClicar(tile(p),point(p),e.shiftKey);},events);
 canvas.addEventListener('pointermove',e=>{pointer={clientX:e.clientX,clientY:e.clientY};const p=hit(e);if(pan){const before=hit(e);const r=canvas.getBoundingClientRect(),after=pontoDoCanvas(camera,pan.x-r.left,pan.y-r.top,w,h);centro.gx+=after.gx-before.gx;centro.gy+=after.gy-before.gy;pan={x:e.clientX,y:e.clientY};resetCamera();}else if(!inside(p))entrada.aoSairDoMapa();else if(e.buttons&1)entrada.aoArrastar(tile(p),point(p));refreshPointer();},events);
 canvas.addEventListener('pointerup',e=>{pointer={clientX:e.clientX,clientY:e.clientY};const p=hit(e);if(pan){pan=null;refreshPointer();return;}if(!inside(p)){cancelPointer();return;}if(e.button===2)entrada.aoSoltarDireito(point(p));else if(e.button===0)entrada.aoSoltar(tile(p),point(p));},events);
 canvas.addEventListener('pointerleave',cancelPointer,events);
 canvas.addEventListener('pointercancel',cancelPointer,events);
 window.addEventListener('blur',cancelPointer,events);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPointer();},events);
 canvas.addEventListener('wheel',e=>{e.preventDefault();pointer={clientX:e.clientX,clientY:e.clientY};const a=hit(e);zoom=proximoNivel(mapa.zoom.niveis,zoom,e.deltaY<0?1:-1);resetCamera();const b=hit(e);centro.gx+=a.gx-b.gx;centro.gy+=a.gy-b.gy;resetCamera();refreshPointer();},{passive:false,...events});
 debug.fixarCamera=scroll=>{const v=view();centro.gx=((scroll.scrollX??v.x)+v.width/2)/64;centro.gy=((scroll.scrollY??v.y)+v.height/2)/64;resetCamera();};
 function view(){const a=pontoDoCanvas(camera,0,0,w,h),b=pontoDoCanvas(camera,w,h,w,h);return {x:a.gx*64,y:a.gy*64,width:(b.gx-a.gx)*64,height:(b.gy-a.gy)*64};}
 function label(text:string){const e=document.createElement('div');e.textContent=text;e.style.cssText='position:absolute;color:#fff0d0;background:#29261dd9;font:10px sans-serif;white-space:nowrap;transform:translate(-50%,-100%);padding:1px 3px';labels.append(e);return e;}
 function make(tipo:string,unit:boolean):Visual {
  const asset=assets.instantiate(tipo);let obj:T.Object3D,mixer:T.AnimationMixer|null=null,action:T.AnimationAction|null=null;
  if(asset){obj=asset.object;obj.traverse(o=>{if(o instanceof T.Light)o.removeFromParent();if(o instanceof T.Mesh){o.castShadow=unit;o.receiveShadow=true;}});
   obj=normalizarModelo(obj,unit?0.85:2.6,unit);
   if(unit&&asset.clips[0]){mixer=new T.AnimationMixer(obj);action=mixer.clipAction(asset.clips[0]);iniciarPoseParada(mixer,action);}
  }else{obj=new T.Group();const m=new T.Mesh(box,areia);m.scale.set(unit?0.35:1,unit?0.75:1,unit?0.35:1);m.position.y=m.scale.y/2;obj.add(m);}
  scene.add(obj);return {obj,label:label(asset?tipo:`sem asset 3D: ${tipo}`),mixer,action,tipo,animationMs:0};
 }
 function remove(v:Visual){scene.remove(v.obj);v.label?.remove();v.mixer?.stopAllAction();v.mixer?.uncacheRoot(v.obj);}
 const loader=new GLTFLoader();
 const pending=new Map<string,Promise<void>>();
 function disposeAssets(){const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();for(const asset of cache.values())asset.scene.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);}}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();cache.clear();}
 const assets:AssetProvider={
  load(tipo){const existing=pending.get(tipo);if(existing)return existing;const file=files[tipo];if(!file)return Promise.reject(new Error(`Unknown visual asset: ${tipo}`));const promise=loader.loadAsync(`${import.meta.env.BASE_URL}meshy/${file}`).then(asset=>{cache.set(tipo,asset);if(disposed){disposeAssets();return;}perf.modelos++;});pending.set(tipo,promise);return promise;},
  has:tipo=>cache.has(tipo),
  instantiate(tipo){const asset=cache.get(tipo);return asset?{object:clone(asset.scene),clips:asset.animations}:null;},
  dispose:disposeAssets,
 };
 function registrarCamada(layer:RenderLayer){if(disposed)throw new Error('Renderer disposed');if(layers.has(layer))throw new Error('Layer already registered');layers.add(layer);layer.reset();if(current)layer.sync(null,current);return()=>{if(layers.delete(layer))layer.dispose();};}
 for(const layer of createLayers?.({scene,assets})??[])registrarCamada(layer);
 // Each animated type uses its OWN walk scene/clip; no cross-model retargeting.
 const ready=Promise.all(Object.keys(files).map(async tipo=>{try{await assets.load(tipo);}catch(e){perf.erros.push(`${tipo}: ${String(e)}`);}})).then(()=>{if(disposed)return;const treeAsset=cache.get('tree');if(treeAsset){const tree=normalizarModelo(clone(treeAsset.scene),1.8,true);tree.updateMatrixWorld(true);tree.traverse(o=>{if(o instanceof T.Mesh){const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);const part=new T.InstancedMesh(geo,o.material,16384);part.count=0;scene.add(part);treeParts.push(part);}});}for(const v of units.values())remove(v);units.clear();for(const v of buildings.values())remove(v);buildings.clear();if(current)updateVisuals(current);debug.pronto=true;aoCarregar?.(1);});
 ready.catch(e=>{console.error('MIG assets',e);});
 function update(s:GameState){if(disposed)return;const before=current;updateVisuals(s);for(const layer of layers)layer.sync(before,s);}
 function updateVisuals(s:GameState){
  current=s;hidden=new Set(inimigosForaDaVista(s));const hideB=prediosInimigosForaDaVista(s),vision=visaoDe(s);
  debug.prediosRenderizados=0;debug.prediosDoEstado={};
  for(let y=0;y<mapa.altura;y++)for(let x=0;x<mapa.largura;x++){const i=y*mapa.largura+x; color.set(terreno.cores[terreno.codigos[i]??0]??'#887755');if(!ehDescoberto(s,0,x,y))color.multiplyScalar(0.08);else if(!ehVisivel(vision,x,y))color.multiplyScalar(0.4);ground.setColorAt(i,color);}if(ground.instanceColor)ground.instanceColor.needsUpdate=true;
  let n=0;for(const [key]of Object.entries(s.estradas)){const [x,y]=key.split(',').map(Number);dummy.position.set(x!+0.5,0.025,y!+0.5);dummy.scale.set(0.8,0.04,0.8);dummy.updateMatrix();roads.setMatrixAt(n++,dummy.matrix);}roads.count=n;roads.instanceMatrix.needsUpdate=true;
  refreshResources(s);
  for(const [id,v]of buildings)if(!s.predios.porId[id]||s.predios.porId[id]!.tipo!==v.tipo){remove(v);buildings.delete(id);}
  for(const id of s.predios.ordem){const p=s.predios.porId[id]!;let v=buildings.get(id);if(!v){v=make(p.tipo,false);buildings.set(id,v);}const def=gameData.predios.find(d=>d.id===p.tipo)!;v.obj.position.set(p.gx+def.tamanho[0]!/2,0,p.gy+def.tamanho[1]!/2);v.obj.visible=!hideB.has(id);if(!cache.has(p.tipo))v.obj.scale.set(def.tamanho[0]!,p.estado==='obra'?0.2:1,def.tamanho[1]!);else v.obj.scale.setScalar(p.estado==='obra'?0.35:1);if(v.obj.visible)debug.prediosRenderizados++;}
  for(const [id,v]of units)if(!s.unidades.porId[id]||s.unidades.porId[id]!.tipo!==v.tipo){remove(v);units.delete(id);memory.esquecer(id);}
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
 function frame(now:number){if(disposed)return;const start=performance.now(),dt=previous?Math.min(now-previous,100):0;previous=now;const move=navegacao.avancar(dt);if(move.dx||move.dy){centro.gx+=move.dx/(64*zoom);centro.gy+=move.dy/(64*zoom);resetCamera();}refreshPointer();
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
  if(current){const state=current,vision=visaoDe(state);const context:FrameContext={nowMs:now,deltaMs:dt,alpha:relogio.alfa(),camera,viewport:{width:w,height:h},selection:[...selecao.ids],vision:{side:vision.lado,visible:(gx,gy)=>ehVisivel(vision,gx,gy),discovered:(gx,gy)=>ehDescoberto(state,vision.lado,gx,gy)}};for(const layer of layers)layer.draw(context);}
  renderer.info.reset();renderer.render(scene,camera);perf.calls=renderer.info.render.calls;perf.triangles=renderer.info.render.triangles;perf.frames++;perf.frameMs.push(performance.now()-start);if(perf.frameMs.length>1200)perf.frameMs.shift();
  const v=view();debug.camera={scrollX:v.x,scrollY:v.y,zoom};debug.selecaoMilitar=[...selecao.ids];frameId=requestAnimationFrame(frame);
 }frameId=requestAnimationFrame(frame);
 function reiniciarApresentacao(){for(const id of units.keys())memory.esquecer(id);for(const v of units.values())remove(v);units.clear();for(const v of buildings.values())remove(v);buildings.clear();projected.clear();hidden.clear();for(const e of resourceLabels.values())e.remove();resourceLabels.clear();roads.count=resources.count=fields.count=rings.count=0;for(const part of treeParts)part.count=0;marker.visible=preview.visible=false;destinationUntil=0;cancelPointer();current=null;for(const layer of layers)layer.reset();}
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frameId);controller.abort();observer.disconnect();reiniciarApresentacao();for(const layer of layers)layer.dispose();layers.clear();for(const part of treeParts){part.dispose();part.geometry.dispose();}ground.dispose();roads.dispose();resources.dispose();fields.dispose();rings.dispose();box.dispose();plano.dispose();ground.material.dispose();areia.dispose();fields.material.dispose();marker.geometry.dispose();marker.material.dispose();preview.material.dispose();rings.geometry.dispose();rings.material.dispose();assets.dispose();renderer.dispose();labels.remove();canvas.remove();}
 return {atualizar:update,reiniciarApresentacao,registrarCamada,dispose,unidadesNoPonto(p:{x:number;y:number}){
  const screen=new T.Vector3(p.x/64,0,p.y/64).project(camera),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(screen.x,screen.y),camera);
  const roots=new Map([...units].filter(([,v])=>v.obj.visible).map(([id,v])=>[v.obj,id] as const)),ids:string[]=[];
  for(const hit of ray.intersectObjects([...roots.keys()],true)){let obj=hit.object;while(obj.parent&&!roots.has(obj))obj=obj.parent;const id=roots.get(obj);if(id&&!ids.includes(id))ids.push(id);}
  for(const [id] of [...projected].filter(([,q])=>Math.hypot(p.x-q.x,p.y-q.y)<24).sort((a,b)=>Math.hypot(p.x-a[1].x,p.y-a[1].y)-Math.hypot(p.x-b[1].x,p.y-b[1].y)))if(!ids.includes(id))ids.push(id);
  return ids;
 },unidadesNaCaixa(a:{x:number;y:number},b:{x:number;y:number}){return [...projected].filter(([,p])=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)).map(([id])=>id);},vistaDaCamera:view,centrarCameraEm(t:{gx:number;gy:number}){centro.gx=t.gx;centro.gy=t.gy;resetCamera();},marcarDestino(t:{gx:number;gy:number}){marker.position.set(t.gx+0.5,0.04,t.gy+0.5);marker.visible=true;destinationUntil=performance.now()+1000;},apagarDestino(){marker.visible=false;}};
}
