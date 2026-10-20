import { describe, expect, it } from 'vitest';
import { alfaDaGradeDaFerramenta, estiloDaGradeDaFerramenta } from '../src/render/grade-da-ferramenta';
import { criarFerramenta, type ModoDaFerramenta } from '../src/input/ferramenta';
const modos: readonly ModoDaFerramenta[] = ['nenhum','predio','estrada','demolir-estrada','campo','apagar-campo'];
describe('I-TELA-CHAO-PINTADO-SEM-QUADRICULADO — grade global e ferramentas locais',()=>{
 it.each(modos)('pintado nunca desenha malha global em %s',modo=>{
  expect(alfaDaGradeDaFerramenta(modo,true)).toBe(0);
 });
 it.each(modos)('modo normal preserva exatamente o alfa antigo em %s',modo=>{
  expect(alfaDaGradeDaFerramenta(modo,false)).toBe(modo==='nenhum'?.35:1);
 });
 it('estilo e profundidade normais permanecem os anteriores',()=>{
  expect(estiloDaGradeDaFerramenta.linha).toEqual({largura:1,cor:'#ede3d0',alfa:.16});
  expect(estiloDaGradeDaFerramenta.profundidade).toBe(.25);
 });
 it('trocar Rua/Desfazer/campo/planta e cancelar nao reintroduz a grade pintada',()=>{
  const ferramenta=criarFerramenta(),vistos:ModoDaFerramenta[]=[];
  ferramenta.aoMudar((_predio,modo)=>{vistos.push(modo);expect(alfaDaGradeDaFerramenta(modo,true)).toBe(0);});
  ferramenta.alternar('estrada');expect(ferramenta.modo).toBe('estrada');
  ferramenta.alternar('demolir-estrada');expect(ferramenta.modo).toBe('demolir-estrada');
  ferramenta.alternarCampo('corn');expect(ferramenta.culturaAtiva).toBe('corn');
  ferramenta.alternar('apagar-campo');expect(ferramenta.modo).toBe('apagar-campo');
  ferramenta.selecionar('schoolhouse');expect(ferramenta.predioAtivo).toBe('schoolhouse');
  ferramenta.cancelar();expect(ferramenta.modo).toBe('nenhum');expect(vistos).toEqual(['estrada','demolir-estrada','campo','apagar-campo','predio','nenhum']);
 });
});
