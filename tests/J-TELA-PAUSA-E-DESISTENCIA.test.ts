/**
 * J-TELA-PAUSA-E-DESISTENCIA (M5). Aceite 1: a regra da pausa por tabela (quem pode despausar, o limite por jogador, o tempo
 * maximo). Aceite 2: no servidor real, a pausa para os DOIS no mesmo tick e o despausar retoma os dois. Mais a velocidade
 * (so o dono escolhe, fixa na partida) e o desistir (o `Surrender` do proprio lado: o outro ve a vitoria). O aceite 3, B
 * desistindo pelo menu e A vendo a tela de vitoria, e o roteiro `tools/shots/J-TELA-PAUSA-E-DESISTENCIA.js`.
 *
 * Desvio da spec (registrado no PROGRESS): a pausa NAO e um comando da sim (`Pausar`, como o `Surrender`): o servidor segura os
 * turnos novos na mesa, e todos os clientes param no tick do ultimo turno emitido. A sim nao muda e o efeito pedido (parar os
 * dois no mesmo tick; despausar retoma os dois) e o mesmo.
 */
import { describe, expect, it } from 'vitest';
import multiplayer from '../data/multiplayer.json';
import { despausar, pausaVenceu, pedirPausa, SEM_PAUSA } from '../src/rede/pausa';
import type { EstadoDaPausa } from '../src/rede/pausa';
import { gameData } from '../src/sim/data';
import { hashDoEstado } from '../src/sim/hash-do-estado';
import { resultadoDaPartida } from '../src/sim/partida';
import { criarAmbiente } from './helpers/ambiente-de-sala';

const REGRAS = { pausaMaxSegundos: multiplayer.pausaMaxSegundos, pausasPorPartida: multiplayer.pausasPorPartida };
const TETO = 120_000;

describe('J-TELA-PAUSA-E-DESISTENCIA — aceite 1: a regra da pausa, por tabela', () => {
  const pausadaPor0 = (): EstadoDaPausa => {
    const r = pedirPausa(SEM_PAUSA, 0, 1000, REGRAS);
    if (!r.ok) throw new Error('pedirPausa falhou');
    return r.estado;
  };

  it('qualquer jogador pede; so uma pausa por vez', () => {
    expect(pedirPausa(SEM_PAUSA, 0, 0, REGRAS).ok).toBe(true);
    expect(pedirPausa(SEM_PAUSA, 1, 0, REGRAS).ok).toBe(true);
    expect(pedirPausa(pausadaPor0(), 1, 2000, REGRAS)).toEqual({ ok: false, motivo: 'ja-pausada' });
  });

  it('cada jogador tem pausasPorPartida; ao acabar, nao pausa mais (e o outro jogador ainda pausa)', () => {
    let estado: EstadoDaPausa = SEM_PAUSA;
    for (let n = 0; n < REGRAS.pausasPorPartida; n += 1) {
      const pediu = pedirPausa(estado, 0, 0, REGRAS);
      expect(pediu.ok).toBe(true);
      if (!pediu.ok) return;
      const soltou = despausar(pediu.estado, 0, 0, REGRAS);
      if (!soltou.ok) throw new Error('despausar falhou');
      estado = soltou.estado;
    }
    expect(pedirPausa(estado, 0, 0, REGRAS)).toEqual({ ok: false, motivo: 'sem-pausas' });
    expect(pedirPausa(estado, 1, 0, REGRAS).ok).toBe(true);
  });

  it('despausa quem pausou; o outro so depois de pausaMaxSegundos', () => {
    const e = pausadaPor0();
    const tempoMax = REGRAS.pausaMaxSegundos * 1000;
    expect(despausar(e, 0, 1001, REGRAS).ok).toBe(true);
    expect(despausar(e, 1, 1001, REGRAS)).toEqual({ ok: false, motivo: 'so-quem-pausou' });
    expect(despausar(e, 1, 1000 + tempoMax - 1, REGRAS).ok).toBe(false);
    expect(pausaVenceu(e, 1000 + tempoMax - 1, REGRAS)).toBe(false);
    expect(pausaVenceu(e, 1000 + tempoMax, REGRAS)).toBe(true);
    expect(despausar(e, 1, 1000 + tempoMax, REGRAS).ok).toBe(true);
  });

  it('nao ha o que despausar sem pausa; a pausa em curso conta como usada', () => {
    expect(despausar(SEM_PAUSA, 0, 0, REGRAS)).toEqual({ ok: false, motivo: 'nao-esta-pausada' });
    expect(pausadaPor0().usadas).toEqual({ 0: 1 });
  });
});

