import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../docs/planos/2026-10-18-producao-unidades-pintadas-checkpoint29.json';
import unidades from '../data/units.json';
import piloto from '../assets/depuracao/pintados/manifesto.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
import {createInitialState} from '../src/sim/state';
import type {Unidade} from '../src/sim/state';
import {condicaoCheiaDoTipo} from '../src/sim/condicao';
import {tileAndavel} from '../src/sim/pathfinding';
import {gameData} from '../src/sim/data';
import {salvar,carregar} from '../src/sim/save';
import {step} from '../src/sim/tick';
const bases=['stonemason','woodcutter','carpenter','farmer','baker','animal_breeder','butcher','fisherman','miner','metallurgist','blacksmith','recruit','militia','axe_fighter','sword_fighter','bowman','crossbowman','lance_carrier','pikeman','scout','knight','priest','rebel','rogue','vagabond','barbarian','warrior'];
const sha=(p:string):string=>createHash('sha256').update(readFileSync(p)).digest('hex');
describe('I-ARTE-UNIDADES-PINTADAS-CHECKPOINT29 — identidades aplicadas, ciclos pendentes',()=>{
 it('cobre29ids reais sem duplicacao,27bases novas e ZEROanimacoes completas',()=>{
  const reais=[...unidades.civis.tipos,...unidades.militares.tipos,...unidades.mercenarios.tipos].map(u=>u.id).sort();
  expect(cfg.checkpoint).toBe(29);expect(cfg.total).toBe(29);expect(cfg.personagensTratados).toBe(29);expect(cfg.basesNovas).toBe(27);expect(cfg.unidadesComAnimacoesCompletas).toBe(0);
  expect(cfg.unidades.map(u=>u.id).sort()).toEqual(reais);expect(new Set(cfg.unidades.map(u=>u.id)).size).toBe(29);
  expect(cfg.unidades.filter(u=>u.estadoBase==='repouso-integrado-DEV').map(u=>u.id).sort()).toEqual([...bases].sort());
  expect(cfg.unidades.filter(u=>u.estadoBase==='piloto-parcial-anterior').map(u=>u.id).sort()).toEqual(['laborer','serf']);
  expect(cfg.unidades.filter(u=>u.estadoBase==='planejado')).toHaveLength(0);
  for(const u of cfg.unidades){expect(u.unidadeCompleta,u.id).toBe(false);expect(u.animacoes,u.id).toBe(['serf','laborer'].includes(u.id)?'caminhada-bloqueada':'pendentes');}
 });
 it('mantem os tres chapeus autorizados e as frentes explicitamente pendentes',()=>{
  expect(cfg.regraChapeus).toEqual(['serf','laborer','farmer']);
  expect(cfg.unidades.filter(u=>u.usaChapeu).map(u=>u.id).sort()).toEqual(['farmer','laborer','serf']);
  expect(cfg.escopoIntegrado).toBe('somente-repouso-piloto-DEV');
  expect(cfg.frentesPendentes).toEqual(['animacoes-reais-das-29unidades','vegetacao-e-arvores','agua-e-terrenos','solo-milho-e-cana','pedreira-e-desgaste-localizado','minas-e-montanhas-ouro-ferro-carvao']);
 });
 itFontes('mede27fontes,hashes,canvas,oito rumos,apoio e capturas existentes',()=>{
  for(const id of bases){
   const u=cfg.unidades.find(u=>u.id===id)!;
   expect(u.base).not.toBeNull();expect(u.config).not.toBeNull();expect(u.derivado).not.toBeNull();
   expect(sha(`assets/${u.base}`),id).toBe(u.sha256);
   const config=JSON.parse(readFileSync(u.config!,'utf8')) as {tamanho:number[];pe:number;unidades:{id:string;sha256:string;derivado:string}[]};
   const b=config.unidades.find(b=>b.id===id)!;expect(b.sha256,id).toBe(u.sha256);expect(b.derivado,id).toBe(u.derivado);
   const montado=['scout','knight','vagabond'].includes(id),w=montado?128:id==='priest'?80:64,h=montado?128:96,apoio=montado?122:90;
   const e=piloto.assets.find(a=>a.id===id)!;expect(e.anchor,id).toEqual([.5,1]);expect(e.tamanho,id).toEqual([w,h]);expect(config.tamanho,id).toEqual([w,h]);expect(config.pe,id).toBe(apoio);
   const png=decodePng(readFileSync(`assets/${u.derivado}`));expect([png.width,png.height],id).toEqual([8*w,h]);
   for(let d=0;d<8;d++){let pe=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(png.data[(y*png.width+d*w+x)*4+3]!>=128)pe=y;expect(pe,id+'/'+d).toBe(apoio);}
   expect(u.capturas,id).toHaveLength(3);
  }
 });
 it('prepara29personagens em tiles livres e fixture com save/load e step reais',()=>{
  const initial=createInitialState(1),ids=cfg.unidades.map(u=>u.id);
  let origem:{gx:number;gy:number}|null=null;
  // Busca apenas no mapa real: nenhuma alteracao de terreno ou recurso para caber a arte.
  for(let gy=12;gy<gameData.mapa.altura-12&&!origem;gy++)for(let gx=12;gx<gameData.mapa.largura-14&&!origem;gx++){
   let livre=true;
   for(let y=-1;y<=9&&livre;y++)for(let x=-1;x<=11&&livre;x++){
    const p={gx:gx+x,gy:gy+y};
    if(!tileAndavel(initial,p,'livre')||initial.recursos[`${p.gx},${p.gy}`]||initial.estradas[`${p.gx},${p.gy}`])livre=false;
   }
   if(livre)origem={gx,gy};
  }
  expect(origem).not.toBeNull();
  const porId:Record<string,Unidade>={},ordem:string[]=[];
  ids.forEach((tipo,i)=>{const id=`checkpoint29-${tipo}`;porId[id]={id,tipo,lado:0,gx:origem!.gx+(i%6)*2,gy:origem!.gy+Math.floor(i/6)*2,fsm:'ocioso',fsmData:{},condicao:condicaoCheiaDoTipo(tipo)};ordem.push(id);});
  const s={...initial,unidades:{porId,ordem}},save=salvar(s);
  expect(carregar(save)).toEqual(s);expect(step(s,[]).tick).toBe(s.tick+1);
  const dir=process.env.CANGACO_EVIDENCIA_DIR??'test-output';mkdirSync(dir,{recursive:true});
  writeFileSync(`${dir}/unidades-pintadas29.save.json`,save);
  writeFileSync(`${dir}/unidades-pintadas29-posicoes.json`,JSON.stringify({origem,ids:ordem,tipos:ids},null,2));
 });
});
