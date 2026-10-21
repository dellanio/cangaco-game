import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import config from '../data/previa-correcoes-pintadas.json';
import manifest from '../assets/depuracao/pintados/previa-correcoes-manifesto.json';
import normal from '../assets/manifest.json';
import type { Manifesto } from '../src/render/manifesto';
import { desenhosDaPrevia, previaDisponivel, previaSolicitada, tileDaPrevia } from '../src/render/previa-correcoes-pintadas';
import { comPrevia } from '../src/render/previa-correcoes-pintadas-piloto';
import { cenarioDeCanavialDaVila, comProdutorOcupado, pedreiraDaVila, cenarioDePedreira, avancar } from './helpers/producao-cenario';
import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const rendimentos={rock:15,gold_ore:200,iron_ore:200};
describe('I-TELA-PREVIA-CORRECOES-PINTADAS — previa explicita sem aprovar candidatas',()=>{
 it('exige DEV e as duas chaves,sem ativacao acidental',()=>{
  expect(previaSolicitada('?arte=pintada&previaCorrecoes=1',true)).toBe(true);
  for(const[q,dev]of[['?arte=pintada',true],['?previaCorrecoes=1',true],['?arte=pintada&previaCorrecoes=1',false]] as const)expect(previaSolicitada(q,dev)).toBe(false);
  const urls=Object.fromEntries([...config.images.map(i=>[i.key,'url']),...['gold_ore','iron_ore'].flatMap(type=>['presente','reduzido','remanescente'].map(f=>['serra-oeste:'+type+':'+f,'url']))]);
  expect(previaDisponivel(config.mapId,urls,()=>true)).toBe(true);
  expect(previaDisponivel('outro',urls,()=>true)).toBe(false);expect(previaDisponivel(config.mapId,{},()=>true)).toBe(false);expect(previaDisponivel(config.mapId,urls,()=>false)).toBe(false);
 });
 itFontes('mede os21PNGs reais e suas origens sem alterar hashes normais',()=>{
  expect(config.images).toHaveLength(21);expect(manifest.assets).toHaveLength(21);
  for(const i of config.images){const b=readFileSync('assets/'+i.file);expect(sha(b)).toBe(i.sha256);expect(sha(readFileSync('assets/'+i.source))).toBe(i.sourceSha256);expect([b.readUInt32BE(16),b.readUInt32BE(20)]).toEqual([i.width,i.height]);const e=manifest.assets.find(a=>a.id===i.id)!;for(const k of['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(Object.keys(e)).toContain(k);expect(e.tamanho).toEqual([i.width,i.height]);}
  expect(sha(readFileSync('assets/manifest.json'))).toBe(config.preserved.normalManifestSha256);expect(sha(readFileSync('data/maps/sertao-128.json'))).toBe(config.preserved.mapSha256);
 });
 it('separa cada dono do lajedo e retira apenas o tile esgotado,sem simular cinco volumes',()=>{
  const resources=Object.fromEntries(config.regions.lajedo.map(t=>[t,{tipo:'rock',quantidade:15}]));const before=JSON.stringify(resources);const base=desenhosDaPrevia(resources,rendimentos).filter(d=>d.region==='lajedo');expect(base).toHaveLength(13);expect(new Set(base.map(d=>d.tile)).size).toBe(13);
  for(const tile of config.regions.lajedo){const after=desenhosDaPrevia({...resources,[tile]:{tipo:'rock',quantidade:0}},rendimentos).filter(d=>d.region==='lajedo');expect(after).toHaveLength(12);expect(after.some(d=>d.tile===tile)).toBe(false);expect(after).toEqual(base.filter(d=>d.tile!==tile));}
  expect(JSON.stringify(resources)).toBe(before);expect(base.every(d=>d.fase==='intacta-provisoria')).toBe(true);expect(tileDaPrevia(`${24+(gameData.mapa.origemProcedural?.gx??0)},${28+(gameData.mapa.origemProcedural?.gy??0)}`)).toBe(true);expect(tileDaPrevia('0,0')).toBe(false);
 });
 it('troca somente fase do veio e preserva corpo permanente emzero',()=>{
  const alvo=config.objects.find(o=>o.phases&&o.region==='ouro')!;const input={ [alvo.tile!]:{tipo:'gold_ore',quantidade:200} };const full=desenhosDaPrevia(input,rendimentos);expect(full.find(o=>o.id===alvo.id)?.key).toBe('serra-oeste:gold_ore:presente');expect(desenhosDaPrevia({[alvo.tile!]:{tipo:'gold_ore',quantidade:1}},rendimentos).find(o=>o.id===alvo.id)?.key).toBe('serra-oeste:gold_ore:remanescente');const empty=desenhosDaPrevia({},rendimentos);expect(empty.some(o=>o.id===alvo.id)).toBe(false);expect(empty.filter(o=>o.fase==='permanente')).toHaveLength(3);
 });
 it('preserva integralmente a Pedreira original sem override experimental',()=>{
  const old=(normal as unknown as Manifesto).assets.find(a=>a.id==='quarry'&&a.tipo==='predio')!;
  if(old.tipo!=='predio')throw Error('Pedreira normal ausente');
  const base={predios:[old],texturas:{preservada:'url',...Object.fromEntries(config.ground.map(g=>['terreno:campoArado:'+g.state,'milho-'+g.state]))},iconesDePredio:{quarry:'original',coal_mine:'url'}},before=JSON.stringify(base),result=comPrevia(base);
  expect(JSON.stringify(base)).toBe(before);expect(result.predios).toBe(base.predios);expect(result.iconesDePredio).toBe(base.iconesDePredio);
  expect(old.estados).toEqual({madeira:'sprites/quarry/quarry_madeira-D-20261007.png',completo:'sprites/quarry/quarry_completo-D.png'});
  expect(old.ancoras).toEqual({bandeira:[.53646,.05114],trabalho:{area:[.13,.42,.48,.73]},estoque:{entrada:[],saida:[[.78,.81]]}});
  expect(result.texturas).not.toHaveProperty('predio:quarry:completo');expect(result.texturas).not.toHaveProperty('previa-correcao:pedreira');expect(result.iconesDePredio.quarry).toBe('original');
  expect(result.texturas.preservada).toBe('url');for(const g of config.ground)expect(result.texturas['terreno:campoCana:'+g.state]).toBeTruthy();
 });
 it('prepara partida de avaliacao com canavial e pedreira reais,sem editar sim',()=>{
  let s=cenarioDeCanavialDaVila(gameData);s=comProdutorOcupado(s,{tipo:'quarry',id:'qprevia',unidade:'pedreiroPrevia',...pedreiraDaVila()},gameData);s={...s,estradas:{...s.estradas,...cenarioDePedreira(gameData).estradas}};const q=s.predios.porId['qprevia']!;expect(q.tipo).toBe('quarry');expect(q.estado).toBe('completo');const after=avancar(s,1,gameData);expect(after.tick).toBe(s.tick+1);
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/previa-correcoes.save.txt',salvar(s));for(const n of[1,5]){const v=structuredClone(s);const p=v.predios.porId['qprevia'];if(!p||p.estado!=='completo')throw Error('Pedreira ausente');const variant={...v,predios:{...v.predios,porId:{...v.predios.porId,qprevia:{...p,estoque:{entrada:{},saida:{stone:n}}}}}};writeFileSync(dir+'/previa-correcoes-estoque-'+n+'.save.txt',salvar(variant));}writeFileSync(dir+'/previa-correcoes-fixture.json',JSON.stringify({pedreira:{gx:q.gx,gy:q.gy},canavial:Object.values(s.predios.porId).find(p=>p.tipo==='wineyard'),tick:s.tick},null,2));
 });
});