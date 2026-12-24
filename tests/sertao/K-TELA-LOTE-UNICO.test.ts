/**
 * K-TELA-LOTE-UNICO — uma chamada por familia, e nada nasce por ator. Aceite no BUILD_PLAN.md (Fase K, bloco B4).
 * A placa so recebe tres coisas: a lista de fatias, a textura das copias e o bloco de vertices. O teste le as tres como o vertice
 * le (`acharCopia`, em materia/lote-unico.ts) e confere com o que as camadas pediram.
 */
import type { BufferGeometry, DataTexture, InstancedBufferGeometry, Mesh, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { step } from '../../src/sim/tick';
import type { GameState } from '../../src/sim/state';
import type { LoteUnico } from '../../src/three/sertao/materia/lote-unico';
import type { Modelo } from '../../src/three/sertao/materia/glb';
import { Retalhos } from '../../src/three/sertao/materia/retalho';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { DEGRAUS, nivelDeDetalhe } from '../../src/three/sertao/nucleo/detalhe';
import { abrirTela, acervoDoDisco } from './apoio';
import type { Tela } from './apoio';

interface Passe { readonly contagens: Int32Array; readonly comecos: Int32Array; readonly copias: Int32Array; readonly n: number }
/** O que so a placa enxerga: aberto aqui para o teste poder ler como ela. */
interface PorDentro { readonly cor: Passe; readonly sombra: Passe; readonly textura: DataTexture; readonly geometria: InstancedBufferGeometry; readonly malha: Mesh }

const LARGURA = 1024;
const lotesDa = (cena: Scene): LoteUnico[] => {
  const achados: LoteUnico[] = [];
  cena.traverse((o) => { const l = (o as Mesh).userData['lote'] as LoteUnico | undefined; if (l !== undefined) achados.push(l); });
  return achados;
};
const porDentro = (l: LoteUnico): PorDentro => l as unknown as PorDentro;

const andar = (s: GameState, n: number): GameState => { let atual = s; for (let i = 0; i < n; i += 1) atual = step(atual, [], gameData); return atual; };
/** Sem nevoa: o mato so nasce onde o lado ja foi, e aqui interessa a vista cheia. */
const { descoberto: _nevoa, ...cena } = andar(criarRecorte(1), 60);
/** Os modelos de cada familia, na ordem em que o mundo as monta. */
const familias = (): { readonly nome: string; readonly modelos: readonly Modelo[] }[] => {
  const a = acervoDoDisco();
  return [
    { nome: 'plantas', modelos: [...a.plantas.values()] }, { nome: 'casas', modelos: [...a.predios.values(), ...a.mercadorias.values(), ...a.cenario.values()] },
    { nome: 'gente', modelos: [...a.gente.values()] }, { nome: 'cargas', modelos: [...a.mercadorias.values()] },
  ];
};
/** A vista acompanha a vila: com numero fixo, a passada do mundo deslocado olharia para o mato vazio. */
const centro = naVila(36.5, 36.5);
const naTela = (px: number): Tela => { const t = abrirTela(0, centro.gx, centro.gy, px); t.passo(cena); t.quadro(); return t; };

describe('K-TELA-LOTE-UNICO — o que a placa le e o que as camadas pediram', () => {
  it.each([80, 44, 22])('a %i px: cada copia sai com a malha, o nivel e os numeros dela, na cor e na sombra', (px) => {
    const lotes = lotesDa(naTela(px).cena);
    expect(lotes).toHaveLength(familias().length);
    let copiasVistas = 0; const niveis = new Set<number>();
    lotes.forEach((lote, k) => {
      const { modelos, nome } = familias()[k] as { nome: string; modelos: readonly Modelo[] };
      const { cor, sombra, textura, geometria } = porDentro(lote);
      const texels = textura.image.data as unknown as Float32Array;
      const indice = geometria.index!; const posicoes = geometria.getAttribute('position');
      expect(lote.fileiras.dados, nome).toHaveLength(modelos.length);
      const desenhadas = new Int32Array(modelos.length);
      for (let f = 0; f < cor.n; f += 1) {
        const [primeira, m] = [texels[f * 4] as number, texels[f * 4 + 1] as number];
        const copias = cor.copias[f] as number;
        expect(desenhadas[m], `${nome}: a malha ${String(m)} numa fatia so`).toBe(0);
        desenhadas[m] = copias;
        // a malha e o nivel: os triangulos da fatia tem de ser, ponto a ponto, os do arquivo daquele nivel
        const nivel = lote.nivelDe(m); niveis.add(nivel);
        const g = (modelos[m] as Modelo).niveis[nivel] as BufferGeometry;
        expect(cor.contagens[f], `${nome} ${String(m)}`).toBe(g.index!.count);
        const comeco = (cor.comecos[f] as number) / 4; const doArquivo = g.getAttribute('position');
        for (let i = 0; i < g.index!.count; i += 97) {
          const [aqui, la] = [indice.array[comeco + i] as number, g.index!.array[i] as number];
          expect([posicoes.getX(aqui), posicoes.getY(aqui), posicoes.getZ(aqui)]).toEqual([doArquivo.getX(la), doArquivo.getY(la), doArquivo.getZ(la)]);
        }
        // os numeros: o que o vertice da copia `i` busca e o que a camada escreveu para ela
        const de = LARGURA * 4 + primeira * lote.passo;
        expect(texels.subarray(de, de + copias * lote.passo)).toEqual((lote.fileiras.dados[m] as Float32Array).subarray(0, copias * lote.passo));
        copiasVistas += copias;
      }
      expect([...desenhadas], nome).toEqual([...lote.fileiras.quantas]);
      // a sombra usa as mesmas fatias, com o mesmo numero: e por ele que o vertice acha a copia. A gente a faz com a malha do nivel seguinte
      for (let f = 0; f < sombra.n; f += 1) {
        const m = texels[f * 4 + 1] as number; const nivel = lote.nivelDaSombra(m);
        expect(nivel, nome).toBe(nome === 'gente' || nome === 'cargas' ? Math.min(lote.nivelDe(m) + 1, 2) : lote.nivelDe(m));
        const g = (modelos[m] as Modelo).niveis[nivel] as BufferGeometry;
        expect([sombra.contagens[f], sombra.copias[f]]).toEqual([g.index!.count, cor.copias[f]]);
        const comeco = (sombra.comecos[f] as number) / 4; const [aqui, la] = [indice.array[comeco] as number, g.index!.array[0] as number];
        expect([posicoes.getX(aqui), posicoes.getY(aqui), posicoes.getZ(aqui)]).toEqual([g.getAttribute('position').getX(la), g.getAttribute('position').getY(la), g.getAttribute('position').getZ(la)]);
      }
    });
    expect(copiasVistas).toBeGreaterThan(300);
    if (px === 22) expect(Math.max(...niveis)).toBe(2);
    if (px === 80) expect(niveis.has(0)).toBe(true);
  });

  it('quem faz sombra a manda, e so a mercadoria no chao fica sem ela', () => {
    const [plantas, casas, gente] = lotesDa(naTela(44).cena) as [LoteUnico, LoteUnico, LoteUnico];
    expect(porDentro(gente).sombra.n).toBe(porDentro(gente).cor.n);
    expect(porDentro(plantas).sombra.n).toBeGreaterThan(0);
    const { sombra, textura } = porDentro(casas); const doPredio = acervoDoDisco().predios.size;
    for (let f = 0; f < sombra.n; f += 1) expect((textura.image.data as unknown as Float32Array)[f * 4 + 1]).toBeLessThan(doPredio);
    expect(sombra.n).toBeGreaterThan(3);
  });

  it('o nivel tem folga: na beira da troca ele nao fica indo e voltando', () => {
    const degraus = DEGRAUS.pessoa;
    // desce ao cruzar 36 px e so volta 12% acima: entre 36 e 40,3 px fica o que estava
    expect([nivelDeDetalhe(35.9, 0, degraus), nivelDeDetalhe(36.1, 0, degraus)]).toEqual([1, 0]);
    expect([nivelDeDetalhe(36.1, 1, degraus), nivelDeDetalhe(40.2, 1, degraus), nivelDeDetalhe(40.4, 1, degraus)]).toEqual([1, 1, 0]);
  });
});

describe('K-TELA-LOTE-UNICO — nada nasce por ator', () => {
  it('depois de aquecido, cem quadros usam os mesmos blocos de memoria', () => {
    const t = naTela(44);
    const lotes = lotesDa(t.cena);
    let s = cena;
    for (let i = 0; i < 20; i += 1) { s = step(s, [], gameData); t.passo(s); t.quadro(); }
    const blocos = lotes.map((l) => [porDentro(l).textura, porDentro(l).textura.image.data, ...l.fileiras.dados]);
    for (let i = 0; i < 100; i += 1) { if (i % 6 === 0) { s = step(s, [], gameData); t.passo(s); } t.quadro(); }
    lotes.forEach((l, k) => {
      const agora = [porDentro(l).textura, porDentro(l).textura.image.data, ...l.fileiras.dados];
      expect(agora.every((b, i) => b === blocos[k]?.[i]), `lote ${String(k)}`).toBe(true);
    });
  });
});

describe('K-TELA-LOTE-UNICO — mudanca pequena sobe so o retalho dela', () => {
  /** A placa recebeu tudo: o que o Three chama depois de subir a textura. */
  const subiu = (t: DataTexture): void => { t.clearUpdateRanges(); (t.onUpdate as unknown as (() => void) | null)?.(); };
  const bytesPendentes = (t: DataTexture): number => {
    const porPonto = (t.image.data as Uint8Array).BYTES_PER_ELEMENT;
    return t.updateRanges.length === 0 ? 0 : t.updateRanges.reduce((s, r) => s + r.count * porPonto, 0);
  };
  it('uma rua nova nao reenvia a textura do mapa inteiro', () => {
    const t = naTela(44);
    const [solo, alturas] = t.mundo.chaoPintado() as [DataTexture, DataTexture];
    subiu(solo); subiu(alturas);
    const antes = solo.version;
    // a rua entra na regra como entra no jogo: no estado, e a vista local a aprende
    const livre = cena.estradas === undefined ? [] : Object.keys(cena.estradas);
    const [gx, gy] = (livre[0] ?? '30,34').split(',').map(Number) as [number, number];
    const nova = `${String(gx)},${String(gy + 1)}`;
    t.passo({ ...cena, estradas: { ...cena.estradas, [nova]: Object.values(cena.estradas)[0] as never } });
    expect(solo.version).toBeGreaterThan(antes);
    const inteira = (solo.image.data as Uint8Array).byteLength;
    expect(bytesPendentes(solo)).toBeGreaterThan(0);
    expect(bytesPendentes(solo)).toBeLessThan(inteira / 1000);
    expect(bytesPendentes(alturas)).toBe(0);
  });
  it('antes da primeira subida, o retalho nao substitui a textura inteira', () => {
    const textura = { image: { width: 8, height: 8 }, updateRanges: [] as { start: number; count: number }[], needsUpdate: false, onUpdate: null as (() => void) | null, clearUpdateRanges() { this.updateRanges.length = 0; }, addUpdateRange(start: number, count: number) { this.updateRanges.push({ start, count }); } };
    const r = new Retalhos(textura as unknown as DataTexture);
    r.subir(1, 1, 3, 3);
    expect([textura.updateRanges.length, r.pendente]).toEqual([0, 64]);
    textura.onUpdate?.();
    r.subir(1, 1, 3, 3);
    expect(textura.updateRanges).toEqual([{ start: 36, count: 8 }, { start: 68, count: 8 }]);
    expect(r.pendente).toBe(4);
  });
  it('o retalho das alturas, de dois canais, cai na linha e na coluna dele pela conta do Three', () => {
    const t = abrirTela(0, 30, 34);
    const alturas = t.mundo.chaoPintado()[1] as DataTexture;
    subiu(alturas);
    const { width: w } = alturas.image;
    t.mundo.alturas.aplainar([{ x0: 40, z0: 50, x1: 43, z1: 53 }]);
    expect(alturas.updateRanges.length).toBeGreaterThan(0);
    // `updateTexture` divide por quatro, tenha a textura os canais que tiver
    const [colunas, linhas] = [new Set<number>(), new Set<number>()];
    for (const { start, count } of alturas.updateRanges) { const de = Math.floor(start / 4); linhas.add(Math.floor(de / w)); colunas.add(de % w); colunas.add((de % w) + Math.ceil(count / 4) - 1); }
    // o lote vai de 80 a 86 na horizontal e de 100 a 106 na vertical, em amostras, e a beira dele passa de uma celula
    for (const [vistos, de, ate] of [[colunas, 80, 86], [linhas, 100, 106]] as const) {
      expect(Math.min(...vistos)).toBeGreaterThanOrEqual(de - 3); expect(Math.min(...vistos)).toBeLessThanOrEqual(de);
      expect(Math.max(...vistos)).toBeLessThanOrEqual(ate + 3); expect(Math.max(...vistos)).toBeGreaterThanOrEqual(ate);
    }
  });
});
