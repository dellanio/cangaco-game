// K-ARTE-KIT-DO-GIBAO — as pecas da HUD existem, estao no manifesto com a origem, e a folha as corta onde o modelo diz que nao estica.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import cortes from '../../public/sertao-novo/gibao/cortes.json';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { vestir } from '../../tools/sertao/pele.mjs';

interface Peca { readonly largura: number; readonly altura: number; readonly corte?: readonly number[]; readonly cor?: readonly number[]; readonly luz?: readonly number[] }
const pecas = cortes as Readonly<Record<string, Peca>>;
const css = readFileSync('src/three/sertao/interface/gibao.css', 'utf8');
/** As pecas dos dois blocos da referencia, uma a uma. */
const PEDIDAS = [
  'titulo', 'recursos', 'janela', 'caixa', 'aba-viva', 'aba', 'cartao', 'cartao-vivo', 'aro', 'medalhao',
  'botao-terracota', 'botao-pergaminho', 'botao-escuro', 'botao-ferrugem', 'quadro-escuro', 'quadro-vivo', 'quadro-pergaminho', 'redondo',
  'barra-sol', 'barra-couro', 'cheio-verde', 'cheio-ambar', 'cheio-vermelho', 'trilho', 'pino', 'marcar', 'marcado', 'chave', 'chave-ligada', 'lista',
  'divisor-sol', 'divisor', 'cantoneira', 'contador', 'selo', 'cursor', 'seta',
  // K-TELA-HUD-GIBAO-REFINO: os oito recursos da barra
  'recurso-tabua', 'recurso-pedra', 'recurso-carvao', 'recurso-ouro', 'recurso-ferro', 'recurso-comida', 'recurso-armas', 'recurso-armaduras',
  // K-TELA-HUD-GIBAO-ENTALHE
  'grande-terracota', 'grande-pergaminho', 'grande-escuro', 'tira', 'folha',
];
/** O tamanho e o alfa, do cabecalho estendido do WebP (VP8X). */
function webp(arquivo: string): readonly [number, number, boolean] {
  const b = readFileSync(arquivo);
  expect(b.toString('latin1', 12, 16), arquivo).toBe('VP8X');
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1, ((b[20] ?? 0) & 0x10) !== 0];
}
const quatro = (n: readonly number[]): number[] => [n[0] ?? 0, n[1] ?? n[0] ?? 0, n[2] ?? n[0] ?? 0, n[3] ?? n[1] ?? n[0] ?? 0];

