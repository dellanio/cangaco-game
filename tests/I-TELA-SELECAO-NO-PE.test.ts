import {describe,it,expect} from 'vitest';

import { mkdirSync, writeFileSync } from 'node:fs';

import medidas from '../data/pes-dos-militares.json';

import tema from '../data/theme-sertao.json';

import {createInitialState} from '../src/sim/state';
import type {Unidade} from '../src/sim/state';
import {condicaoCheiaDoTipo} from '../src/sim/condicao';
import {salvar} from '../src/sim/save';
import {naVila} from './helpers/ancoras';

// a corrida transladada grava noutro diretorio (F18c-1c): a partida do roteiro e a do mundo normal
const DIR_DA_EVIDENCIA = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
describe('I-TELA-SELECAO-NO-PE',()=>{
  it('prepara galeria dos quinze militares para selecao pelo mouse',()=>{
    let s=createInitialState(1);
    const porId={...s.unidades.porId},ordem=[...s.unidades.ordem];
    [...Object.keys(tema.militares),...Object.keys(tema.mercenarios)].forEach((tipo,i)=>{
      const id=`galeria-${tipo}`;
      const u:Unidade={id,tipo,lado:0,...naVila(-5+(i%5)*2,8+Math.floor(i/5)*3),direcao:i%8,fsm:'ocioso',fsmData:{},condicao:condicaoCheiaDoTipo(tipo)};
      porId[id]=u;ordem.push(id);
    });
    s={...s,unidades:{porId,ordem}};
    const {descoberto,...visual}=s;void descoberto;
    mkdirSync(DIR_DA_EVIDENCIA, { recursive: true });
    writeFileSync(`${DIR_DA_EVIDENCIA}/I-TELA-SELECAO-NO-PE.save.txt`,salvar(visual));
    expect(ordem.filter(id=>id.startsWith('galeria-'))).toHaveLength(medidas.fontes.length);
  });
});
