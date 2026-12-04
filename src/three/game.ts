/** Opt-in adapter. GameState is read-only; only the external Sessao advances it. */
import * as T from 'three';
import type { Ferramenta } from '../input/ferramenta';
import type { EntradaDoMapa } from '../input/colocar';
import type { Navegacao } from '../input/navegacao';
import type { SelecaoMilitar } from '../input/selecao-militar';
import type { GameState } from '../sim/state';
import { posicaoDaUnidade } from '../sim/selectors';
import { gameData } from '../sim/data';
import { configDoMapa as mapa, centroDaVilaInicial } from '../render/mapa';
import { deslocamentoDaUnidade } from '../render/grid';
import { criarMemoriaDePosicoes, interpolarPosicao } from '../render/interpolacao';
import { publicarEstadoDebug } from '../render/debug';
import type { RelogioVisivel } from '../render/debug';
import { proximoNivel } from '../render/zoom';
import { cameraDoGrid, pontoDoCanvas, projetarTile, vistaDoGrid } from './projecao';
import { mountCameraControls } from './camera/controls';
import { DEFAULT_ELEVATION } from './camera/yaw';
import { mountOrbit } from './camera/orbit';
import { fitOrbitShadow } from './camera/shadow';
import { mountSelectionBox, screenPoint, screenBox } from './camera/selection';
import './debug';
import { normalizarModelo } from './modelo';
import { deveAnimar, iniciarPoseParada } from './apresentacao';
import type { AssetProvider } from './assets/catalog';
import { RECOVERED_UNIT_FILES, RECOVERED_UNIT_CLIPS } from './assets/catalog';
import { M4_FILES, M4_NORMALIZED_UNITS, m4Clip, prepareM4Unit } from './assets/m4';
import { applyUnitVariant } from './assets/unit-variants';
import { createAssetLoader } from './assets/loader';
import { createRenderPerformance } from './performance';
import type { FrameContext, LayerFactory, RenderLayer } from './layers/contracts';
import { createRoadsFieldsLayer } from './layers/roads-fields';
import { createConstructionLayer } from './layers/construction';
import { createEconomyLayer } from './layers/economy';
import { createCargoLayer } from './layers/cargo';
import type { VisibilityMask } from './layers/visibility';
import { createFogLayer } from './layers/fog';
import { createTerrainLayer } from './layers/terrain';
import { createGroundCoverLayer } from './layers/ground-cover';
import { createRockRidgeLayer } from './layers/rock-ridge';
import { createShoal, shoalTime } from './layers/shoal';
import { realismEnabled, setupRealism, weatherBuilding, weatherBaked } from './realism';
import { configureRelief, conformTree, footprintHeight, heightAt } from './relief';
import { createVegetationLayer } from './layers/vegetation';
import { createWeatherLayer } from './layers/weather';
import { createCombatLayer } from './layers/combat';
import { createProjectilesLayer } from './layers/projectiles';
import { createDeathsLayer } from './layers/deaths';

// Procedural buildings made with img2threejs (D:/ferramentas/img2threejs-exemplos/predios); they override the Meshy lots.
const PROCEDURAL_FILES:Record<string,string>=Object.fromEntries(["sawmill", "farm", "wineyard", "fishermans", "mill", "bakery", "inn", "gold_mine", "coal_mine", "iron_mine", "watchtower", "reservoir", "weapons_workshop", "barracks", "marketplace", "swine_farm", "stables", "butchers", "schoolhouse", "tannery", "armory_workshop", "metallurgists", "iron_smithy", "weapon_smithy", "armor_smithy", "town_hall"].map(id=>[id,`lots/claude/${id}--procedural.glb`]));
// Caatinga species and the fish school, modelled from the Phaser vegetation sprites.
// Value = normalised size in tiles: height for plants, footprint width for the fish school.
const VEG_SIZE:Record<string,number>={veg_mandacaru:1.6,veg_xique_xique:1.3,veg_facheiro:1.8,veg_macambira:.55,veg_umbuzeiro:2.0,veg_cardume:.45};
// The juazeiro (tree), the woodcutter's house and the five species come from Meshy image-to-3d (smart topology ~5k tris, 2k texture) fed with the same sprites;
// the fish school stays procedural.
const VEG_FILES:Record<string,string>=Object.fromEntries(Object.keys(VEG_SIZE).map(id=>[id,id==='veg_cardume'?`lots/claude/${id}--procedural.glb`:`lots/meshy-veg/${id.slice(4)}.glb`]));
/** Per-type height overrides (tiles): the serf model is slender, so at the shared 0.85 it read
 * smaller than the stocky laborer beside it. */
