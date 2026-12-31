import {describe,it,expect} from 'vitest';

import {readFileSync} from 'node:fs';
import cfg from '../data/clima-visual.json';

import {ARQUIVOS,ARQUIVOS_DA_INTERFACE} from '../tools/data-schema.js';
import {validarInterface} from '../tools/data-rules.js';
describe('I-TELA-CHUVA-PINGOS-SUAVES — material e pool da chuva',()=>{
 it('validador recusa configuracao nova incompleta ou sem perfil suave valido',()=>{
  const ler=(ns:readonly string[])=>Object.fromEntries(ns.map(n=>[n,JSON.parse(readFileSync('data/'+n+'.json','utf8'))]));const dados=ler(ARQUIVOS),ui=ler(ARQUIVOS_DA_INTERFACE);
  expect(validarInterface(dados,ui)).toEqual([]);
  const errado=structuredClone(cfg);errado.chuva.acabamento.material.superamostragem=0;expect(validarInterface(dados,{...ui,'clima-visual':errado})).toContain('interface/clima-visual: chuva.acabamento.material invalido');
  const perfil=structuredClone(cfg);perfil.chuva.acabamento.perfilAlfa[0]=[0,1];expect(validarInterface(dados,{...ui,'clima-visual':perfil})).toContain('interface/clima-visual: chuva.acabamento.perfilAlfa precisa de extremos transparentes e posicoes crescentes');
 });
});
