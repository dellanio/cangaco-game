import { especieDoTile } from '../src/render/vento';
import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { rawGameData } from '../src/sim/data/raw';
import type { RawGameData } from '../src/sim/data/raw';
import { loadGameData } from '../src/sim/data/loader';
import { especieNoTile, secaNoTick, hashDaEspecie } from '../src/sim/caatinga';
import { criarTerrenoDeRender, centroDaVilaInicial, sementeDoMapa } from '../src/render/mapa';
import { candidatosAEnfeite } from '../src/render/enfeites';
const require = createRequire(import.meta.url);
const { ARQ, transladarTextos } = require('../tools/transladar-mundo.js') as {
  ARQ: Record<string,string>; transladarTextos: (t:Record<string,string>,k:number)=>Record<string,string>;
};
const textos=Object.fromEntries(Object.entries(ARQ).map(([id,f])=>[id,readFileSync(f,'utf8')]));
const k=7;
const novo=transladarTextos(textos,k);
const original=loadGameData(rawGameData);
const raw:RawGameData={...rawGameData,mapa:JSON.parse(novo['mapa']!),terrain:JSON.parse(novo['terreno']!),
  economy:JSON.parse(novo['economia']!),escaramuca:JSON.parse(novo['escaramuca']!),
  fases:Object.keys(novo).filter(id=>id.startsWith('campanha:')).sort().map(id=>JSON.parse(novo[id]!))};
const deslocado=loadGameData(raw);
test('todas as plantas conservam espécie e secagem; controle sem origem detecta perda de identidade',()=>{
  const origem=original.mapa.origemProcedural??{gx:0,gy:0};
  const especies=original.recursos.tipos['tree']!.especies!;
  const errado={...deslocado,mapa:{...deslocado.mapa,origemProcedural:{gx:0,gy:0}}};
  let diferentes=0;
  const plantas=original.mapa.recursos['tree']!;
  expect(plantas).toHaveLength(350);
  for(const [gx,gy]of plantas){
    const recurso={tipo:'tree'};
    expect(especieNoTile(gx,gy,recurso,original)).toBe(especies.lista[hashDaEspecie(gx-origem.gx,gy-origem.gy)%especies.lista.length]);
    expect(especieNoTile(gx+k,gy+k,recurso,deslocado)).toBe(especieNoTile(gx,gy,recurso,original));
    expect(especieDoTile(especies.lista,gx+k,gy+k,deslocado.mapa.origemProcedural)).toBe(especieNoTile(gx+k,gy+k,recurso,deslocado));
    if(especieNoTile(gx+k,gy+k,recurso,errado)!==especieNoTile(gx,gy,recurso,original))diferentes++;
    for(const tick of [0,4000,35000,100000])expect(secaNoTick(gx+k,gy+k,'tree',tick,deslocado)).toBe(secaNoTick(gx,gy,'tree',tick,original));
  }
  expect(diferentes).toBeGreaterThan(0);
});
test('loader recusa origem negativa,fracionária ou fora do mapa; zero mantém o mapa normal',()=>{
  for(const gx of [-1,.5,raw.mapa.largura])expect(()=>loadGameData({...raw,mapa:{...raw.mapa,origemProcedural:{gx,gy:0}}})).toThrow('origemProcedural');
  const zero=loadGameData({...rawGameData,mapa:{...rawGameData.mapa,origemProcedural:{gx:0,gy:0}}});
  expect(zero.mapa.origemProcedural).toEqual({gx:0,gy:0});
  expect(rawGameData.mapa).toEqual(JSON.parse(textos['mapa']!));
});
test('enfeites conservam quantidade,tipo e posição relativa sem ocupar a margem artificial',()=>{
  const base=criarTerrenoDeRender();
  const largura=base.largura+k,altura=base.altura+k,codigos=new Uint8Array(largura*altura);
  for(let y=0;y<base.altura;y++)for(let x=0;x<base.largura;x++)codigos[(y+k)*largura+x+k]=base.codigos[y*base.largura+x]!;
  const origem=base.origemProcedural??{gx:0,gy:0};
  const terreno={...base,largura,altura,codigos,origemProcedural:{gx:origem.gx+k,gy:origem.gy+k}};
  const expected=candidatosAEnfeite(base,sementeDoMapa,centroDaVilaInicial).map(e=>({...e,gx:e.gx+k,gy:e.gy+k}));
  expect(candidatosAEnfeite(terreno,sementeDoMapa,{gx:centroDaVilaInicial.gx+k,gy:centroDaVilaInicial.gy+k})).toEqual(expected);
});
test('regiões seguem o terreno sem mudar arquivos de arte,UV ou geometria de pixels',()=>{
  const before=JSON.parse(textos['serraOeste']!);const after=JSON.parse(novo['serraOeste']!);
  expect(after.images).toEqual(before.images);
  expect(after.tiles).toEqual(before.tiles.map((t:{gx:number;gy:number})=>({gx:t.gx+k,gy:t.gy+k})));
  expect(after.positions).toEqual(before.positions.map((p:{gx:number;gy:number;worldX:number;worldY:number})=>({...p,gx:p.gx+k,gy:p.gy+k,worldX:p.worldX+k*before.referenceTilePx,worldY:p.worldY+k*before.referenceTilePx})));
  expect(JSON.parse(textos['serraOeste']!).mapWidth).toBe(before.mapWidth);
});

test('ida e volta pelo Tiled preserva a origem explícita de uma fase deslocada',()=>{
  const {exportar,importar}=require('../tools/mapa-tiled.mjs') as {exportar:(f:object)=>object;importar:(t:object)=>Record<string,unknown>};
  const id=Object.keys(novo).find(id=>id.startsWith('campanha:'))!;
  const fase=JSON.parse(novo[id]!);
  expect(importar(exportar(fase))['mapa']).toEqual(fase.mapa);
});

test('deslocamento zero conserva exatamente o objeto publicado, sem acrescentar metadados',()=>{
  const {transladarMapa}=require('../tools/transladar-mundo.js') as {transladarMapa:(m:object,k:number)=>object};
  expect(transladarMapa(rawGameData.mapa,0)).toEqual(rawGameData.mapa);
});