const UNIT_HEIGHT:Readonly<Record<string,number>>={serf:1.0};
// Triangle budget per model, applied once on load (assets/simplify.ts). The Meshy vegetation (~5k each) is
// drawn by the thousand and the rigged units (8-31k) by the hundred: measured at 0.4-0.6 FPS on an integrated
// GPU before (40-verificacao/claude-igreja/perf-three.json). The procedural buildings are already light.
const VEG_TYPES=new Set(['tree','cover_xique',...Object.keys(VEG_SIZE)]);
const HEAVY_BUILDINGS=new Set(['woodcutters','quarry','church','storehouse']);
function triangleBudget(tipo:string):number|undefined{if(VEG_TYPES.has(tipo))return 700;if(HEAVY_BUILDINGS.has(tipo))return 6000;if(PROCEDURAL_FILES[tipo])return undefined;return 3000;}
const files:Record<string,string>={serf:'serf--10-meshy--serf-walk.glb',woodcutter:'woodcutter--walk.glb',woodcutters:'lots/meshy-veg/woodcutters.glb',stonemason:'stonemason--walk.glb',quarry:'lots/meshy-veg/quarry-d.glb',tree:'lots/meshy-veg/juazeiro.glb',cover_xique:'lots/meshy-veg/cover-xique-xique.glb',church:'lots/claude/church--igreja-colonial.glb',...M4_FILES,...RECOVERED_UNIT_FILES,storehouse:'lots/claude/storehouse--armazem-madeira.glb',...PROCEDURAL_FILES,...VEG_FILES};
interface Visual {obj:T.Object3D; source:T.Object3D|null; label:HTMLDivElement|null; mixer:T.AnimationMixer|null; action:T.AnimationAction|null; idle:T.AnimationAction|null; tipo:string; animationMs:number}
export function iniciarJogo(ferramenta:Ferramenta,entrada:EntradaDoMapa,relogio:RelogioVisivel,navegacao:Navegacao,selecao:SelecaoMilitar,aoCarregar?:(n:number)=>void,createLayers?:LayerFactory,selectedBuilding:()=>string|null=()=>null,visibility?:VisibilityMask){
 if(!visibility)throw new Error('Three renderer requires the explicit solo visibility mask');
 const mask:VisibilityMask=visibility;
 const pai=document.getElementById('jogo')!;
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.info.autoReset=false;renderer.setClearColor(0x191915);pai.append(renderer.domElement);renderer.domElement.style.display='block';
 const scene=new T.Scene(), centro={gx:centroDaVilaInicial.gx,gy:centroDaVilaInicial.gy};
 let yaw=0,elevation=DEFAULT_ELEVATION,orbitActive=false,zoom=mapa.zoom.inicial,w=1,h=1,camera=cameraDoGrid(w,h,centro,zoom);
 let realism:ReturnType<typeof setupRealism>|null=null;
 // Adaptive quality: every 120 drawn frames, if the median real frame interval is above 25 ms (under ~40 FPS),
 // drop the ambient-occlusion pass, the costliest one (measured on an integrated GPU: 57 FPS without the realism
 // passes against ~30 with them; 40-verificacao/claude-igreja/perf-three.json). It only ever turns AO off, and
 // keeps checking, because a scene can get heavier after the start. `?realismo` keeps it on.
 const forceAO=typeof location!=='undefined'&&new URLSearchParams(location.search).has('realismo');
 const intervals:number[]=[];let lastFrameAt=0,qualityDecided=false;
 function adaptQuality(now:number){if(qualityDecided||!realism)return;if(lastFrameAt>0&&now-lastFrameAt<1000)intervals.push(now-lastFrameAt);lastFrameAt=now;if(intervals.length<120)return;const sorted=[...intervals].sort((a,b)=>a-b);const median=sorted[sorted.length>>1]!;intervals.length=0;perf.qualidade={medianaMs:+median.toFixed(1),ao:realism.ao};if(median>25&&!forceAO){realism.setAO(false);perf.qualidade.ao=false;qualityDecided=true;}}
 const light=new T.DirectionalLight(0xffffff,3);light.position.set(centro.gx,30,centro.gy+16);light.target.position.set(centro.gx,0,centro.gy);scene.add(light,light.target);
 // Fill light: faces turned away from the south sun keep their colour instead of going black.
 const fill=new T.HemisphereLight(0xc8d4e0,0x6b5338,0.9);scene.add(fill);
 light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-20;light.shadow.camera.right=20;light.shadow.camera.top=20;light.shadow.camera.bottom=-20;light.shadow.camera.far=100;light.shadow.bias=-0.001;
 if(realismEnabled)realism=setupRealism(renderer,scene,light,fill,camera);
 const runtimePerf=createRenderPerformance({renderer,scene,light,maxCasters:32});
 const debug=publicarEstadoDebug(relogio);
 const perf:NonNullable<Window['__migRender']>=window.__migRender={calls:0,triangles:0,frames:0,frameMs:[] as number[],modelos:0,erros:[] as string[]};
 const areia=new T.MeshStandardMaterial({color:0xbcb29a,roughness:1}), box=new T.BoxGeometry(1,1,1);
 // MIG-004-INT: ground, resources and fog belong to the terrain/vegetation/fog layers (no legacy ground, no double dimming).
 const marker=new T.Mesh(new T.RingGeometry(0.28,0.4,32),new T.MeshBasicMaterial({color:0xeac66b,side:T.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);

 // Selection ring: owned by the combat layer only (legacy `rings` removed in MIG-004-INT).
 // Keep #jogo static, as in Phaser: positioning this later grid item paints
 // its canvas over the original help panel (which deliberately has z-index:auto).
 const labels=document.createElement('div');labels.style.cssText='position:fixed;pointer-events:none;overflow:hidden';pai.append(labels);
 // Grid items accept z-index without positioning: retain the original layout,
 // but keep help above the Three-only positioned label layer as well as canvas.
 const ajuda=document.getElementById('ajuda');if(ajuda)ajuda.style.zIndex='1';
 const units=new Map<string,Visual>(),buildings=new Map<string,Visual>(),memory=criarMemoriaDePosicoes();
 const layers=new Set<RenderLayer>();
 let current:GameState|null=null,mouse:{gx:number;gy:number}|null=null,previous=0,destinationUntil=0;
 let pointer:{clientX:number;clientY:number}|null=null,disposed=false,frameId=0;
 const selectionBox=mountSelectionBox(labels);
 const cameraControls=mountCameraControls((value,pitch)=>{yaw=value;elevation=pitch;resetCamera();if(!orbitActive)cancelPointer();});
 function screenUnits(){return [...units].filter(([id])=>mask.allows({kind:'unit',id})).map(([id,v])=>[id,screenPoint(camera,{x:v.obj.position.x*64,y:v.obj.position.z*64},w,h)] as const);}
 perf.cabeca=(id:string)=>{const v=units.get(id);if(!v||!mask.allows({kind:'unit',id}))return null;const p=v.obj.position.clone();p.y+=0.7;p.project(camera);const r=canvas.getBoundingClientRect();return{x:r.left+(p.x+1)*w/2,y:r.top+(1-p.y)*h/2};};
 function resetCamera(){
  // Limit the centre, not a yaw-dependent AABB inset: every map edge remains reachable.
  centro.gx=Math.max(0,Math.min(centro.gx,mapa.largura));centro.gy=Math.max(0,Math.min(centro.gy,mapa.altura));
  camera=cameraDoGrid(w,h,centro,zoom,yaw,elevation);light.position.set(centro.gx,30,centro.gy+16);light.target.position.set(centro.gx,0,centro.gy);fitOrbitShadow(light,camera,w,h,elevation);runtimePerf.invalidate();
 }
 function resize(){w=Math.max(1,pai.clientWidth);h=Math.max(1,pai.clientHeight);renderer.setSize(w,h);realism?.setSize(w,h);const r=renderer.domElement.getBoundingClientRect();labels.style.left=`${r.left}px`;labels.style.top=`${r.top}px`;labels.style.width=`${r.width}px`;labels.style.height=`${r.height}px`;cameraControls.position(r);resetCamera();}const observer=new ResizeObserver(resize);observer.observe(pai);resize();
 const canvas=renderer.domElement;
 perf.projetar=(t:{gx:number;gy:number})=>{const p=projetarTile(camera,t,w,h),r=canvas.getBoundingClientRect();return{x:p.x+r.left,y:p.y+r.top};};
 perf.centrar=(t:{gx:number;gy:number})=>{centro.gx=t.gx;centro.gy=t.gy;resetCamera();};
 let reliefTick=0;
 const r0=()=>canvas.getBoundingClientRect();
 function hit(e:{clientX:number;clientY:number}){const r=canvas.getBoundingClientRect();return pontoDoCanvas(camera,e.clientX-r.left,e.clientY-r.top,w,h);}
 function point(p:{gx:number;gy:number}){return {x:p.gx*mapa.tilePx,y:p.gy*mapa.tilePx};}
 function tile(p:{gx:number;gy:number}){return {gx:Math.floor(p.gx),gy:Math.floor(p.gy)};}
 let pan:{x:number;y:number}|null=null;
 const controller=new AbortController(),events={signal:controller.signal};
 function inside(p:{gx:number;gy:number}){return p.gx>=0&&p.gy>=0&&p.gx<mapa.largura&&p.gy<mapa.altura;}
 function cancelPointer(){pan=null;pointer=null;mouse=null;debug.tileSobMouse=null;entrada.aoSairDoMapa();}
 function refreshPointer(){if(orbitActive)return;if(!pointer){mouse=null;return;}const r=canvas.getBoundingClientRect();if(pointer.clientX<r.left||pointer.clientX>=r.right||pointer.clientY<r.top||pointer.clientY>=r.bottom){cancelPointer();return;}const p=hit(pointer);mouse=inside(p)&&!pan?tile(p):null;debug.tileSobMouse=mouse;}
 const orbit=mountOrbit(canvas,{signal:controller.signal,start(){cancelPointer();orbitActive=true;},move(dx,dy){cameraControls.setOrientation(yaw+dx,elevation+dy);},end(){orbitActive=false;cancelPointer();}});
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),events);
 canvas.addEventListener('pointerdown',e=>{if(orbitActive||e.button===1)return;pointer={clientX:e.clientX,clientY:e.clientY};const p=hit(e);if(navegacao.espacoApertado){pan={x:e.clientX,y:e.clientY};entrada.aoSairDoMapa();return;}if(!inside(p))return;if(e.button===2)entrada.aoClicarDireito(tile(p),point(p));else if(e.button===0)entrada.aoClicar(tile(p),point(p),e.shiftKey);},events);
 canvas.addEventListener('pointermove',e=>{if(orbitActive)return;pointer={clientX:e.clientX,clientY:e.clientY};const p=hit(e);if(pan){const before=pontoDoCanvas(camera,e.clientX-r0().left,e.clientY-r0().top,w,h,false);const r=canvas.getBoundingClientRect(),after=pontoDoCanvas(camera,pan.x-r.left,pan.y-r.top,w,h,false);centro.gx+=after.gx-before.gx;centro.gy+=after.gy-before.gy;pan={x:e.clientX,y:e.clientY};resetCamera();}else if(!inside(p))entrada.aoSairDoMapa();else if(e.buttons&1)entrada.aoArrastar(tile(p),point(p));refreshPointer();},events);
 canvas.addEventListener('pointerup',e=>{if(orbitActive||e.button===1)return;pointer={clientX:e.clientX,clientY:e.clientY};const p=hit(e);if(pan){pan=null;refreshPointer();return;}if(!inside(p)){cancelPointer();return;}if(e.button===2)entrada.aoSoltarDireito(point(p));else if(e.button===0)entrada.aoSoltar(tile(p),point(p));},events);
 canvas.addEventListener('pointerleave',()=>{if(!orbitActive)cancelPointer();},events);
 canvas.addEventListener('pointercancel',cancelPointer,events);
 window.addEventListener('blur',cancelPointer,events);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPointer();},events);
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(orbitActive)return;pointer={clientX:e.clientX,clientY:e.clientY};const a=hit(e);zoom=proximoNivel(mapa.zoom.niveis,zoom,e.deltaY<0?1:-1);resetCamera();const b=hit(e);centro.gx+=a.gx-b.gx;centro.gy+=a.gy-b.gy;resetCamera();refreshPointer();},{passive:false,...events});
 debug.fixarCamera=scroll=>{const v=view();centro.gx=((scroll.scrollX??v.x)+v.width/2)/64;centro.gy=((scroll.scrollY??v.y)+v.height/2)/64;resetCamera();};
 function view(){return vistaDoGrid(camera,w,h);}
 function label(text:string){const e=document.createElement('div');e.textContent=text;e.style.cssText='position:absolute;color:#fff0d0;background:#29261dd9;font:10px sans-serif;white-space:nowrap;transform:translate(-50%,-100%);padding:1px 3px';labels.append(e);return e;}
 function make(tipo:string,unit:boolean):Visual {
  const asset=assets.instantiate(tipo);let obj:T.Object3D,mixer:T.AnimationMixer|null=null,action:T.AnimationAction|null=null,idle:T.AnimationAction|null=null;
  if(asset){obj=asset.object;obj.traverse(o=>{if(o instanceof T.Light)o.removeFromParent();if(o instanceof T.Mesh){o.castShadow=unit;o.receiveShadow=true;}});
   obj=unit&&(M4_NORMALIZED_UNITS.has(tipo)||RECOVERED_UNIT_FILES[tipo])?prepareM4Unit(obj):normalizarModelo(obj,unit?(UNIT_HEIGHT[tipo]??0.85):2.6,unit);
   if(unit)applyUnitVariant(obj,tipo);
   // Meshy read the woodcutter's sprite with the ridge front-to-back; turn it so the ridge runs left-right as in the sprite.
   if(tipo==='woodcutters')obj.rotation.y=Math.PI/2;
   // ?realismo test: weathered PBR wood on the storehouse only.
   if(realismEnabled&&tipo==='storehouse')weatherBuilding(obj);if(realismEnabled&&tipo==='woodcutters')weatherBaked(obj);
   const clipFor=(role:'idle'|'walk')=>RECOVERED_UNIT_FILES[tipo]?asset.clips.find(c=>c.name===RECOVERED_UNIT_CLIPS[role]):m4Clip(tipo,asset.clips,role);
   if(unit&&asset.clips[0]){mixer=new T.AnimationMixer(obj);action=mixer.clipAction(clipFor('walk')??asset.clips[0]);iniciarPoseParada(mixer,action);const clip=clipFor('idle');if(clip){idle=mixer.clipAction(clip);action.stop();iniciarPoseParada(mixer,idle);}}
  }else{obj=new T.Group();const m=new T.Mesh(box,areia);m.scale.set(unit?0.35:1,unit?0.75:1,unit?0.35:1);m.position.y=m.scale.y/2;obj.add(m);}
  // Lifted whole by the relief (updateVisuals/frame), never bent by the relief vertex shader.
  obj.userData.rigidRelief=true;scene.add(obj);return {obj,source:asset?.object??null,label:label(asset?tipo:`sem asset 3D: ${tipo}`),mixer,action,idle,tipo,animationMs:0};
 }
 // MIG-007-I: shared cache (geometry/material/texture), skeleton per unit released on removal.
 const assets=createAssetLoader({files,baseUrl:import.meta.env.BASE_URL,onLoaded:()=>{perf.modelos++;},maxTriangles:triangleBudget});
 // The cache tracks the cloned source, while the mixer targets its outer game pivot.
 function remove(v:Visual){runtimePerf.releaseUnit(v.obj);v.label?.remove();if(v.mixer){v.mixer.stopAllAction();v.mixer.uncacheRoot(v.obj);}if(v.source)assets.release(v.source);v.obj.removeFromParent();}
 function registrarCamada(layer:RenderLayer){if(disposed)throw new Error('Renderer disposed');if(layers.has(layer))throw new Error('Layer already registered');layers.add(layer);layer.reset();if(current)layer.sync(null,current);return()=>{if(layers.delete(layer))layer.dispose();};}
 const layerRoots=['mig-terrain-ground','mig-ground-cover','mig-rock-ridge','solo-fog-overlay','roads-fields-indicators','construction-indicators','mig-economy','mig-cargo','mig-vegetation','mig-combat-feedback','mig-projectiles-feedback','mig-loss-markers','mig-weather'];
 perf.camadas=()=>scene.children.filter(root=>layerRoots.includes(root.name)).map(root=>{const objects:{name:string;visible:boolean;count:number|null;data:Record<string,unknown>}[]=[];root.traverse(obj=>objects.push({name:obj.name,visible:obj.visible,count:obj instanceof T.InstancedMesh?obj.count:null,data:{...obj.userData}}));return{name:root.name,objects};});
 const deps={scene,assets};
 // Vegetation reuses the SAME tree GLB and normalisation the legacy renderer used (1.8 tiles), only for standing trees.
 const vegetationAssets:AssetProvider={...assets,instantiate(tipo){const a=assets.instantiate(tipo);if(!a)return a;// Rock tiles are drawn as one continuous ridge by the rock-ridge layer; the per-tile instance stays empty.
  if(tipo==='rock'){assets.release(a.object);return{object:new T.Group(),clips:[]};}
  // Fish: a procedural circling shoal under the water replaces the flat cardume proxy.
  if(tipo==='veg_cardume'){assets.release(a.object);return{object:createShoal(),clips:[]};}if(tipo==='tree')return{object:normalizarModelo(a.object,1.8,true),clips:a.clips};const v=VEG_SIZE[tipo];return v?{object:normalizarModelo(a.object,v,tipo!=='veg_cardume'),clips:a.clips}:a;}};
 // M4 rock uses the current instanced layer (discovery/culling/dispose), never resurrects the legacy resource path.
 const treeKeys=new Proxy({} as Record<string,string>,{get:(_t,key)=>{if(typeof key!=='string')return undefined;if(key==='rock:-:presente')return 'rock';if(key.startsWith('fish:')&&key.split(':')[2]==='presente')return 'veg_cardume';if(!key.startsWith('tree:'))return undefined;const [,sp,stage]=key.split(':');if(stage==='toco')return undefined;const v=`veg_${(sp??'').replace(/-/g,'_')}`;return v in VEG_SIZE?v:'tree';}});
 configureRelief();
 const terrainLayer=createTerrainLayer(scene),fogLayer=createFogLayer(scene,mask);
 const vegetation=createVegetationLayer({scene,assets:vegetationAssets,assetTypes:treeKeys,vision:mask,labelRoot:labels,drawCrops:false});
 const combat=createCombatLayer(deps),projectiles=createProjectilesLayer(deps),deaths=createDeathsLayer(deps),weather=createWeatherLayer(scene);
 const warRoots=[combat.root,projectiles.root,deaths.root];
 Object.defineProperty(perf,'recursosVisiveis',{get:()=>vegetation.stats().drawn});
 Object.defineProperty(perf,'proxiesRecursos',{get:()=>vegetation.stats().proxies});
 // Diagnostic: rendered height (world units) of one unit per type, to compare model scales.
 perf.alturas=()=>{const out:Record<string,number>={};for(const v of units.values())if(!(v.tipo in out))out[v.tipo]=+new T.Box3().setFromObject(v.obj).getSize(new T.Vector3()).y.toFixed(3);return out;};
 perf.visao=()=>({side:mask.side,revision:mask.revision,ready:mask.ready});
 perf.descreverTile=(gx:number,gy:number)=>mask.discovered(gx,gy)?{terreno:terrainLayer.describeTile(gx,gy),recurso:vegetation.describe(gx,gy)}:null;
 // Diagnostic channel never publishes units the mask hides.
 perf.guerra=()=>{const c=combat.snapshot();return{combate:{...c,units:c.units.filter(u=>'id' in u&&typeof u.id==='string'&&mask.allows({kind:'unit',id:u.id}))},projeteis:projectiles.snapshot(),mortes:deaths.snapshot(),clima:weather.snapshot(),vegetacao:vegetation.stats()};};
 // Order: ground → fog → village (M2) → resources → war → extra → weather (global, unmasked, always last).
 for(const layer of [terrainLayer,createGroundCoverLayer(scene,assets),createRockRidgeLayer(scene,mask),fogLayer,createRoadsFieldsLayer(deps,{tool:ferramenta,entry:{trecho:()=>orbitActive?null:entrada.trecho()},hover:()=>mouse}),createConstructionLayer(deps,{tool:ferramenta,hover:()=>mouse,selectedBuilding}),createEconomyLayer(deps),createCargoLayer(deps),vegetation,combat,projectiles,deaths,...(createLayers?.(deps)??[]),weather])registrarCamada(layer);
 // Each animated type uses its OWN walk scene/clip; no cross-model retargeting.
 const ready=Promise.all(Object.keys(files).map(async tipo=>{try{await assets.load(tipo);}catch(e){perf.erros.push(`${tipo}: ${String(e)}`);}})).then(()=>{if(disposed)return;for(const v of units.values())remove(v);units.clear();for(const v of buildings.values())remove(v);buildings.clear();if(current){updateVisuals(current);vegetation.sync(null,current);}debug.pronto=true;aoCarregar?.(1);});
 ready.catch(e=>{console.error('MIG assets',e);});
 // ONE mask generation per notification, BEFORE entity visuals and every consumer layer.
 function update(s:GameState){if(disposed)return;runtimePerf.invalidate();const before=current;mask.sync(before,s);updateVisuals(s);for(const layer of layers)layer.sync(before,s);conformTree(scene);enforceWarMask();}
 // Mask is the authority for per-unit combat feedback (ring/arrow/HP caption), not only the tile test:
 // applied right after every sync AND after every draw, so no object is ever authorised beyond the mask.
 function enforceWarMask(){for(const root of warRoots)root.visible=mask.ready;for(const group of combat.root.children){const id:unknown=group.userData.id;if(typeof id==='string'&&!mask.allows({kind:'unit',id}))group.visible=false;}}
 function updateVisuals(s:GameState){
  current=s;
  debug.prediosRenderizados=0;debug.prediosDoEstado={};
  for(const [id,v]of buildings)if(!s.predios.porId[id]||s.predios.porId[id]!.tipo!==v.tipo){remove(v);buildings.delete(id);}
  // Building names stay off screen, like the units': only a building with no 3D model keeps its "sem asset 3D" tag.
 for(const id of s.predios.ordem){const p=s.predios.porId[id]!;let v=buildings.get(id);if(!v){v=make(p.tipo,false);buildings.set(id,v);}const def=gameData.predios.find(d=>d.id===p.tipo)!;v.obj.position.set(p.gx+def.tamanho[0]!/2,footprintHeight(p.gx,p.gy,def.tamanho[0]!,def.tamanho[1]!),p.gy+def.tamanho[1]!/2);v.obj.visible=mask.allows({kind:'building',id});if(v.label){const d=assets.has(p.tipo)?'none':'';if(v.label.style.display!==d)v.label.style.display=d;}if(!assets.has(p.tipo))v.obj.scale.set(def.tamanho[0]!,p.estado==='obra'?0.2:1,def.tamanho[1]!);else v.obj.scale.setScalar(p.estado==='obra'?0.35:1);if(v.obj.visible)debug.prediosRenderizados++;}
  for(const [id,v]of units)if(!s.unidades.porId[id]||s.unidades.porId[id]!.tipo!==v.tipo){remove(v);units.delete(id);memory.esquecer(id);}
  for(const id of s.unidades.ordem){const u=s.unidades.porId[id]!;if(!units.has(id))units.set(id,make(u.tipo,true));const p=posicaoDaUnidade(s,u);memory.observar(id,s.tick,p);}
 }
 function placeLabel(v:Visual){if(!v.label)return;const p=v.obj.position.clone();p.y+=1.1;p.project(camera);v.label.hidden=!v.obj.visible||Math.abs(p.x)>1||Math.abs(p.y)>1;v.label.style.left=`${(p.x+1)*w/2}px`;v.label.style.top=`${(1-p.y)*h/2}px`;}
 function frame(now:number){if(disposed)return;const start=performance.now(),dt=previous?Math.min(now-previous,100):0;previous=now;const move=navegacao.avancar(dt);if(!orbitActive&&(move.dx||move.dy)){const a=pontoDoCanvas(camera,w/2,h/2,w,h,false),b=pontoDoCanvas(camera,w/2+move.dx,h/2+move.dy,w,h,false);centro.gx+=b.gx-a.gx;centro.gy+=b.gy-a.gy;resetCamera();}refreshPointer();
  selectionBox.draw(camera,orbitActive?null:entrada.caixa(),w,h);runtimePerf.begin();
  // Layers create materials lazily (asset batches, labels): conform new ones to the relief now and then.
  if(++reliefTick%30===0)conformTree(scene);
  shoalTime.value=(now/1000)%3600;
  if(current){for(const [id,v]of units){const u=current.unidades.porId[id];if(!u)continue;const p=posicaoDaUnidade(current,u),a=memory.observar(id,current.tick,p),q=interpolarPosicao(a,p,relogio.alfa(),1),offset=deslocamentoDaUnidade(id,1,1);v.obj.position.set(q.gx+0.5+offset.x,heightAt(q.gx+0.5+offset.x,q.gy+0.5+offset.y),q.gy+0.5+offset.y);v.obj.visible=mask.allows({kind:'unit',id});const path=u.fsmData.caminho?.[0];if(path)v.obj.rotation.y=Math.atan2(path.gx-u.gx,path.gy-u.gy);if(v.action){if(v.idle){const active=path?v.action:v.idle,inactive=path?v.idle:v.action;inactive.stop();active.play();active.paused=!path;if(!path)active.time=0;}else{v.action.paused=!path;if(!path)v.action.time=0;}}
    const screen=projetarTile(camera,{gx:v.obj.position.x-0.5,gy:v.obj.position.z-0.5},w,h);const onscreen=screen.x>-64&&screen.x<w+64&&screen.y>-64&&screen.y<h+64;
    v.animationMs+=relogio.pausado?0:dt;
    const distante=Math.hypot(q.gx-centro.gx,q.gy-centro.gy)>12;
    if(v.mixer&&deveAnimar(v.animationMs,onscreen,distante)){v.mixer.update(v.animationMs/1000);v.animationMs=0;}
    if(!onscreen)v.animationMs=0;
    // Off screen: not drawn and its ~27-bone hierarchy not recomputed every frame (the scene-graph walk was the
    // top cost with 300 units). A unit that comes back on screen resumes at once.
    if(!onscreen)v.obj.visible=false;v.obj.matrixWorldAutoUpdate=onscreen;
    runtimePerf.setUnitCaster(id,v.obj,v.obj.visible&&onscreen);
    if(v.label){const temAsset=assets.has(u.tipo);if(!temAsset){const t=`sem asset 3D: ${u.tipo} · ${u.fsm}`;if(v.label.textContent!==t)v.label.textContent=t;}const d=temAsset?'none':'';if(v.label.style.display!==d)v.label.style.display=d;}
    placeLabel(v);
   }for(const v of buildings.values())placeLabel(v);
  }

  if(destinationUntil<now)marker.visible=false;
  if(current){const context:FrameContext={nowMs:now,deltaMs:dt,alpha:relogio.alfa(),camera,viewport:{width:w,height:h},selection:mask.filterUnits(selecao.ids),vision:mask};mask.draw(context);for(const layer of layers)layer.draw(context);}
  enforceWarMask();
  runtimePerf.beforeRender(camera);renderer.info.reset();if(realism)realism.render(scene,camera,now);else renderer.render(scene,camera);perf.calls=renderer.info.render.calls;perf.triangles=renderer.info.render.triangles;perf.frames++;perf.frameMs.push(performance.now()-start);if(perf.frameMs.length>1200)perf.frameMs.shift();adaptQuality(now);
  const v=view();debug.camera={scrollX:v.x,scrollY:v.y,zoom};debug.selecaoMilitar=[...selecao.ids];frameId=requestAnimationFrame(frame);
 }frameId=requestAnimationFrame(frame);
 function reiniciarApresentacao(){for(const id of units.keys())memory.esquecer(id);for(const v of units.values())remove(v);units.clear();for(const v of buildings.values())remove(v);buildings.clear();selectionBox.draw(camera,null,w,h);marker.visible=false;destinationUntil=0;orbit.cancel();cancelPointer();current=null;mask.reset();for(const layer of layers)layer.reset();runtimePerf.invalidate();}
 function dispose(){if(disposed)return;disposed=true;realism?.dispose();cancelAnimationFrame(frameId);controller.abort();observer.disconnect();reiniciarApresentacao();for(const layer of layers)layer.dispose();layers.clear();mask.dispose();box.dispose();areia.dispose();marker.geometry.dispose();marker.material.dispose();runtimePerf.dispose();assets.dispose();renderer.dispose();cameraControls.dispose();selectionBox.dispose();labels.remove();canvas.remove();}
 return {atualizar:update,reiniciarApresentacao,registrarCamada,dispose,resetarOrientacao(){orbit.cancel();cameraControls.reset();},unidadesNoPonto(p:{x:number;y:number}){
  const screen=new T.Vector3(p.x/64,0,p.y/64).project(camera),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(screen.x,screen.y),camera);
  const roots=new Map([...units].filter(([,v])=>v.obj.visible).map(([id,v])=>[v.obj,id] as const)),ids:string[]=[];
  for(const hit of ray.intersectObjects([...roots.keys()],true)){let obj=hit.object;while(obj.parent&&!roots.has(obj))obj=obj.parent;const id=roots.get(obj);if(id&&!ids.includes(id))ids.push(id);}
  const cursor=screenPoint(camera,p,w,h);
  const distance=(q:{x:number;y:number})=>Math.hypot(cursor.x-q.x,cursor.y-q.y);
  for(const [id] of screenUnits().filter(([,q])=>distance(q)<24*zoom).sort((a,b)=>distance(a[1])-distance(b[1])))if(!ids.includes(id))ids.push(id);
  // Authorise at query time: Object3D.visible is not the mask's authority and may predate the last sync.
  return mask.filterUnits(ids);
 },unidadesNaCaixa(a:{x:number;y:number},b:{x:number;y:number}){const r=screenBox(camera,a,b,w,h);return mask.filterUnits(screenUnits().filter(([,p])=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height).map(([id])=>id));},vistaDaCamera:view,centrarCameraEm(t:{gx:number;gy:number}){centro.gx=t.gx;centro.gy=t.gy;resetCamera();},marcarDestino(t:{gx:number;gy:number}){marker.position.set(t.gx+0.5,0.04,t.gy+0.5);marker.visible=true;destinationUntil=performance.now()+1000;},apagarDestino(){marker.visible=false;}};
}
