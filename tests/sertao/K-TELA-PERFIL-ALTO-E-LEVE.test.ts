// K-TELA-PERFIL-ALTO-E-LEVE — o perfil so mexe no enfeite, e a escolha do jogador fica guardada.
import { describe, expect, it } from 'vitest';
import tema from '../../data/theme-sertao.json';
import type { Gaveta } from '../../src/arquivo-da-partida';
import { step } from '../../src/sim/tick';
import { CHAVE_DA_IMAGEM, criarPerfilVivo, ENFEITE, ESCOLHAS, lerEscolha, perfilDaPlaca } from '../../src/three/sertao/nucleo/perfil';
import type { Perfil } from '../../src/three/sertao/nucleo/perfil';
import { criarRecorte, RECORTE } from '../../src/three/sertao/recorte';
import { abrirTela } from './apoio';

const gavetaDe = (dentro: Record<string, string> = {}): Gaveta => ({ getItem: (k: string) => dentro[k] ?? null, setItem: (k: string, v: string) => { dentro[k] = v; } } as unknown as Gaveta);

describe('K-TELA-PERFIL-ALTO-E-LEVE', () => {
  it.each<[string, Perfil]>([
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002520) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'alto'],
    ['ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'alto'],
    ['ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'leve'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'leve'],
    ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'leve'],
    ['desconhecida', 'leve'],
  ])('%s', (gpu, perfil) => { expect(perfilDaPlaca(gpu)).toBe(perfil); });

  it('a escolha fica guardada, avisa quem ouve, e lixo na gaveta vira automatico', () => {
    const dentro: Record<string, string> = {};
    const gaveta = gavetaDe(dentro);
    const vivo = criarPerfilVivo(gaveta);
    const ouvidos: string[] = [];
    vivo.ouvir((e) => { ouvidos.push(e); });
    vivo.mudar('leve');
    expect(ouvidos).toEqual(['automatico', 'leve']);
    expect(dentro[CHAVE_DA_IMAGEM]).toBe('leve');
    expect(criarPerfilVivo(gaveta).escolha).toBe('leve');
    expect(lerEscolha(gavetaDe({ [CHAVE_DA_IMAGEM]: 'ultra' }))).toBe('automatico');
    expect(lerEscolha(null)).toBe('automatico');
    expect(lerEscolha({ getItem: () => { throw new Error('bloqueada'); } } as unknown as Gaveta)).toBe('automatico');
  });

  it('toda escolha tem nome na tela, e o leve so tira', () => {
    expect(tema.imagem.menosMovimento.length).toBeGreaterThan(0);
    expect(Object.keys(tema.imagem.escolhas).sort()).toEqual([...ESCOLHAS].sort());
    const [alto, leve] = [ENFEITE.alto, ENFEITE.leve];
    expect([leve.passaros, leve.poeiraDePasso]).toEqual([false, false]);
    for (const campo of ['capim', 'sombra', 'densidade'] as const) expect(leve[campo], campo).toBeLessThan(alto[campo]);
  });

  it('na mesma cena, gente, casas, placas e sinais sao os mesmos nos dois perfis, e a troca nao mexe na partida', () => {
    let s = criarRecorte(7);
    const tela = abrirTela(0, RECORTE.gx + RECORTE.largura / 2, RECORTE.gy + RECORTE.altura / 2);
    for (let i = 0; i < 60; i += 1) { s = step(s, []); tela.passo(s); }
    const tropa = s.unidades.ordem.filter((id) => s.unidades.porId[id]!.lado === 0 && s.unidades.porId[id]!.tipo === 'bowman');
    const ver = (perfil: Perfil): unknown => {
      tela.mundo.enfeitar(ENFEITE[perfil]);
      tela.quadro({ tropa });
      const { gente, predios, placas, sinais, projeteis } = tela.mundo;
      return { gente: [...gente.vivos.keys()], predios: [...predios.naTela.keys()], placas: [...placas.noAlto], marcas: sinais.marcas, alcance: sinais.alcance.celulas, noAr: projeteis.noAr };
    };
    const alto = ver('alto');
    expect(ver('leve')).toEqual(alto);
    expect(ver('alto')).toEqual(alto);
  }, 30_000);
});
