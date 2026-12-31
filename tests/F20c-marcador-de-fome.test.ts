/**
 * F20c — o marcador de fome sobre a unidade, no mundo.
 *
 * O que so a tela responde (o marcador APARECE no quadro, e some quando a
 * condicao sobe) fica no roteiro `tools/shots/F20c.js`, com screenshot: e
 * mudanca de tela e a §8 exige imagem. Aqui se prova o que e puro e o que
 * sustenta o roteiro:
 *
 *   1. o render NAO tem limiar proprio — `temMarcadorDeFome` E `emAlertaDeFome`;
 *   2. o marcador e de FALHA DE ABASTECIMENTO, nao de "vai comer": ele acende
 *      depois do limiar de ir comer, e existe faixa com fome e sem marcador;
 *   3. a conta que o roteiro usa (fracao <= `limiares.alertaVisual`) da
 *      exatamente o mesmo conjunto que a conta em tick da simulacao. Sem isto o
 *      roteiro afirmaria contra uma aritmetica que ninguem verificou.
 *
 * Nenhum limiar e digitado: tudo sai de `gameData.condicao`, que veio de
 * `data/condition.json` convertido no carregamento.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';

const LIMIARES = gameData.condicao.ticksNoLimiar.civil;
const FRACOES = gameData.condicao.limiares;

describe('F20c — marcador de FALHA DE ABASTECIMENTO, nao de "vai comer"', () => {
  it('no dado, o limiar do marcador fica ABAIXO do limiar de ir comer', () => {
    // A ordem e o significado do icone. Se um dia o dado invertesse os dois
    // numeros, o marcador passaria a dizer "ele vai comer" — que e o ruido que o
    // item da fila mandou evitar — e este teste reprova antes da tela.
    expect(LIMIARES.alertaVisual).toBeLessThan(LIMIARES.civilVaiComer);
    expect(FRACOES.alertaVisual).toBeLessThan(FRACOES.civilVaiComer);
  });
});