describe('J-TELA-PAUSA-E-DESISTENCIA — aceite 2: no servidor de verdade', () => {
  it('a pausa para os dois no mesmo tick e o despausar retoma os dois; so quem pausou despausa; o limite por jogador vale', async () => {
    const amb = await criarAmbiente();
    try {
      const { a, b, inicioA, inicioB } = await amb.salaIniciada();
      const A = amb.sessaoDoInicio(a, inicioA);
      const B = amb.sessaoDoInicio(b, inicioB);
      const duas = [{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }];
      await amb.jogar(duas, 100);

      a.canal.enviar({ t: 'pausar' });
      const pausaDoA = await a.esperar('pausa');
      await b.esperar('pausa');
      expect(pausaDoA.pausado).toBe(true);
      expect(pausaDoA.por).toBe(0);
      // os dois seguem ate o ultimo turno emitido e param ali, no MESMO tick
      await amb.jogar(duas, 400, 2000).catch(() => undefined);
      const tickDaPausa = A.sessao.estado.tick;
      expect(B.sessao.estado.tick).toBe(tickDaPausa);
      expect(tickDaPausa).toBeGreaterThanOrEqual(100);
      expect(tickDaPausa).toBeLessThan(120);
      expect(hashDoEstado(A.sessao.estado)).toBe(hashDoEstado(B.sessao.estado));
      // parados de verdade: mais uma tentativa e continuam no mesmo tick
      await amb.jogar(duas, 400, 600).catch(() => undefined);
      expect(A.sessao.estado.tick).toBe(tickDaPausa);
      expect(B.sessao.estado.tick).toBe(tickDaPausa);

      // o B (que nao pausou) nao despausa
      const antesDoB = b.recebidas.length;
      b.canal.enviar({ t: 'despausar' });
      expect((await b.esperar('erro', antesDoB)).codigo).toBe('mensagem-invalida');
      // o A despausa e os dois voltam a andar juntos
      a.canal.enviar({ t: 'despausar' });
      await b.esperar('pausa', antesDoB);
      await amb.jogar(duas, tickDaPausa + 60);
      expect(A.sessao.estado.tick).toBe(tickDaPausa + 60);
      expect(B.sessao.estado.tick).toBe(tickDaPausa + 60);
      expect(hashDoEstado(A.sessao.estado)).toBe(hashDoEstado(B.sessao.estado));

      // o limite por jogador: o A ja usou 1; mais duas, e a quarta e recusada
      for (let n = 0; n < multiplayer.pausasPorPartida - 1; n += 1) {
        const marca = a.recebidas.length;
        a.canal.enviar({ t: 'pausar' });
        await a.esperar('pausa', marca);
        const marca2 = a.recebidas.length;
        a.canal.enviar({ t: 'despausar' });
        await a.esperar('pausa', marca2);
      }
      const marca = a.recebidas.length;
      a.canal.enviar({ t: 'pausar' });
      expect((await a.esperar('erro', marca)).texto).toContain('pausas');
    } finally {
      await amb.fechar();
    }
  }, TETO);

  it('depois do tempo maximo qualquer um despausa', async () => {
    const amb = await criarAmbiente();
    try {
      const { a, b, inicioA, inicioB } = await amb.salaIniciada();
      const A = amb.sessaoDoInicio(a, inicioA);
      const B = amb.sessaoDoInicio(b, inicioB);
      const duas = [{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: () => [] }];
      await amb.jogar(duas, 30);
      a.canal.enviar({ t: 'pausar' });
      await b.esperar('pausa');
      amb.avancarRelogio(multiplayer.pausaMaxSegundos * 1000 + 1);
      const marca = b.recebidas.length;
      b.canal.enviar({ t: 'despausar' });
      const solta = await b.esperar('pausa', marca);
      expect(solta.pausado).toBe(false);
    } finally {
      await amb.fechar();
    }
  }, TETO);

  it('pacote para um tick longe demais do turno atual e recusado', async () => {
    const amb = await criarAmbiente();
    try {
      const { a } = await amb.salaIniciada();
      const marca = a.recebidas.length;
      a.canal.enviar({ t: 'pacote', tick: 5000, comandos: [] });
      expect((await a.esperar('erro', marca)).codigo).toBe('mensagem-invalida');
    } finally {
      await amb.fechar();
    }
  }, TETO);
});

