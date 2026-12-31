import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import manifesto from '../assets/manifest.json';

import {dadosDasPilhas} from '../src/tela/predios';
import type {EntradaDeCamada, Manifesto} from '../src/tela/manifesto';

import {violacoesDaCamadaViva} from '../src/tela/manifesto-camadas';
const require=createRequire(import.meta.url);
const {decodePng}=require('../skills/pianco-sprite-tools/scripts/png-rgba.mjs') as {decodePng:(b:Buffer)=>{width:number;height:number;data:Uint8Array}};
describe('I-ARTE-BARRIS-DE-CACHACA-NO-CANAVIAL',()=>{
 it('base original versionada, derivado transparente, manifesto e fonte de pilha validos',()=>{
  const e=(manifesto as unknown as Manifesto).assets.find(a=>a.id==='wine'&&a.tipo==='pilha') as EntradaDeCamada;
  expect(e).toBeDefined();expect(e.footprint).toEqual([1,1]);expect(e.anchor).toEqual([0.5,1]);
  const png=decodePng(readFileSync(`assets/${e.estados.unidade}`));expect([png.width,png.height]).toEqual(e.tamanho);
  expect(png.data[3]).toBe(0);expect(png.data.some((a,i)=>i%4===3&&a>=128)).toBe(true);
  const registro=JSON.parse(readFileSync('assets/base/wine-stock/geracao.json','utf8')) as {sha256:string};
  expect(createHash('sha256').update(readFileSync(`assets/${e.origem.base}`)).digest('hex')).toBe(registro.sha256);
  const d=dadosDasPilhas(manifesto as unknown as Manifesto);expect(violacoesDaCamadaViva(e,d.contexto)).toEqual([]);
 });
});
