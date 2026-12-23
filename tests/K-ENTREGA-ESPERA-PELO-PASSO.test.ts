/**
 * K-ENTREGA-ESPERA-PELO-PASSO (os roteiros da sala esperam pelo passo do jogo, e nao por segundos). A pagina e falsa: so
 * responde em que passo esta. O roteiro de verdade, com duas paginas e servidor, roda em `npm run shot:todos`.
 */
import { describe, expect, it } from 'vitest';
import { esperarPasso } from '../tools/shots/_sala.js';

/** Uma pagina que anda `porVez` passos a cada consulta e para em `teto`. */
const pagina = (porVez: number, teto = Infinity): { evaluate: () => Promise<number> } => {
  let passo = 0;
  return { evaluate: () => { passo = Math.min(teto, passo + porVez); return Promise.resolve(passo); } };
};

describe('K-ENTREGA-ESPERA-PELO-PASSO — a espera do roteiro', () => {
  it('devolve o passo assim que a pagina chega nele, por mais devagar que ela ande', async () => {
    expect((await esperarPasso(pagina(1), 40, { intervalo: 0 })).passo).toBe(40);
    expect((await esperarPasso(pagina(25), 40, { intervalo: 0 })).passo).toBe(50);
  });

  it('a pagina que para reprova, e a mensagem diz onde parou e o que se esperava', async () => {
    await expect(esperarPasso(pagina(10, 30), 40, { intervalo: 1, limite: 20 })).rejects.toThrow(/parou no passo 30: esperava o 40/);
  });
});
