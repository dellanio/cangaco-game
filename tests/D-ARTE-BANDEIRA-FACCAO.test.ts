import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { validarBandeira } from '../tools/data-rules.js';
import { ARQUIVOS, ARQUIVOS_DA_INTERFACE } from '../tools/data-schema.js';

const dados = JSON.parse(readFileSync('data/bandeira.json', 'utf8'));

describe('D-ARTE-BANDEIRA-FACCAO (pano ondula no vento)', () => {
  it('dado real valido e exclusivo da interface', () => {
    const erros: string[] = [];
    validarBandeira(dados, erros);
    expect(erros).toEqual([]);
    expect(ARQUIVOS_DA_INTERFACE).toContain('bandeira');
    expect(ARQUIVOS).not.toContain('bandeira');
  });
  it.each([
    ['segmentos', 1], ['segmentos', 2.5], ['amplitudeMaximaPx', 0],
    ['comprimentoDeOndaPx', -1], ['velocidadePxPorTick', 0],
  ])('reprova %s invalido', (campo, valor) => {
    const erros: string[] = [];
    validarBandeira({ ...dados, [campo]: valor }, erros);
    expect(erros.some((e) => e.includes(`interface/bandeira: ${campo}`))).toBe(true);
  });
});
