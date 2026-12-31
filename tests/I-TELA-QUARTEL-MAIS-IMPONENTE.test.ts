import {describe,it,expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';

import {createInitialState} from '../src/sim/state';
import {salvar} from '../src/sim/save';
import {step} from '../src/sim/tick';
import {comPredioCompletoEm} from './helpers/jobs-cenario';
import {naVila} from './helpers/ancoras';

// a corrida transladada grava noutro diretorio (F18c-1c): a partida do roteiro e a do mundo normal
const DIR_DA_EVIDENCIA = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';

describe('I-TELA-QUARTEL-MAIS-IMPONENTE',()=>{
  it('prepara comparacao com igreja atraves de estado e save reais',()=>{
    let s=createInitialState(1);
    s=comPredioCompletoEm(s,'quartel',{tipo:'barracks',...naVila(2,9)});
    s=comPredioCompletoEm(s,'igreja',{tipo:'church',...naVila(-3,9)});
    s=step(s,[]);
    mkdirSync(DIR_DA_EVIDENCIA, { recursive: true });
    writeFileSync(`${DIR_DA_EVIDENCIA}/I-TELA-QUARTEL-MAIS-IMPONENTE.save.txt`,salvar(s));
    expect(s.predios.porId.quartel?.tipo).toBe('barracks');
    expect(s.predios.porId.igreja?.tipo).toBe('church');
  });
});
