import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import cfg from '../data/clima-visual.json';
import vento from '../data/vento.json';

import {validarInterface,validarVento} from '../tools/data-rules.js';
import {ARQUIVOS,ARQUIVOS_DA_INTERFACE} from '../tools/data-schema.js';

describe('I-TELA-CLIMA-RUIDO-PERLIN — chuva e vento organicos',()=>{
 it('reprova ruido ausente, semente invalida, escalas nulas/infinitas e mistura fora de limite',()=>{
  const ler=(ns:readonly string[])=>Object.fromEntries(ns.map(n=>[n,JSON.parse(readFileSync('data/'+n+'.json','utf8'))]));const dados=ler(ARQUIVOS),ui=ler(ARQUIVOS_DA_INTERFACE);
  expect(validarInterface(dados,ui)).toEqual([]);
  for(const p of [undefined,{...vento.perlin,semente:-1},{...vento.perlin,periodoTicks:0},{...vento.perlin,escalaEspacial:Infinity},{...vento.perlin,intensidade:1.01}]){
   const erros:string[]=[];validarVento({...vento,perlin:p},erros);expect(erros.some(e=>e.includes('perlin'))).toBe(true);
  }
  for(const p of [undefined,{...cfg.chuva.perlin,intensidade:-1},{...cfg.chuva.perlin,periodoTicks:NaN}])expect(validarInterface(dados,{...ui,'clima-visual':{...cfg,chuva:{...cfg.chuva,perlin:p}}}).some(e=>e.includes('perlin'))).toBe(true);
 });
});
