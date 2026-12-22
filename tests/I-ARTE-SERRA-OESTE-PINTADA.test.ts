import { describe, expect, it } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import cfg from '../data/serra-oeste-pintada-piloto.json';
import manifest from '../assets/depuracao/pintados/serra-oeste-manifesto.json';
import { configDoMapa, terrenoDeRender, rendimentosDasFontes } from '../src/render/mapa';
import { geometriaDaSerraOesteValida, texturasAdicionaisDaSerraOeste, texturasDaSerraOesteCompletas, tileDaSerraOeste, veiosDaSerraOeste, MemoriaDaSerraOeste, fonteAntigaSubstituidaPelaSerra } from '../src/render/serra-oeste-pintada';
import { texturasDaSerraOeste } from '../src/render/serra-oeste-pintada-piloto';
import { createInitialState } from '../src/sim/state';
import type { GameState } from '../src/sim/state';
import { gameData } from '../src/sim/data';
import { registrarTipoConstruido } from '../src/sim/desbloqueio';
import { canPlace } from '../src/sim/placement';
import { tilesDaPorta } from '../src/sim/estradas';
import { comProdutorOcupado, ligarPorRua } from './helpers/producao-cenario';
import { step } from '../src/sim/tick';
import { salvar } from '../src/sim/save';
import { estadoDaFonte } from '../src/render/fontes-naturais';
const hash = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const image = (p: string) => decodePng(readFileSync('assets/' + p));
function measure(p: string) { const png = image(p); let x0=png.width,y0=png.height,x1=-1,y1=-1,border=0,area=0; for(let y=0;y<png.height;y++)for(let x=0;x<png.width;x++){const a=png.data[(y*png.width+x)*4+3]!;if(x===0||y===0||x===png.width-1||y===png.height-1)border=Math.max(border,a);if(a>=128){area++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}return{png,x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,border,area} }
const resources = (q: number) => Object.fromEntries(cfg.positions.map(p=>[`${p.gx},${p.gy}`,{tipo:p.type,quantidade:q}]));
const yields = {iron_ore:30,gold_ore:30};
// K-TERRENO-MUNDO-DESLOCADO: o tile conta do canto noroeste da serra, que anda com o mapa
const canto = {gx:Math.min(...cfg.tiles.map(t=>t.gx)),gy:Math.min(...cfg.tiles.map(t=>t.gy))};
const naSerra = (dx: number, dy: number) => `${canto.gx+dx},${canto.gy+dy}`;
describe('I-ARTE-SERRA-OESTE-PINTADA — fontes e composicao regional',()=>{
 itFontes('mede sete fontes/derivados/masters e preserva manifesto normal',()=>{
  expect(cfg.images).toHaveLength(7);expect(manifest.assets).toHaveLength(3);
  expect(hash('assets/manifest.json')).toBe(cfg.normalManifestSha256);
  for(const e of manifest.assets){expect(e.tipo).toBe('interface');for(const k of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(e).toHaveProperty(k)}
  expect(manifest.assets[0]!.footprint).toEqual([6,7]);expect(manifest.assets[0]!.anchor).toEqual([.5,1120/1152]);
  for(const s of cfg.images){expect(hash('assets/'+s.file)).toBe(s.sha256);expect(hash('assets/'+s.source)).toBe(s.sha256Source);expect(hash('assets/'+s.master)).toBe(s.sha256Master);expect(s.attempt).toBeLessThanOrEqual(2);expect(s.generation).toMatch(/^exec-/);const original=measure(s.source);expect(original.x0).toBeGreaterThanOrEqual(2);expect(original.y0).toBeGreaterThanOrEqual(2);expect(original.x1).toBeLessThan(original.png.width-2);expect(original.y1).toBeLessThan(original.png.height-2);
   for(const[file,f]of[[s.file,1],[s.master,2]]as const){const b=measure(file);expect([b.png.width,b.png.height]).toEqual([s.width*f,s.height*f]);expect(b.y1).toBe(s.foot*f);expect(b.w).toBeLessThanOrEqual(s.maxWidth*f);expect(b.h).toBeGreaterThanOrEqual(s.minHeight*f);expect(b.h).toBeLessThanOrEqual(s.maxHeight*f);expect(b.border).toBe(0);if(s.key==='serra-oeste:corpo')expect(b.w).toBe(s.maxWidth*f)}
  }
  for(const type of['iron_ore','gold_ore']){const areas=['presente','reduzido','remanescente'].map(f=>measure(cfg.images.find(i=>i.key===`serra-oeste:${type}:${f}`)!.file).area);expect(areas[1]).toBeLessThan(areas[0]!);expect(areas[2]).toBeLessThan(areas[1]!)}
 });
 it('os39tiles coincidem com o componente real e outros mapas conservam fallback',()=>{
  expect(cfg.tiles).toHaveLength(39);expect(new Set(cfg.tiles.map(t=>`${t.gx},${t.gy}`)).size).toBe(39);expect(geometriaDaSerraOesteValida(configDoMapa.idDoMapa,terrenoDeRender)).toBe(true);
  expect(geometriaDaSerraOesteValida('outra-fase',terrenoDeRender)).toBe(false);expect(tileDaSerraOeste(naSerra(6,3))).toBe(false);expect(tileDaSerraOeste(naSerra(5,3))).toBe(true);
  const codes=new Uint8Array(terrenoDeRender.codigos);codes[canto.gy*terrenoDeRender.largura+canto.gx]=terrenoDeRender.tipos.indexOf('agua');expect(geometriaDaSerraOesteValida(configDoMapa.idDoMapa,{...terrenoDeRender,codigos:codes})).toBe(false);
 });
 it('a mesma cobertura retira montinhos e marcadores esgotados apenas dos quatro veios',()=>{for(const p of cfg.positions){const k=`${p.gx},${p.gy}`;expect(fonteAntigaSubstituidaPelaSerra(k,p.type,true)).toBe(true);expect(fonteAntigaSubstituidaPelaSerra(k,undefined,true)).toBe(true);expect(fonteAntigaSubstituidaPelaSerra(k,p.type,false)).toBe(false);expect(fonteAntigaSubstituidaPelaSerra(k,'coal',true)).toBe(false)}expect(fonteAntigaSubstituidaPelaSerra(naSerra(6,3),'iron_ore',true)).toBe(false)});
 it('loader exige exatamente as sete texturas antes de suprimir o caminho anterior',()=>{
  expect(Object.keys(texturasDaSerraOeste).sort()).toEqual(cfg.images.map(i=>i.key).sort());expect(texturasAdicionaisDaSerraOeste({})).toEqual([]);expect(texturasAdicionaisDaSerraOeste({...texturasDaSerraOeste,invasora:'fora'})).toHaveLength(7);expect(texturasDaSerraOesteCompletas(texturasDaSerraOeste,()=>true)).toBe(true);
  for(const s of cfg.images){expect(texturasDaSerraOesteCompletas(texturasDaSerraOeste,k=>k!==s.key)).toBe(false);const urls={...texturasDaSerraOeste};delete urls[s.key];expect(texturasDaSerraOesteCompletas(urls,()=>true)).toBe(false)}
 });
 it('as seis fases mantem apoio integral na base e veios separados sem cruzar especies',()=>{
  const base=image(cfg.images[0]!.file),sets: Set<string>[]=[];
  for(const p of cfg.positions){const occupied=new Set<string>();for(const s of cfg.images.filter(i=>i.key.startsWith(`serra-oeste:${p.type}:`))){const v=image(s.file);for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++)if(v.data[(y*v.width+x)*4+3]!>=128){const xx=p.pixelX+x-64,yy=p.pixelY+y-112;expect(base.data[(yy*base.width+xx)*4+3]).toBeGreaterThanOrEqual(128);occupied.add(`${xx},${yy}`)}}for(const other of sets)for(const k of occupied){const[x,y]=k.split(',').map(Number);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)expect(other.has(`${x!+dx},${y!+dy}`)).toBe(false)}sets.push(occupied)}
 }, 20_000); // timeout so contra travar (CLAUDE.md §8): decodifica PNG pixel a pixel, ~3 s sozinho, estourava 5 s sob a suite
});
describe('I-ARTE-SERRA-OESTE-PINTADA — fases locais e custo deterministico',()=>{
 it.each([[30,'presente'],[15,'reduzido'],[5,'remanescente']]as const)('quantidade %s usa %s sem alterar recursos',(q,fase)=>{const r=resources(q),before=JSON.stringify(r),a=veiosDaSerraOeste(r,yields);expect(a).toHaveLength(4);expect(a.every(v=>v.fase===fase)).toBe(true);expect(veiosDaSerraOeste(r,yields)).toEqual(a);expect(JSON.stringify(r)).toBe(before)});
 it('zero e ausencia retiram somente veios, nao a formacao permanente',()=>{const r=resources(30);r[naSerra(5,5)]!.quantidade=0;expect(veiosDaSerraOeste(r,yields).map(v=>v.tile)).toEqual([naSerra(5,3),naSerra(5,4),naSerra(5,6)]);expect(veiosDaSerraOeste(resources(0),yields)).toEqual([]);expect(tileDaSerraOeste(naSerra(5,5))).toBe(true);expect(geometriaDaSerraOesteValida(configDoMapa.idDoMapa,terrenoDeRender)).toBe(true);expect(veiosDaSerraOeste({},yields)).toEqual([])});
 it('misturas nao afetam outros veios e recurso de outro tipo nao e pintado',()=>{const r=resources(30);r[naSerra(5,3)]!.quantidade=5;r[naSerra(5,6)]!.quantidade=15;r[naSerra(5,5)]!.tipo='coal';expect(veiosDaSerraOeste(r,yields).map(v=>[v.tile,v.fase])).toEqual([[naSerra(5,3),'remanescente'],[naSerra(5,4),'presente'],[naSerra(5,6),'reduzido']])});
 it('quadros repetidos nao leem; mesmo patamar nao recompoe; nova partida no mesmo tick e lida',()=>{const m=new MemoriaDaSerraOeste(),r=resources(30);expect(m.atualizar(r,0,yields)).toBe(true);expect(m.atualizar(r,0,yields)).toBe(false);expect(m.leituras).toBe(1);expect(m.recomposicoes).toBe(1);expect(m.atualizar(resources(29),1,yields)).toBe(false);expect(m.leituras).toBe(2);expect(m.recomposicoes).toBe(1);expect(m.atualizar(resources(15),1,yields)).toBe(true);expect(m.recomposicoes).toBe(2);expect(m.atualizar(resources(0),2,yields)).toBe(true);expect(m.veios).toEqual([])});
});
it('mina adjacente aceita pelo canPlace extrai o veio oeste pelo step e prepara evidencia',()=>{
 const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});let s=createInitialState(1,gameData);const def=gameData.predios.find(p=>p.id==='iron_mine')!;if(def.desbloqueadoPor)s=registrarTipoConstruido(s,def.desbloqueadoPor);
 const candidates=cfg.positions.filter(p=>p.type==='iron_ore').map(p=>({gx:p.gx+1,gy:p.gy})),position=candidates.find(p=>canPlace(s,'iron_mine',p.gx,p.gy,gameData).ok);expect(position).toBeDefined();if(!position)throw Error('Sem posicao adjacente aceita pela sim');
 s=comProdutorOcupado(s,{tipo:'iron_mine',id:'mina-oeste',unidade:'mineiro-oeste',...position},gameData);const armazem=Object.values(s.predios.porId).find(p=>p.tipo==='storehouse');if(!armazem)throw Error('Fixture sem armazem');s={...s,estradas:{...s.estradas,...Object.fromEntries(tilesDaPorta(armazem,gameData).map(t=>[`${t.gx},${t.gy}`,true as const]))}};s=ligarPorRua(s,'mina-oeste',gameData);const initial=s;
 const write=(name:string,state:GameState)=>writeFileSync(`${dir}/serra-oeste-${name}.save.txt`,salvar(state));write('presente',initial);
 const initialQuantities=new Map(cfg.positions.filter(p=>p.type==='iron_ore').map(p=>{const k=`${p.gx},${p.gy}`;return[k,initial.recursos[k]!.quantidade]}));let target:string|undefined;const milestones:{fase:string;tick:number;quantidade:number}[]=[];const recorded=new Set<string>();
 for(let t=0;t<6000;t++){s=step(s,[],gameData);if(!target)target=[...initialQuantities].find(([k,q])=>(s.recursos[k]?.quantidade??0)<q)?.[0];if(!target)continue;const q=s.recursos[target]?.quantidade??0,fase=estadoDaFonte(q,rendimentosDasFontes.iron_ore!)??'esgotado';if(fase!=='presente'&&!recorded.has(fase)){recorded.add(fase);milestones.push({fase,tick:s.tick,quantidade:q});write(fase,s)}if(fase==='esgotado')break}
 expect(target).toBeDefined();expect(recorded.has('reduzido')).toBe(true);expect(recorded.has('remanescente')).toBe(true);expect(recorded.has('esgotado')).toBe(true);
 const fixture={position,target,milestones,initialTick:initial.tick};writeFileSync(`${dir}/serra-oeste-fixture.json`,JSON.stringify(fixture,null,2));
 // Controles visuais artificiais, explicitamente separados da extracao real acima.
 for(const mode of['mistura','ouro-zero','ferro-zero','todos-zero','ouro-reduzido','ouro-remanescente']){const r={...initial.recursos};for(const[p,index]of cfg.positions.map((p,i)=>[p,i]as const)){const k=`${p.gx},${p.gy}`,old=r[k];if(!old)throw Error('Recurso real ausente');const zero=mode==='todos-zero'||mode==='ouro-zero'&&p.type==='gold_ore'||mode==='ferro-zero'&&p.type==='iron_ore';r[k]={...old,quantidade:zero?0:mode==='mistura'?Math.max(1,Math.round(old.quantidade*[1,0.5,0.2][index%3]!)):mode==='ouro-reduzido'&&p.type==='gold_ore'?Math.round(old.quantidade*0.5):mode==='ouro-remanescente'&&p.type==='gold_ore'?Math.max(1,Math.round(old.quantidade*0.2)):old.quantidade}}write(mode,{...initial,recursos:r})}
},30000);
