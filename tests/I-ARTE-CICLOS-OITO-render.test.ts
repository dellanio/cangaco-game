import { afterEach, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { registrarPilotosDeUnidades, spriteDeUnidadePiloto, sombraDoPiloto } from '../src/render/pilotos-de-unidades';
import type { PilotoDeUnidade } from '../src/render/pilotos-de-unidades';
import type { EntradaDeCamada } from '../src/render/manifesto';
import pedra from '../assets/sprites/previas/ciclos-oito/stonemason.json';
import madeira from '../assets/sprites/previas/ciclos-oito/woodcutter.json';
const entrada=(id:string)=>({id,tipo:'unidade',tamanho:[192,320],footprint:[1,1],anchor:[.5,.8625],escalaDeExibicao:.5,estados:{},licenca:'teste',origem:{base:'registro',semente:null}} as EntradaDeCamada);
const lista:readonly PilotoDeUnidade[]=[
  {entrada:entrada('stonemason'),atlas:{chave:'pedra',url:'/pedra.png',dados:pedra},ciclos:{'parado/s':{quadros:1},'trabalhar/l':{quadros:6,fps:10}}},
  {entrada:entrada('woodcutter'),atlas:{chave:'madeira',url:'/madeira.png',dados:madeira},ciclos:{'parado/s':{quadros:1},'trabalhar/s':{quadros:16,fps:10}}},
];
const tem=(chave:string,frame:string)=>Object.hasOwn(chave==='pedra'?pedra.frames:madeira.frames,frame);
afterEach(()=>registrarPilotosDeUnidades([]));
test('normal sem registro e caminhadas reprovadas preservam fallback',()=>{
  expect(spriteDeUnidadePiloto('stonemason','parado','s',0,0,tem)).toBeNull();
  registrarPilotosDeUnidades(lista);
  for(const id of ['stonemason','woodcutter'])for(const d of ['s','se','l','ne','n','o','so','no'])expect(spriteDeUnidadePiloto(id,'andar',d,.5,0,tem)).toBeNull();
  expect(spriteDeUnidadePiloto('stonemason','trabalhar','s',0,0,tem)).toBeNull();
  expect(spriteDeUnidadePiloto('serf','parado','s',0,0,tem)).toBeNull();
});
test('ofícioE6 fecha e espelhaW com ferramenta, corteS16 fica preservado',()=>{
  registrarPilotosDeUnidades(lista);
  const frames=new Set(Array.from({length:6},(_,i)=>spriteDeUnidadePiloto('stonemason','trabalhar','l',0,i/10,tem)?.frame));
  expect(frames.size).toBe(6);expect(frames.has(undefined)).toBe(false);
  expect(spriteDeUnidadePiloto('stonemason','trabalhar','l',0,.6,tem)?.frame).toMatch(/0000$/);
  expect(spriteDeUnidadePiloto('stonemason','trabalhar','o',0,.2,tem)?.espelhar).toBe(true);
  expect(spriteDeUnidadePiloto('woodcutter','trabalhar','s',0,.9,tem)?.frame).toBe('woodcutter/trabalhar/s/0009');
  expect(spriteDeUnidadePiloto('stonemason','trabalhar','l',0,0,()=>false)).toBeNull();
});
test('atlas novo mantém2x e só estados aptos nas vistas reais',()=>{
  expect(Object.keys(pedra.frames)).toHaveLength(11);expect(Object.keys(madeira.frames)).toHaveLength(18);
  for(const [id,atlas]of [['stonemason',pedra],['woodcutter',madeira]] as const){
    const bytes=readFileSync('assets/sprites/previas/ciclos-oito/'+id+'.png');
    expect(bytes.readUInt32BE(16)).toBe(atlas.meta.size.w);expect(bytes.readUInt32BE(20)).toBe(atlas.meta.size.h);
    expect(Object.values(atlas.frames).every(f=>f.frame.w===192&&f.frame.h===320)).toBe(true);
    expect(Object.keys(atlas.frames).some(k=>k.includes('/andar/'))).toBe(false);
    expect(entrada(id).tamanho.map(n=>n*.5)).toEqual([96,160]);
  }
});

test('sombra do piloto usa pé276, sem contaminar fallback',()=>{
  registrarPilotosDeUnidades([{...lista[0]!,sombra:{ponto:[96,276],largura:64,altura:18,opacidade:.22}}]);
  expect(sombraDoPiloto('pedra')?.ponto).toEqual([96,276]);
  expect(sombraDoPiloto('legado')).toBeNull();
  registrarPilotosDeUnidades([]);expect(sombraDoPiloto('pedra')).toBeNull();
});