describe('J-TELA-PAUSA-E-DESISTENCIA — a velocidade e o desistir', () => {
  it('so o dono escolhe a velocidade (1x, 2x ou 3x) no saguao; ela chega ao inicio de todos, fixa', async () => {
    const amb = await criarAmbiente();
    try {
      const a = await amb.conectar();
      a.canal.enviar({ t: 'criar', nome: 'Ana' });
      const sala = await a.esperar('sala');
      expect(sala.velocidade).toBe(gameData.tempo.velocidadeDeJogo.padrao);
      const b = await amb.conectar();
      b.canal.enviar({ t: 'entrar', codigo: sala.codigo, nome: 'Bia' });
      await b.esperar('sala');
      let marca = b.recebidas.length;
      b.canal.enviar({ t: 'velocidade', valor: 3 });
      expect((await b.esperar('erro', marca)).codigo).toBe('nao-e-o-dono');
      marca = a.recebidas.length;
      a.canal.enviar({ t: 'velocidade', valor: 7 });
      expect((await a.esperar('erro', marca)).codigo).toBe('mensagem-invalida');
      a.canal.enviar({ t: 'velocidade', valor: 3 });
      a.canal.enviar({ t: 'pronto', sim: true });
      b.canal.enviar({ t: 'pronto', sim: true });
      await new Promise<void>((ok) => {
        const v = setInterval(() => {
          const ultima = [...a.recebidas].reverse().find((m) => m.t === 'sala');
          if (ultima?.t === 'sala' && ultima.vagas.filter((x) => x.pronto).length === 2 && ultima.velocidade === 3) { clearInterval(v); ok(); }
        }, 10);
      });
      a.canal.enviar({ t: 'iniciar' });
      expect((await a.esperar('inicio')).velocidade).toBe(3);
      expect((await b.esperar('inicio')).velocidade).toBe(3);
      // fixa durante a partida
      marca = a.recebidas.length;
      a.canal.enviar({ t: 'velocidade', valor: 1 });
      expect((await a.esperar('erro', marca)).codigo).toBe('ja-comecou');
    } finally {
      await amb.fechar();
    }
  }, TETO);

  it('desistir: o Surrender do B faz o A ver a vitoria (o juiz manda o fim)', async () => {
    const amb = await criarAmbiente();
    try {
      const { a, b, inicioA, inicioB } = await amb.salaIniciada();
      const A = amb.sessaoDoInicio(a, inicioA);
      const B = amb.sessaoDoInicio(b, inicioB);
      const duas = [{ sessao: A.sessao, roteiro: () => [] }, { sessao: B.sessao, roteiro: (t: number) => (t === 20 ? [{ type: 'Surrender' as const }] : []) }];
      await amb.jogar(duas, 60);
      const fim = await a.esperar('fim');
      expect(fim.resultado).toEqual({ 0: 'venceu', 1: 'perdeu' });
      expect(resultadoDaPartida(A.sessao.estado, 0, gameData)).toBe('venceu');
      expect(resultadoDaPartida(B.sessao.estado, 1, gameData)).toBe('perdeu');
      expect(A.sessao.estado.desistiram).toEqual([1]);
    } finally {
      await amb.fechar();
    }
  }, TETO);
});
