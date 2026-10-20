import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { arvoreParada, transformacaoDoVento, type DadosDoVento } from '../src/render/vento';
import { validarVento } from '../tools/data-rules.js';
import { gravarEvidencia } from './helpers/evidence';

const dados = JSON.parse(readFileSync('data/vento.json', 'utf8')) as DadosDoVento;
const LADO = 20;
const tiles = Array.from({ length: LADO * LADO }, (_v, n) => [n % LADO, Math.floor(n / LADO)] as const);
const graus = (d: DadosDoVento, t: number, gx: number, gy: number, especie = 'presente') =>
  transformacaoDoVento(d, t, 0, gx, gy, 0, 0, especie);

describe('I-TELA-ARVORES-BALANCAM-DIFERENTE', () => {
  it('(1) a fracao de paradas fica perto do dado; a parada so se mexe na rajada, e so a fracao do dado', () => {
    const paradas = tiles.filter(([gx, gy]) => arvoreParada(dados, gx, gy));
    const fracao = paradas.length / tiles.length;
    expect(Math.abs(fracao - dados.calmaria.fracaoParada)).toBeLessThanOrEqual(0.1);
    const balancando = { ...dados, calmaria: { ...dados.calmaria, fracaoParada: 0 } };
    let maiorNaParada = 0;
    for (const [gx, gy] of paradas) {
      for (let t = 0; t < 2 * dados.rajada.intervaloTicks; t += 1) {
        const v = graus(dados, t, gx, gy);
        const livre = graus(balancando, t, gx, gy);
        if (v.intensidadeDaRajada === 0) expect(Math.abs(v.deslocamentoGraus)).toBe(0);
        expect(Math.abs(v.deslocamentoGraus))
          .toBeLessThanOrEqual(dados.calmaria.rajadaNaParada * Math.abs(livre.deslocamentoGraus) + 1e-12);
        maiorNaParada = Math.max(maiorNaParada, Math.abs(v.deslocamentoGraus));
      }
    }
    // a parada ainda sente a rajada: nao e um sprite congelado
    expect(maiorNaParada).toBeGreaterThan(0);
    gravarEvidencia('I-TELA-ARVORES-BALANCAM-DIFERENTE', {
      tiles: tiles.length, paradas: paradas.length, fracao, maiorNaParadaGraus: maiorNaParada,
    });
  });

  it('(1) com fracaoParada 0 nenhuma e parada; com o dado, as que balancam tem forcas diferentes', () => {
    const balancando = { ...dados, calmaria: { ...dados.calmaria, fracaoParada: 0 } };
    expect(tiles.some(([gx, gy]) => arvoreParada(balancando, gx, gy))).toBe(false);
    const picos = new Set(tiles.filter(([gx, gy]) => !arvoreParada(dados, gx, gy)).map(([gx, gy]) => {
      let maior = 0;
      for (let t = 0; t < 200; t += 1) maior = Math.max(maior, Math.abs(graus(dados, t, gx, gy).deslocamentoGraus));
      return maior.toFixed(2);
    }));
    expect(picos.size).toBeGreaterThan(10);
  });

  it('(2) a escolha nao muda com o tempo nem com a especie do tile', () => {
    for (const [gx, gy] of tiles.filter(([gx, gy]) => arvoreParada(dados, gx, gy)).slice(0, 20)) {
      for (const t of [0, 13, 500, 9_999]) {
        for (const especie of ['presente', 'umbuzeiro', 'mandacaru', 'seca']) {
          const v = graus(dados, t, gx, gy, especie);
          if (v.intensidadeDaRajada === 0) expect(Math.abs(v.deslocamentoGraus)).toBe(0);
        }
      }
      expect(arvoreParada(dados, gx, gy)).toBe(true);
    }
  });

  it.each<readonly [string, (d: DadosDoVento & Record<string, unknown>) => void]>([
    ['calmaria ausente', (d) => { Reflect.deleteProperty(d, 'calmaria'); }],
    ...[-0.1, 1, NaN].flatMap((valor) => ['fracaoParada', 'rajadaNaParada'].map((campo) =>
      [`${campo}=${valor}`, (d: DadosDoVento & Record<string, unknown>) => {
        Object.assign(d, { calmaria: { ...d.calmaria, [campo]: valor } });
      }] as const)),
  ])('(3) a regra interface/vento reprova %s', (_nome, alterar) => {
    const copia = structuredClone(dados) as DadosDoVento & Record<string, unknown>;
    alterar(copia);
    const erros: string[] = [];
    validarVento(copia, erros);
    expect(erros.some((e) => e.startsWith('interface/vento:'))).toBe(true);
  });

  it('(3) o dado atual passa a regra', () => {
    const erros: string[] = [];
    validarVento(dados, erros);
    expect(erros).toEqual([]);
  });
});
