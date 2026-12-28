// Com o anel de particulas cheio, o golpe continua a vista; e quem pede menos movimento perde so o que nao informa.
import { Scene } from 'three';
import type { InstancedBufferAttribute, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { Gaveta } from '../../src/arquivo-da-partida';
import { step } from '../../src/sim/tick';
import { DO_GOLPE, JEITO, Particulas, TETO_DO_ANEL } from '../../src/three/sertao/efeitos/particulas';
import { CHAVE_DO_MOVIMENTO, comCalma, criarPerfilVivo, ENFEITE, lerMovimento } from '../../src/three/sertao/nucleo/perfil';
import { criarRecorte, RECORTE } from '../../src/three/sertao/recorte';
import { abrirTela } from './apoio';

const gavetaDe = (dentro: Record<string, string> = {}): Gaveta => ({ getItem: (k: string) => dentro[k] ?? null, setItem: (k: string, v: string) => { dentro[k] = v; } } as unknown as Gaveta);

describe('K-ARTE-EFEITOS-NO-LIMITE', () => {
  const nascer = (p: Particulas, quantas: number, jeito: number, agora: number, vida: number): void => {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora, jeito, 0, 0, 0, 0, 0, 0, vida, 0.1, 0.1, 1, 1, 1, 1);
  };

  it('fumaca e poeira sem fim nao apagam a lasca do golpe', () => {
    const { mundo } = abrirTela(0, 30, 30);
    const p = new Particulas(new Scene(), mundo.ambiente);
    p.golpe = true; nascer(p, 40, JEITO.lasca, 0, 10); p.golpe = false;
    nascer(p, TETO_DO_ANEL * 3, JEITO.bafo, 1, 10);
    expect(p.vivas(2)).toEqual({ golpe: 40, enfeite: TETO_DO_ANEL - DO_GOLPE });
    p.golpe = true; nascer(p, DO_GOLPE * 2, JEITO.lasca, 3, 10); p.golpe = false;
    expect(p.vivas(4)).toEqual({ golpe: DO_GOLPE, enfeite: TETO_DO_ANEL - DO_GOLPE });
    expect(p.vivas(12).enfeite).toBe(0);
    p.limpar();
    expect(p.vivas(4)).toEqual({ golpe: 0, enfeite: 0 });
  });

  it('partida trocada: a particula da anterior sai da placa mesmo com a camada apagada no quadro da limpeza', () => {
    const { mundo } = abrirTela(0, 30, 30);
    const cena = new Scene();
    const p = new Particulas(cena, mundo.ambiente);
    const malha = cena.children[0] as Mesh;
    // o que o desenhista faz: so manda a faixa marcada, e so quando a malha aparece
    const naPlaca = new Float32Array(TETO_DO_ANEL * 4); const nascidaEm = malha.geometry.getAttribute('iOnde') as InstancedBufferAttribute;
    const quadro = (agora: number): void => { p.enviar(agora); if (!malha.visible) return; for (const f of nascidaEm.updateRanges) naPlaca.set((nascidaEm.array as Float32Array).subarray(f.start, f.start + f.count), f.start); };
    p.golpe = true; nascer(p, 40, JEITO.estrela, 1.4, 0.3); p.golpe = false; quadro(1.4);
    p.limpar(); quadro(0);
    p.golpe = true; nascer(p, 1, JEITO.estrela, 1.4, 0.3); quadro(1.4);
    let acesas = 0;
    for (let i = 0; i < TETO_DO_ANEL; i += 1) if (Math.abs(naPlaca[i * 4 + 3]! - 1.4) < 0.01) acesas += 1;
    expect(acesas).toBe(1);
  });

  it('menos movimento: o sistema decide ate o jogador escolher, e a escolha fica guardada', () => {
    const dentro: Record<string, string> = {};
    const gaveta = gavetaDe(dentro);
    expect([lerMovimento(gaveta, true), lerMovimento(gaveta, false), lerMovimento(null, true)]).toEqual([true, false, true]);
    const vivo = criarPerfilVivo(gaveta, true);
    const ouvidos: boolean[] = [];
    vivo.ouvir((_e, calmo) => { ouvidos.push(calmo); });
    vivo.acalmar(false);
    expect(ouvidos).toEqual([true, false]);
    expect(dentro[CHAVE_DO_MOVIMENTO]).toBe('inteiro');
    expect(criarPerfilVivo(gaveta, true).calmo).toBe(false);
  });

  it('sai passaro, poeira de passo e vento; placa, sinal, gente e golpe ficam', () => {
    const calmo = comCalma(ENFEITE.alto, true);
    expect([calmo.passaros, calmo.poeiraDePasso]).toEqual([false, false]);
    expect(calmo.vento).toBeLessThan(ENFEITE.alto.vento);
    expect({ ...calmo, passaros: true, bichos: true, poeiraDePasso: true, vento: 1 }).toEqual(ENFEITE.alto);
    expect(comCalma(ENFEITE.leve, false)).toBe(ENFEITE.leve);
    let s = criarRecorte(7);
    const tela = abrirTela(0, RECORTE.gx + RECORTE.largura / 2, RECORTE.gy + RECORTE.altura / 2);
    for (let i = 0; i < 60; i += 1) { s = step(s, []); tela.passo(s); }
    const ver = (e: typeof calmo): unknown => {
      tela.mundo.enfeitar(e); tela.quadro();
      const { gente, predios, placas, sinais, projeteis } = tela.mundo;
      return { gente: [...gente.vivos.keys()], predios: [...predios.naTela.keys()], placas: [...placas.noAlto], marcas: sinais.marcas, noAr: projeteis.noAr };
    };
    const inteiro = ver(ENFEITE.alto);
    expect(ver(calmo)).toEqual(inteiro);
  }, 30_000);
});