describe('K-ARTE-KIT-DO-GIBAO', () => {
  it('todas as pecas dos dois blocos existem, com o dobro do tamanho e fundo transparente', () => {
    expect(PEDIDAS.filter((p) => pecas[p] === undefined)).toEqual([]);
    for (const [nome, p] of Object.entries(pecas)) expect(webp(`public/sertao-novo/gibao/${nome}.webp`), nome).toEqual([p.largura * 2, p.altura * 2, true]);
  });
  it('a folha so aponta para o que existe, e cada arquivo diz de onde veio', () => {
    const urls = [...new Set([...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1] ?? ''))];
    expect(urls.length).toBeGreaterThan(30);
    expect(urls.filter((u) => !existsSync(`public${u}`))).toEqual([]);
    const doManifesto = new Map(manifesto.recursos.map((r) => [`/sertao-novo/${r.arquivo}`, r]));
    expect(urls.filter((u) => (doManifesto.get(u)?.licenca ?? '') === '')).toEqual([]);
    for (const r of manifesto.recursos.filter((x) => x.grupo === 'gibao')) expect([r.origem, r.creditos], r.id).toEqual(['modelo proprio, feito por script', 0]);
  });
  it('a peca que estica e cortada onde o modelo declara, e a troca de peca mantem o corte', () => {
    const usos = [...css.matchAll(/url\('\/sertao-novo\/gibao\/([\w-]+)\.webp'\) ([\d ]+) fill/g)];
    expect(usos.length).toBeGreaterThan(20);
    for (const [, nome = '', n = ''] of usos) expect(quatro(n.trim().split(/\s+/).map(Number)), nome).toEqual((pecas[nome]?.corte ?? []).map((x) => x * 2));
    for (const [de, para] of [['aba', 'aba-viva'], ['cartao', 'cartao-vivo'], ['quadro-escuro', 'quadro-vivo'], ['quadro-escuro', 'quadro-pergaminho'], ['botao-escuro', 'botao-terracota'], ['botao-escuro', 'botao-ferrugem'], ['botao-escuro', 'botao-pergaminho']] as const) expect(pecas[para]?.corte, para).toEqual(pecas[de]?.corte);
  });
  it('o couro e chocolate quente, o papel e claro e a peca acesa e terracota', () => {
    for (const nome of ['mesa', 'caixa', 'recursos', 'titulo', 'aba', 'quadro-escuro', 'botao-escuro']) {
      const [r = 0, g = 0, b = 0] = pecas[nome]?.cor ?? [];
      expect(r, `${nome}: vermelho`).toBeGreaterThan(50); expect(r, `${nome}: escuro`).toBeLessThan(110);
      expect(r / g, `${nome}: quente`).toBeGreaterThan(1.45); expect(g / b, `${nome}: sem roxo`).toBeGreaterThan(1.15);
    }
    for (const nome of ['cartao', 'cartao-vivo', 'botao-pergaminho', 'janela']) expect(Math.min(...(pecas[nome]?.cor ?? [0])), nome).toBeGreaterThan(150);
    for (const nome of ['aba-viva', 'quadro-vivo', 'botao-terracota']) { const [r = 0, , b = 255] = pecas[nome]?.cor ?? []; expect(r, nome).toBeGreaterThan(130); expect(b, nome).toBeLessThan(60); }
  });
  it('a luz vem de cima em toda peca de couro, e a costura repete em vez de esticar', () => {
    for (const nome of ['mesa', 'caixa', 'recursos', 'titulo', 'aba', 'aba-viva', 'quadro-escuro', 'quadro-vivo', 'botao-escuro', 'grande-escuro', 'grande-terracota']) {
      const [emCima = 0, embaixo = 1] = pecas[nome]?.luz ?? [];
      expect(emCima / embaixo, nome).toBeGreaterThan(1.08);
    }
    for (const nome of ['mesa', 'caixa', 'recursos', 'grande-escuro', 'grande-terracota']) {
      const usos = [...css.matchAll(new RegExp(`gibao/${nome}\\.webp'\\) [\\d ]+ fill / [\\dpx]+(?: [\\dpx]+)*( round stretch)?`, 'g'))];
      expect(usos.length, nome).toBeGreaterThan(0);
      expect(usos.every((u) => u[1] === ' round stretch'), nome).toBe(true);
    }
    // T05: a placa do nome saiu da partida, e a peca dela nao e mais usada pela folha
    expect(css).not.toContain('gibao/titulo.webp');
  });
  it('nenhuma letra da folha tem menos de 14 px, e a folha so vale na pagina nova', () => {
    const tamanhos = [...css.matchAll(/font(?:-size)?:[^;{}]*?(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
    expect(tamanhos.length).toBeGreaterThan(60);
    expect(Math.min(...tamanhos)).toBeGreaterThanOrEqual(14);
    const seletores = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face \{[^}]*\}/g, '').replace(/@media[^{]*\{/g, '').split('}').map((r) => (r.split('{')[0] ?? '').trim()).filter((x) => x !== '');
    expect(seletores.filter((x) => !x.startsWith('#gibao'))).toEqual([]);
    for (const pagina of ['index.html', 'three.html']) expect(readFileSync(pagina, 'utf8')).not.toContain('gibao');
    expect(vestir(readFileSync('src/ui/estilo.css', 'utf8'))).not.toContain('gibao');
  });
});
