import { describe, it, expect } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';

import { createInitialState } from '../src/sim/state';
import type { GameState, Unidade } from '../src/sim/state';
import { condicaoCheiaDoTipo } from '../src/sim/condicao';
import { step } from '../src/sim/tick';
import { salvar } from '../src/sim/save';
import { naVila } from './helpers/ancoras';
import { gravarEvidencia } from './helpers/evidence';
describe('D-TELA-05b — direção e atlas militar', () => {
  it('ordem real termina na orientação final; salva abertura e marcha do roteiro', () => {
    const u: Unidade = {id:'piloto',tipo:'militia',lado:0,...naVila(8,8),fsm:'ocioso',fsmData:{},
      condicao:condicaoCheiaDoTipo('militia'),direcao:2};
    const s: GameState = {...createInitialState(1),unidades:{porId:{piloto:u},ordem:['piloto']}};
    const inicio = step(s,[{type:'MoveUnits',unidades:['piloto'],destino:naVila(8,12),direcao:0}]);
    let fim = inicio;
    for (let i=0;i<600 && fim.unidades.porId.piloto?.fsm !== 'ocioso';i++) fim=step(fim,[]);
    expect(fim.unidades.porId.piloto?.fsm).toBe('ocioso');
    expect(fim.unidades.porId.piloto?.direcao).toBe(0);
    const dir=process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output'; mkdirSync(dir,{recursive:true});
    writeFileSync(`${dir}/D-TELA-05b-inicio.save.txt`,salvar(s));
    writeFileSync(`${dir}/D-TELA-05b-marcha.save.txt`,salvar(inicio));
    gravarEvidencia('D-TELA-05b',{inicio:s.tick,marcha:inicio.tick,fim:fim.tick,direcao:0});
  });
});
