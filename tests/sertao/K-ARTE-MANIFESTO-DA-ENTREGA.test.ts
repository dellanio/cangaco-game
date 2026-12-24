// Do id do manifesto a malha que a placa recebe: cada modelo, em cada nivel de detalhe, uma copia no lote de verdade, e os triangulos contados.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { Scene } from 'three';
import { describe, expect, it, vi } from 'vitest';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { nascer } from '../../src/three/sertao/gente/corpo';
import { FamiliaDeGente } from '../../src/three/sertao/gente/familia-de-gente';
import { FamiliaDePecas } from '../../src/three/sertao/materia/familia-de-pecas';
import { lerGlb } from '../../src/three/sertao/materia/glb';
import type { Modelo } from '../../src/three/sertao/materia/glb';
import { abrirTela, acervoDoDisco, bytes } from './apoio';

interface Recurso { readonly id: string; readonly grupo: string; readonly nome: string; readonly arquivo: string; readonly triangulos?: readonly number[] }
const recursos = manifesto.recursos as readonly Recurso[];
const declarados = (grupo: string, nome: string): readonly number[] => recursos.find((r) => r.grupo === grupo && r.nome === nome)?.triangulos ?? [];

describe('K-ARTE-MANIFESTO-DA-ENTREGA', () => {
  it('o que esta na pasta e o que esta no manifesto, um para um', () => {
    const pasta = 'public/sertao-novo';
    const noDisco = readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
      .map((d) => path.relative(pasta, path.join(d.parentPath, d.name)).replaceAll('\\', '/')).filter((a) => a !== 'manifesto.json').sort();
    expect(recursos.map((r) => r.arquivo).sort()).toEqual(noDisco);
    for (const r of recursos) if (r.arquivo.endsWith('.glb')) expect(r.triangulos?.length, r.id).toBeGreaterThan(0);
  });

  it('casa, planta, mercadoria e cenario: a malha desenhada em cada nivel e a do arquivo', () => {
    const { mundo } = abrirTela(0, 30, 30);
    const acervo = acervoDoDisco();
    for (const grupo of ['predios', 'plantas', 'mercadorias', 'cenario'] as const) {
      const modelos: [string, Modelo][] = [...acervo[grupo]];
      expect(modelos.length, grupo).toBeGreaterThan(0);
      const familia = new FamiliaDePecas(new Scene(), mundo.ambiente, modelos.map(([nome, modelo]) => ({ nome, modelo, sombra: true })));
      for (const [nome] of modelos) {
        const i = familia.indice(nome);
        declarados(grupo, nome).forEach((quantos, nivel) => {
          familia.usar(i, nivel);
          familia.limpar(i);
          familia.por(i, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 0);
          familia.enviar();
          expect(familia.fatias, `${grupo}/${nome}, nivel ${String(nivel)}`).toEqual({ cor: 1, sombra: 1, triangulos: quantos, triangulosDaSombra: quantos });
        });
        familia.limpar(i);
      }
      familia.descartar();
    }
  });

  it('a gente tambem: vinte e nove corpos, tres niveis', () => {
    const { mundo } = abrirTela(0, 30, 30);
    const { gente, poses } = acervoDoDisco();
    const familia = new FamiliaDeGente(new Scene(), mundo.ambiente, { value: 1 }, gente, poses.pe);
    const parado = { clipe: null, recarga: null, x: 0, z: 0, giro: 0, carga: null, ferramenta: true };
    for (const [nome, m] of gente) {
      const montado = m.familia === 'montado';
      const corpo = nascer('u1', nome, 0, montado ? 'montado' : 'pe', montado ? 'monta' : m.jeito ?? 'civil', parado, poses[montado ? 'montado' : 'pe'].clipes);
      const niveis = declarados('gente', nome);
      expect(niveis, nome).toHaveLength(3);
      niveis.forEach((quantos, nivel) => {
        familia.usar(nivel); familia.limpar(); familia.por(nome, corpo); familia.enviar();
        expect(familia.fatias.triangulos, `${nome}, nivel ${String(nivel)}`).toBe(quantos);
      });
    }
    familia.descartar();
  });

  it('arquivo estragado e erro com o nome da peca, nunca uma caixa no lugar', () => {
    const [bom] = recursos.filter((r) => r.grupo === 'predios');
    const inteiro = bytes(bom!.arquivo);
    expect(() => lerGlb(new ArrayBuffer(8), 'predios/mill')).toThrow(/predios\/mill/);
    const torto = inteiro.slice(); torto[0] = 0;
    expect(() => lerGlb(torto.buffer, bom!.id)).toThrow(new RegExp(bom!.id));
  });

  it('arquivo que nao chega diz o nome da peca, na rede caida e no 404', async () => {
    const { carregarModelo } = await import('../../src/three/sertao/materia/glb');
    const { carregarPoses } = await import('../../src/three/sertao/gente/poses');
    const { carregarTexturas } = await import('../../src/three/sertao/materia/texturas');
    const pedidos = [['predios/mill', () => carregarModelo('/predios/mill.glb', 'predios/mill')], ['montado', () => carregarPoses('/gente/montado.poses', 'montado')], ['/texturas/', () => carregarTexturas('/texturas/', 4)]] as const;
    try {
      for (const [nome, pedir] of pedidos) {
        vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
        await expect(pedir(), `${nome}, rede caida`).rejects.toThrow(nome);
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: false, status: 404 }));
        await expect(pedir(), `${nome}, 404`).rejects.toThrow(nome);
      }
    } finally { vi.unstubAllGlobals(); }
  });
});
