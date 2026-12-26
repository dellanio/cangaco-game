/** K-ENTREGA-CAMPANHA-PELA-INTERFACE, aceite 9: a corrida que a maquina derrubou continua sem perdoar derrota nem aceitar outro codigo. */
import { describe, expect, it } from 'vitest';
import { deOndeRetoma, porqueNaoRetoma } from '../tools/sertao/retomada.mjs';

const marca = { entradas: 'e', build: 'b', navegador: 'n', pontos: 0.125 };
const parada = { ...marca, falhas: [], erros: [] };
const t = (fase: string, intencao: string, resultado: string): { fase: string; intencao: string; resultado: string } => ({ fase, intencao, resultado });
const FASES = ['a', 'b', 'c'];

describe('K-ENTREGA-CAMPANHA-PELA-INTERFACE — a retomada', () => {
  it('so retoma com o mesmo codigo, build, navegador e densidade, e nunca uma corrida que reprovou', () => {
    expect(porqueNaoRetoma(parada, marca)).toBeNull();
    expect(porqueNaoRetoma(null, marca)).not.toBeNull();
    for (const outro of [{ entradas: 'x' }, { build: 'x' }, { navegador: 'x' }, { pontos: 1 }]) expect(porqueNaoRetoma(parada, { ...marca, ...outro })).toMatch(/^mudou/);
    expect(porqueNaoRetoma({ ...parada, falhas: ['perdeu tres vezes'] }, marca)).toMatch(/falha/);
    expect(porqueNaoRetoma({ ...parada, erros: ['404'] }, marca)).toMatch(/erro/);
  });

  it('volta a fase em que parou, com a derrota pedida ja feita e as tentativas perdidas ainda gastas', () => {
    const a = [t('a', 'perder', 'derrota'), t('a', 'vencer', 'vitoria')];
    expect(deOndeRetoma([], FASES)).toEqual({ indice: 0, perdeu: false, gastas: 0 });
    expect(deOndeRetoma(a, FASES)).toEqual({ indice: 1, perdeu: false, gastas: 0 });
    expect(deOndeRetoma([...a, t('b', 'perder', 'derrota')], FASES)).toEqual({ indice: 1, perdeu: true, gastas: 0 });
    expect(deOndeRetoma([...a, t('b', 'perder', 'derrota'), t('b', 'vencer', 'derrota'), t('b', 'vencer', 'derrota')], FASES)).toEqual({ indice: 1, perdeu: true, gastas: 2 });
    expect(deOndeRetoma([...a, t('b', 'vencer', 'vitoria'), t('c', 'vencer', 'vitoria')], FASES).indice).toBe(3);
  });
});
