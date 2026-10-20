/**
 * J-SAVE-VOLTAR-PARA-A-PARTIDA (M5) — quem cai abre o mesmo link e volta para a partida em curso. O servidor e o bundle (o
 * juiz numa `worker_thread` de verdade): o `retomar` leva o save do juiz e os turnos emitidos depois dele.
 * Aceite 1: o cliente B fecha o socket no tick 1 500, reabre com o token, carrega o save, roda os turnos pendentes e os dois
 * chegam juntos ao tick 1 800 com o mesmo hash. Aceite 2: token errado ou de outra sala nao recupera vaga. R3: voltar antes do fim
 * da tolerancia cancela a derrota por queda. (O aceite 3, F5 numa pagina, e o roteiro `tools/shots/J-SAVE-VOLTAR-PARA-A-PARTIDA.js`.)
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { montarPartidaRetomada } from '../src/rede/partida-da-sala';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import type { Cliente } from './helpers/ambiente-de-sala';
import { criarAmbiente } from './helpers/ambiente-de-sala';
import { empacotarServidor } from './helpers/servidor-empacotado';

const TETO = 180_000;
let empacotado: Awaited<ReturnType<typeof empacotarServidor>>;

beforeAll(async () => {
  empacotado = await empacotarServidor('voltar-para-a-partida-bundle');
}, TETO);
afterAll(() => { empacotado.limpar(); });

/** O token da vaga do cliente, como o servidor o mandou no saguao. */
const tokenDe = (c: Cliente): string => {
  const sala = [...c.recebidas].reverse().find((m) => m.t === 'sala');
  if (sala === undefined || sala.t !== 'sala') throw new Error('o cliente nunca recebeu a sala');
  return sala.token;
};

describe('J-SAVE-VOLTAR-PARA-A-PARTIDA', () => {
  it('aceite 1: B fecha o socket no tick 1 500, volta com o token e os dois chegam juntos ao 1 800 com o mesmo hash', async () => {
    const amb = await criarAmbiente({ limites: { quedaToleradaSegundos: 30 } }, empacotado.fabrica);
    try {
      const { a, b, inicioA, inicioB, codigo } = await amb.salaIniciada();
      const A = amb.sessaoDoInicio(a, inicioA);
      const B = amb.sessaoDoInicio(b, inicioB);
      const tokenDoB = tokenDe(b);
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }], 1500);
      b.ws.terminate();
      const antesDoA = a.recebidas.length;
      await a.esperar('caiu', antesDoA);
      // sem o B, o jogo do A espera o turno dele e para poucos ticks depois do 1 500
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }], 1700, 1500).catch(() => undefined);
      expect(A.sessao.estado.tick).toBeLessThan(1520);
      expect(A.sessao.estado.tick).toBeGreaterThanOrEqual(1500);

      // B volta com o token numa conexao nova
      const novoB = await amb.conectar();
      novoB.canal.enviar({ t: 'entrar', codigo, nome: 'Bia', token: tokenDoB });
      const retomar = await novoB.esperar('retomar');
      expect(retomar.inicio.ladoLocal).toBe(1);
      expect(retomar.tick).toBeGreaterThan(0);
      expect(retomar.save.length).toBeGreaterThan(100);
      const partidaDoB = montarPartidaRetomada(retomar, novoB.canal);
      await partidaDoB.alcancar();
      expect(partidaDoB.sessao.estado.tick).toBeGreaterThanOrEqual(retomar.tick);
      await a.esperar('voltou', antesDoA);

      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: partidaDoB.sessao, roteiro: () => [] }], 1800);
      expect(partidaDoB.sessao.estado.tick).toBe(1800);
      expect(A.sessao.estado.tick).toBe(1800);
      expect(hashDoEstado(partidaDoB.sessao.estado)).toBe(hashDoEstado(A.sessao.estado));
      expect(A.sessao.desync).toBeNull();
      expect(partidaDoB.sessao.desync).toBeNull();
      // o checkpoint seguinte (1 810) tambem bate: ninguem recebeu desync do juiz
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: partidaDoB.sessao, roteiro: () => [] }], 1830);
      expect(hashDoEstado(partidaDoB.sessao.estado)).toBe(hashDoEstado(A.sessao.estado));
      expect(a.recebidas.some((m) => m.t === 'desync')).toBe(false);
      expect(novoB.recebidas.some((m) => m.t === 'desync')).toBe(false);
      expect(a.recebidas.some((m) => m.t === 'fim')).toBe(false);
    } finally {
      await amb.fechar();
    }
  }, TETO);

  it('aceite 2: token errado, ou de outra sala, nao recupera a vaga', async () => {
    const amb = await criarAmbiente({}, empacotado.fabrica);
    try {
      const primeira = await amb.salaIniciada();
      const segunda = await amb.salaIniciada();
      const tokenDoBDaPrimeira = tokenDe(primeira.b);
      for (const [codigo, token] of [[primeira.codigo, 'token-que-nao-existe'], [segunda.codigo, tokenDoBDaPrimeira]] as const) {
        const intruso = await amb.conectar();
        intruso.canal.enviar({ t: 'entrar', codigo, nome: 'Intruso', token });
        const erro = await intruso.esperar('erro');
        expect(erro.codigo).toBe('ja-comecou');
        expect(intruso.recebidas.some((m) => m.t === 'retomar')).toBe(false);
      }
    } finally {
      await amb.fechar();
    }
  }, TETO);

  it('R3: voltar antes do fim da tolerancia cancela a derrota por queda', async () => {
    const amb = await criarAmbiente({ limites: { quedaToleradaSegundos: 2 } }, empacotado.fabrica);
    try {
      const { a, b, inicioA, inicioB, codigo } = await amb.salaIniciada();
      const A = amb.sessaoDoInicio(a, inicioA);
      const B = amb.sessaoDoInicio(b, inicioB);
      const tokenDoB = tokenDe(b);
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }], 100);
      b.ws.terminate();
      await a.esperar('caiu');
      const novoB = await amb.conectar();
      novoB.canal.enviar({ t: 'entrar', codigo, nome: 'Bia', token: tokenDoB });
      const partidaDoB = montarPartidaRetomada(await novoB.esperar('retomar'), novoB.canal);
      await partidaDoB.alcancar();
      // passa o tempo da tolerancia (2 s) com o B de volta: nada de fim
      await new Promise((r) => setTimeout(r, 2600));
      expect(a.recebidas.some((m) => m.t === 'fim')).toBe(false);
      await amb.jogar([{ sessao: A.sessao, roteiro: () => [] }, { sessao: partidaDoB.sessao, roteiro: () => [] }], 160);
      expect(A.sessao.estado.partida).toBeUndefined();
      expect(hashDoEstado(partidaDoB.sessao.estado)).toBe(hashDoEstado(A.sessao.estado));
    } finally {
      await amb.fechar();
    }
  }, TETO);
});
