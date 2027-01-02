// Uma familia de pecas (casas e mercadorias, ou plantas) num lote unico. Cada camada enche as pecas dela; quem monta o mundo
// manda tudo de uma vez.
import type { MeshDepthMaterial, MeshStandardMaterial, Scene } from 'three';
import type { Ambiente } from './ambiente';
import type { Modelo, Parte } from './glb';
import { LoteUnico, PIVOS } from './lote-unico';
import type { Malha } from './lote-unico';
import { criarMaterial, criarSombra } from './material';
import { TRECHOS_DA_PECA } from './peca';
import { RUMO_NO_PIVO } from './rumo';

export const PASSO_DA_PECA = 12;

/** O jeito de andar de cada parte movel, no quarto numero do pivo. O vertice (`materia/peca.ts`) usa os mesmos numeros. */
export const ANDAR = { parada: 0, giraDeFrente: 1, giraDeitada: 2, giraDeLado: 3, fole: 4, bandeira: 5, cabeca: 6, outraCabeca: 7, rabo: 8, toldo: 9, pendura: 10, massa: 11, feixe: 12, bateia: 13, tora: 14, lasca: 15, espiga: 16, corte: 17, racao: 18, rede: 19, cana: 20,
  pele: 21, tira: 22, haste: 23, cadinho: 24, barra: 25, gume: 26, peito: 27,
  caixa: 28, livro: 29, bandeja: 30, cesto: 31, sino: 32, selo: 33, balde: 34, alvo: 35 } as const;
const PELO_NOME: Readonly<Record<string, number>> = { bandeira: ANDAR.bandeira, fole: ANDAR.fole, vento: ANDAR.parada, cabeca: ANDAR.cabeca, 'outra-cabeca': ANDAR.outraCabeca, rabo: ANDAR.rabo, toldo: ANDAR.toldo, pendura: ANDAR.pendura, massa: ANDAR.massa, feixe: ANDAR.feixe, bateia: ANDAR.bateia, tora: ANDAR.tora, lasca: ANDAR.lasca, mo: ANDAR.giraDeitada, espiga: ANDAR.espiga, corte: ANDAR.corte, racao: ANDAR.racao, rede: ANDAR.rede, cana: ANDAR.cana,
  pele: ANDAR.pele, tira: ANDAR.tira, haste: ANDAR.haste, cadinho: ANDAR.cadinho, barra: ANDAR.barra, gume: ANDAR.gume, peito: ANDAR.peito,
  caixa: ANDAR.caixa, livro: ANDAR.livro, bandeja: ANDAR.bandeja, cesto: ANDAR.cesto, sino: ANDAR.sino, selo: ANDAR.selo, balde: ANDAR.balde, alvo: ANDAR.alvo };
/** O eixo vem nos eixos do Blender: x leste, y norte, z para cima. */
export function andarDaParte(p: Parte): number {
  const doNome = PELO_NOME[p.nome];
  if (doNome !== undefined) return doNome;
  const [x, y, z] = p.eixo;
  return Math.abs(y) > 0.5 ? ANDAR.giraDeFrente : Math.abs(z) > 0.5 ? ANDAR.giraDeitada : Math.abs(x) > 0.5 ? ANDAR.giraDeLado : ANDAR.parada;
}

export interface PecaDaFamilia { readonly nome: string; readonly modelo: Modelo; readonly sombra: boolean }

function pivosDe(m: Modelo): Float32Array {
  const f = new Float32Array(PIVOS * 4);
  for (const [n, p] of Object.entries(m.partes)) {
    const [x, y, z] = p.pivo;
    // o arquivo guarda o pivo nos eixos do Blender
    const andar = andarDaParte(p); const doBicho = andar >= ANDAR.cabeca && andar <= ANDAR.rabo;
    // o bicho olha para qualquer lado: o eixo em que a cabeca desce vai junto, como fracao de volta
    const volta = doBicho ? (Math.atan2(-p.eixo[1], p.eixo[0]) / (2 * Math.PI) + 1) % 1 : 0;
    f.set([x, z, -y, andar + volta * RUMO_NO_PIVO], Number(n) * 4);
  }
  return f;
}

export class FamiliaDePecas {
  private readonly lote: LoteUnico;
  private readonly material: MeshStandardMaterial;
  private readonly profundidade: MeshDepthMaterial;
  private readonly indices = new Map<string, number>();
  private sujo = true;

  constructor(cena: Scene, a: Ambiente, pecas: readonly PecaDaFamilia[], nome = 'pecas') {
    // so o que a peca usa: a mercadoria tambem traz osso, que aqui nao serve
    const malhas: Malha[] = pecas.map(({ modelo, sombra }) => ({ sombra, fixo: pivosDe(modelo), niveis: modelo.niveis.map((g) => {
      if (g.getAttribute('aOssos') === undefined) return g;
      const limpa = g.clone();
      limpa.deleteAttribute('aOssos');
      return limpa;
    }) }));
    pecas.forEach((p, i) => { this.indices.set(p.nome, i); });
    this.lote = new LoteUnico(malhas, PASSO_DA_PECA);
    this.material = criarMaterial('peca', a, TRECHOS_DA_PECA, { alphaToCoverage: true }, { ...this.lote.uniformes });
    this.profundidade = criarSombra('peca', a, TRECHOS_DA_PECA, { ...this.lote.uniformes });
    this.lote.entrar(cena, this.material, this.profundidade).name = nome;
  }
  /** O numero da peca, ou -1 quando o acervo nao a tem. */
  indice(nome: string): number { return this.indices.get(nome) ?? -1; }
  usar(peca: number, nivel: number): boolean {
    if (!this.lote.usar(peca, nivel)) return false;
    this.sujo = true;
    return true;
  }
  nivelDe(peca: number): number { return this.lote.nivelDe(peca); }
  quantas(peca: number): number { return this.lote.fileiras.quantas[peca]!; }
  limpar(peca: number): void { if (this.lote.fileiras.quantas[peca] === 0) return; this.lote.fileiras.quantas[peca] = 0; this.sujo = true; }
  por(peca: number, x: number, y: number, z: number, giro: number, obra: number, dano: number, ciclo: number, escala: number, r: number, g: number, b: number, extra: number): void {
    const i = this.lote.fileiras.proxima(peca);
    const d = this.lote.fileiras.dados[peca]!;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = giro;
    d[i + 4] = obra; d[i + 5] = dano; d[i + 6] = ciclo; d[i + 7] = escala;
    d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = extra;
    this.sujo = true;
  }
  juntar(peca: number, bloco: Float32Array, n: number): void { if (n > 0) { this.lote.fileiras.juntar(peca, bloco, n); this.sujo = true; } }
  enviar(): void { if (this.sujo) { this.sujo = false; this.lote.enviar(); } }
  get fatias(): LoteUnico['fatias'] { return this.lote.fatias; }
  descartar(): void { this.lote.descartar(); this.material.dispose(); this.profundidade.dispose(); }
}
