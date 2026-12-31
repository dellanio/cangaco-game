import { describe, it, expect } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import config from '../data/previa-correcoes-pintadas.json';
import manifest from '../assets/depuracao/pintados/previa-correcoes-manifesto.json';

import { cenarioDeCanavialDaVila, comProdutorOcupado, pedreiraDaVila, cenarioDePedreira, avancar } from './helpers/producao-cenario';
import { gameData } from '../src/sim/data';
import { salvar } from '../src/sim/save';
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
describe('I-TELA-PREVIA-CORRECOES-PINTADAS — previa explicita sem aprovar candidatas',()=>{
 itFontes('mede os21PNGs reais e suas origens sem alterar hashes normais',()=>{
  expect(config.images).toHaveLength(21);expect(manifest.assets).toHaveLength(21);
  for(const i of config.images){const b=readFileSync('assets/'+i.file);expect(sha(b)).toBe(i.sha256);expect(sha(readFileSync('assets/'+i.source))).toBe(i.sourceSha256);expect([b.readUInt32BE(16),b.readUInt32BE(20)]).toEqual([i.width,i.height]);const e=manifest.assets.find(a=>a.id===i.id)!;for(const k of['id','tipo','footprint','tamanho','anchor','estados','licenca','origem'])expect(Object.keys(e)).toContain(k);expect(e.tamanho).toEqual([i.width,i.height]);}
  expect(sha(readFileSync('assets/manifest.json'))).toBe(config.preserved.normalManifestSha256);expect(sha(readFileSync('data/maps/sertao-128.json'))).toBe(config.preserved.mapSha256);
 });
 it('prepara partida de avaliacao com canavial e pedreira reais,sem editar sim',()=>{
  let s=cenarioDeCanavialDaVila(gameData);s=comProdutorOcupado(s,{tipo:'quarry',id:'qprevia',unidade:'pedreiroPrevia',...pedreiraDaVila()},gameData);s={...s,estradas:{...s.estradas,...cenarioDePedreira(gameData).estradas}};const q=s.predios.porId['qprevia']!;expect(q.tipo).toBe('quarry');expect(q.estado).toBe('completo');const after=avancar(s,1,gameData);expect(after.tick).toBe(s.tick+1);
  const dir=process.env['CANGACO_EVIDENCIA_DIR']??'test-output';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/previa-correcoes.save.txt',salvar(s));for(const n of[1,5]){const v=structuredClone(s);const p=v.predios.porId['qprevia'];if(!p||p.estado!=='completo')throw Error('Pedreira ausente');const variant={...v,predios:{...v.predios,porId:{...v.predios.porId,qprevia:{...p,estoque:{entrada:{},saida:{stone:n}}}}}};writeFileSync(dir+'/previa-correcoes-estoque-'+n+'.save.txt',salvar(variant));}writeFileSync(dir+'/previa-correcoes-fixture.json',JSON.stringify({pedreira:{gx:q.gx,gy:q.gy},canavial:Object.values(s.predios.porId).find(p=>p.tipo==='wineyard'),tick:s.tick},null,2));
 });
});