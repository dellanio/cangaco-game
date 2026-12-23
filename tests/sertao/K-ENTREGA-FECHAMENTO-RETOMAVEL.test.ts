/**
 * K-ENTREGA-FECHAMENTO-RETOMAVEL — refazer so o comando derrubado do fechamento, no mesmo HEAD, guardando a tentativa. So a regra: nenhum
 * comando roda aqui.
 */
import { describe, expect, it } from 'vitest';
import { comLinha, oQueRefazer, TETO_DE_REPROVACOES, type RegistroDoFechamento } from '../../tools/sertao/fechar-regra.mjs';
import { COMANDOS_DO_FECHAMENTO } from '../../tools/sertao/placar-regra.mjs';

const [VERIFY, BUILD, SHOT, DETERMINISMO, LONGO, SELO] = COMANDOS_DO_FECHAMENTO as [string, string, string, string, string, string];
const HEAD = 'a'.repeat(40);
const MOTIVO = 'a maquina passou a corrida acima de 90% de uso';
const AGORA = { commit: HEAD, arvoreLimpa: true, motivo: MOTIVO };

const linha = (comando: string, saida: number) => ({ comando, saida, segundos: 10, log: `test-output/fechamento/${comando.length}.log` });
const registro = (saidas: Readonly<Record<string, number>>, resto: Partial<RegistroDoFechamento> = {}): RegistroDoFechamento => ({
  commit: HEAD, arvoreLimpa: true, inicio: '2026-12-23T19:28:40.000Z',
  comandos: COMANDOS_DO_FECHAMENTO.filter((c) => saidas[c] !== undefined).map((c) => linha(c, saidas[c] as number)), ...resto,
});
const TUDO = { [VERIFY]: 0, [BUILD]: 0, [SHOT]: 0, [DETERMINISMO]: 0, [LONGO]: 0, [SELO]: 0 };

describe('K-ENTREGA-FECHAMENTO-RETOMAVEL — o que se refaz', () => {
  it('so a suite longa caiu: refaz ela e o selo, e mais nada', () => {
    expect(oQueRefazer(registro({ ...TUDO, [LONGO]: 1, [SELO]: 1 }), AGORA)).toEqual({ comandos: [LONGO, SELO] });
  });

  it('caiu um comando do comeco: refaz ele, e a suite longa continua sendo o ultimo teste', () => {
    expect(oQueRefazer(registro({ ...TUDO, [VERIFY]: 1 }), AGORA)).toEqual({ comandos: [VERIFY, LONGO, SELO] });
  });

  it('a corrida foi interrompida: roda tambem o que nao chegou a rodar', () => {
    expect(oQueRefazer(registro({ [VERIFY]: 0, [BUILD]: 0, [SHOT]: 1 }), AGORA)).toEqual({ comandos: [SHOT, DETERMINISMO, LONGO, SELO] });
  });

  it('recusa sem registro, com outro HEAD, com a arvore suja agora ou antes, sem motivo e sem nada a refazer', () => {
    const caiu = registro({ ...TUDO, [LONGO]: 1 });
    const recusa = (r: RegistroDoFechamento | null, agora: Partial<typeof AGORA> = {}): string => {
      const dito = oQueRefazer(r, { ...AGORA, ...agora });
      return 'recusa' in dito ? dito.recusa : `rodaria ${dito.comandos.join(', ')}`;
    };
    expect(recusa(null)).toContain('sem registro');
    expect(recusa(caiu, { commit: 'b'.repeat(40) })).toContain('HEAD');
    expect(recusa(caiu, { arvoreLimpa: false })).toContain('nao esta limpa');
    expect(recusa({ ...caiu, arvoreLimpa: false })).toContain('nao ficou limpa');
    expect(recusa(caiu, { motivo: '' })).toContain('--motivo');
    expect(recusa(caiu, { motivo: '          tranco          ' })).toContain('--motivo');
    expect(recusa(registro(TUDO))).toContain('nada a refazer');
  });

  it('a terceira reprovacao do mesmo comando nesse HEAD encerra: pede investigacao', () => {
    const tentativas = Array.from({ length: TETO_DE_REPROVACOES - 1 }, () => ({ ...linha(LONGO, 1), motivo: MOTIVO }));
    const umaAntes = registro({ ...TUDO, [LONGO]: 1 }, { tentativas: tentativas.slice(1) });
    expect(oQueRefazer(umaAntes, AGORA)).toEqual({ comandos: [LONGO, SELO] });
    const dito = oQueRefazer(registro({ ...TUDO, [LONGO]: 1 }, { tentativas }), AGORA);
    expect('recusa' in dito && dito.recusa).toContain('investig');
  });
});

describe('K-ENTREGA-FECHAMENTO-RETOMAVEL — o registro', () => {
  it('a linha reprovada vai para as tentativas com o motivo, e a nova entra na ordem dos comandos', () => {
    const antes = registro({ ...TUDO, [VERIFY]: 1 });
    const depois = comLinha(antes, { ...linha(VERIFY, 0), log: 'outro.log' }, MOTIVO);
    expect(depois.comandos.map((c) => c.comando)).toEqual([...COMANDOS_DO_FECHAMENTO]);
    expect(depois.comandos[0]).toMatchObject({ comando: VERIFY, saida: 0, log: 'outro.log' });
    expect(depois.tentativas).toEqual([{ ...linha(VERIFY, 1), motivo: MOTIVO }]);
    expect(antes.tentativas, 'o registro de antes nao muda').toBeUndefined();
  });

  it('a linha verde que so roda de novo por ordem nao vira tentativa reprovada', () => {
    const depois = comLinha(registro(TUDO), linha(LONGO, 0), MOTIVO);
    expect(depois.tentativas ?? []).toEqual([]);
    expect(depois.comandos).toHaveLength(COMANDOS_DO_FECHAMENTO.length);
  });

  it('numa corrida interrompida, o comando que faltava entra no lugar dele', () => {
    const depois = comLinha(registro({ [VERIFY]: 0, [LONGO]: 1 }), linha(SHOT, 0), MOTIVO);
    expect(depois.comandos.map((c) => c.comando)).toEqual([VERIFY, SHOT, LONGO]);
  });
});
