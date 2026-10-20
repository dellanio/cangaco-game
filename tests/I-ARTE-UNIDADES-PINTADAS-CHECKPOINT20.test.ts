import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../docs/planos/2026-10-18-producao-unidades-pintadas-checkpoint20.json';
import unidades from '../data/units.json';
import piloto from '../assets/depuracao/pintados/manifesto.json';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const bases=['stonemason','woodcutter','carpenter','farmer','baker','animal_breeder','butcher','fisherman','miner','metallurgist','blacksmith','recruit','militia','axe_fighter','sword_fighter','bowman','crossbowman','lance_carrier'];
const seguintes=['pikeman','scout','knight','priest','rebel','rogue','vagabond','barbarian','warrior'];
const sha=(p:string):string=>createHash('sha256').update(readFileSync(p)).digest('hex');
describe('I-ARTE-UNIDADES-PINTADAS-COMPLETAS — checkpoint20 separado',()=>{
 it('registra exatamente29ids,20tratados,18bases e ZEROunidades completas',()=>{
  const reais=[...unidades.civis.tipos,...unidades.militares.tipos,...unidades.mercenarios.tipos].map(u=>u.id).sort();
  expect(cfg.total).toBe(29);expect(cfg.checkpoint).toBe(20);
  expect(cfg.personagensTratados).toBe(20);expect(cfg.basesNovas).toBe(18);expect(cfg.unidadesComAnimacoesCompletas).toBe(0);
  expect(cfg.unidades.map(u=>u.id).sort()).toEqual(reais);expect(new Set(cfg.unidades.map(u=>u.id)).size).toBe(29);
  expect(cfg.unidades.filter(u=>u.estadoBase==='repouso-integrado-DEV').map(u=>u.id).sort()).toEqual([...bases].sort());
  expect(cfg.unidades.filter(u=>u.estadoBase==='piloto-parcial-anterior').map(u=>u.id).sort()).toEqual(['laborer','serf']);
  expect(cfg.unidades.filter(u=>u.estadoBase==='planejado').map(u=>u.id).sort()).toEqual([...seguintes].sort());
  for(const u of cfg.unidades){expect(u.unidadeCompleta,u.id).toBe(false);expect(u.animacoes,u.id).toBe(['serf','laborer'].includes(u.id)?'caminhada-bloqueada':'pendentes');}
 });
 it('preserva chapeus somente nos tres ids autorizados e as demais frentes pendentes',()=>{
  expect(cfg.regraChapeus).toEqual(['serf','laborer','farmer']);
  expect(cfg.unidades.filter(u=>u.usaChapeu).map(u=>u.id).sort()).toEqual(['farmer','laborer','serf']);
  expect(cfg.escopoIntegrado).toBe('somente-repouso-piloto-DEV');
  expect(cfg.frentesPendentes).toEqual(['animacoes-reais-das-29unidades','vegetacao-e-arvores','agua-e-terrenos','solo-milho-e-cana','pedreira-e-desgaste-localizado','minas-e-montanhas-ouro-ferro-carvao']);
 });
 itFontes('liga as18bases a fontes reais e PNGs de oito rumos com sola90',()=>{
  for(const id of bases){
   const u=cfg.unidades.find(u=>u.id===id)!;
   expect(u.base).not.toBeNull();expect(u.config).not.toBeNull();expect(u.derivado).not.toBeNull();
   expect(sha(`assets/${u.base}`),id).toBe(u.sha256);
   const config=JSON.parse(readFileSync(u.config!,'utf8')) as {unidades:{id:string;sha256:string;derivado:string}[]};
   const b=config.unidades.find(b=>b.id===id)!;expect(b.sha256,id).toBe(u.sha256);expect(b.derivado,id).toBe(u.derivado);
   const entry=piloto.assets.find(a=>a.id===id)!;expect(entry.anchor,id).toEqual([.5,1]);expect(entry.tamanho,id).toEqual([64,96]);
   const png=decodePng(readFileSync(`assets/${u.derivado}`));expect([png.width,png.height],id).toEqual([512,96]);
   for(let d=0;d<8;d++){let pe=-1;for(let y=0;y<96;y++)for(let x=0;x<64;x++)if(png.data[(y*512+d*64+x)*4+3]!>=128)pe=y;expect(pe,id+'/'+d).toBe(90);}
   expect(u.capturas,id).toHaveLength(3);for(const [i,z]of [2,1,.5].entries())expect(u.capturas[i],id).toMatch(new RegExp(`^screenshots/I-TELA-.+-${i+1}-.+-zoom-${String(z).replace('.','\\.')}\\.png$`));
  }
 });
});
