/**
 * K-ENTREGA-CAMPANHA-PELA-INTERFACE, aceite 4 (a captura do meio). Boqueirao e Campina Grande se vencem defendendo, a tropa nunca
 * "sai", e o robo fechava as duas fases sem a foto. A regra roda aqui por tabela e sobre os planos de verdade das dez fases.
 */
import { describe, expect, it } from 'vitest';
import planos from './helpers/planos-da-campanha.json';
import { horaDoMeio, MEIO_DE, soDefende } from '../tools/sertao/meio.mjs';

const base = { passo: 2000, saiu: false, defende: false, mandouAtacar: false };

describe('K-ENTREGA-CAMPANHA-PELA-INTERFACE — a hora da foto do meio', () => {
  it('por tabela: quem ataca espera a saida, quem defende espera a primeira ordem de ataque, e ninguem fotografa na abertura', () => {
    expect(horaDoMeio(base)).toBe(false);
    expect(horaDoMeio({ ...base, saiu: true })).toBe(true);
    expect(horaDoMeio({ ...base, mandouAtacar: true })).toBe(false);
    expect(horaDoMeio({ ...base, defende: true })).toBe(false);
    expect(horaDoMeio({ ...base, defende: true, mandouAtacar: true })).toBe(true);
    expect(horaDoMeio({ ...base, passo: MEIO_DE, saiu: true })).toBe(false);
  });

  it('nos planos das dez fases, so Boqueirao e Campina Grande defendem do comeco ao fim', () => {
    const defendem = Object.entries(planos).filter(([, p]) => soDefende(p.vencer)).map(([fase]) => fase);
    expect(Object.keys(planos)).toHaveLength(10);
    expect(defendem).toEqual(['fase-04-boqueirao', 'fase-05-campina-grande']);
  });
});
