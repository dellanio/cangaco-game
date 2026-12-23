// O estoque a vista: cada predio mostra na frente o que tem e o que produziu, e a obra mostra a tabua e a pedra que ja chegaram.
// Quem escolhe o que aparece e `src/render/pilhas.ts` (regra pura, a mesma da tela antiga); aqui so se empilha.
import { materialNaObra, mercadoriasDoEstoque, TETO_DA_PILHA } from '../../../render/pilhas';
import { gameData } from '../../../sim/data';
import { custoDoPredio } from '../../../sim/obra';
import { ID_DA_BODEGA, ID_DO_ARMAZEM, ID_DO_QUARTEL } from '../../../sim/state';
import type { GameState, Predio } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { Ancora } from '../materia/glb';
import type { FamiliaDePecas } from '../materia/familia-de-pecas';
import type { Alturas } from '../mundo/alturas';
import { acasoDe } from '../gente/corpo';
import type { PredioNaTela } from './camada';

/** Largura que uma pilha pode ocupar diante da casa, em celulas. */
const LARGO_DA_PILHA = 0.36;
export const BICHOS: ReadonlySet<string> = new Set(['pigs', 'horses']);
const VAGAS_DO_ARMAZEM = 4;
/** No jirau do armazem cabem quatro pilhas lado a lado se cada uma encolher um pouco. */
export const NO_ARMAZEM = 0.74;
const CONTEXTO = {
  mercadorias: gameData.economia.mercadorias,
  receitas: Object.fromEntries(Object.entries(gameData.producao.receitas).flatMap(([id, r]) => (r === undefined ? [] : [[id, {
    entra: Object.keys(r.entra), sai: Object.keys(r.sai), colheita: null,
  }]]))),
  materiaisDaObra: {}, idDoArmazem: ID_DO_ARMAZEM, idDaBodega: ID_DA_BODEGA, comidas: gameData.economia.grupos.comida,
} as const;
const CUSTOS = new Map(gameData.predios.map((p) => [p.id, custoDoPredio(p)]));
/** Tudo o que o quartel pede, cada arma sempre no mesmo canto do terreiro. */
export const ARMAS_DO_QUARTEL: readonly string[] = [...new Set(gameData.unidades.militares.tipos.flatMap((t) => t.requisitos ?? []))];
/** Quantos pontos de cada lado tem a casa que guarda sem produzir (a feira e a maior). */
const PONTOS_SEM_RECEITA = 3;

/** Quantas pecas lado a lado cabem na largura de uma pilha. Bicho anda aos pares. */
export const porFileira = (largoDaPeca: number, bicho: boolean): number => (bicho ? 2 : Math.max(1, Math.round(LARGO_DA_PILHA / Math.max(0.05, largoDaPeca))));

export interface Pilha { readonly mercadoria: string; readonly n: number; readonly onde: string }

/** As mercadorias do armazem nas vagas: quem ja tinha vaga fica nela, para a pilha nao pular de lugar a cada entrega. */
export function vagasDoArmazem(p: Predio, antes: readonly (string | null)[]): (string | null)[] {
  if (p.estado !== 'completo') return [];
  const total = (m: string): number => (p.estoque.entrada[m] ?? 0) + (p.estoque.saida[m] ?? 0);
  const maiores = gameData.economia.mercadorias.filter((m) => total(m) > 0).sort((a, b) => total(b) - total(a)).slice(0, VAGAS_DO_ARMAZEM);
  const vagas = Array.from({ length: VAGAS_DO_ARMAZEM }, (_, i) => { const m = antes[i]; return m != null && maiores.includes(m) ? m : null; });
  for (const m of maiores) if (!vagas.includes(m)) vagas[vagas.indexOf(null)] = m;
  return vagas;
}

/** O que cada ponto do predio mostra agora. `vagas` e a memoria do armazem. */
export function pilhasDaCasa(p: Predio, vagas: readonly (string | null)[]): Pilha[] {
  const pilhas: Pilha[] = [];
  const por = (mercadoria: string, q: number, onde: string): void => { if (q > 0) pilhas.push({ mercadoria, n: Math.min(q, TETO_DA_PILHA), onde }); };
  if (p.estado !== 'completo') {
    materialNaObra(p, CUSTOS.get(p.tipo) ?? {}, gameData.construcao.hpPorMaterialEntregue).forEach(([m, q], i) => { por(m, q, `obra${i}`); });
    return pilhas;
  }
  if (p.tipo === ID_DO_ARMAZEM) {
    vagas.forEach((m, i) => { if (m !== null) por(m, (p.estoque.entrada[m] ?? 0) + (p.estoque.saida[m] ?? 0), `estoque${i}`); });
    return pilhas;
  }
  if (p.tipo === ID_DO_QUARTEL) {
    ARMAS_DO_QUARTEL.forEach((m, i) => { por(m, p.estoque.entrada[m] ?? 0, `entrada${i}`); });
    return pilhas;
  }
  // a escola guarda ouro, a torre guarda pedra e a feira guarda o que troca: sem receita, vale o que esta na gaveta
  if (p.tipo !== ID_DA_BODEGA && gameData.producao.receitas[p.tipo] === undefined) {
    for (const lado of ['entrada', 'saida'] as const) {
      gameData.economia.mercadorias.filter((m) => (p.estoque[lado][m] ?? 0) > 0).slice(0, PONTOS_SEM_RECEITA).forEach((m, i) => { por(m, p.estoque[lado][m] ?? 0, `${lado}${i}`); });
    }
    return pilhas;
  }
  const { entrada, saida } = mercadoriasDoEstoque(p, CONTEXTO);
  entrada.forEach(([m, q], i) => { por(m, q, `entrada${i}`); });
  saida.forEach(([m, q], i) => { por(m, q, `saida${i}`); });
  return pilhas;
}

/** Sem ancora no modelo, a pilha fica na frente do lote: o que entra a oeste da porta, o que sai a leste. Nunca no meio. */
export function pontoPadrao(onde: string, largo: number, fundo: number): Ancora {
  const i = Number(onde.at(-1));
  const leste = onde.startsWith('saida') || onde === 'obra1';
  const fila = onde.startsWith('obra') ? 0 : i;
  return { x: (largo / 2 - 0.3) * (leste ? 1 : -1), y: 0, z: fundo / 2 - 0.28 - 0.32 * fila };
}

/** Folga da passagem de cada lado do meio da porta, e quanto a pilha pode passar da beira do lote. */
const PASSAGEM = 0.13;
const SOBRA = { x: 0.12, z: 0.06 } as const;
/** Onde a pilha fica de verdade, e em que tamanho: o ponto do modelo, trazido para dentro do lote e para fora da porta quando a
 *  mercadoria e grande demais para ele. A feira troca de tudo: um ferrao tem uma celula e meia, e um cavalo quase isso de fundo. */
export function encaixe(c: Ancora, peca: { readonly largo: number; readonly fundo: number }, bicho: boolean, escala: number, lote: readonly [number, number], porta: Ancora | undefined): { x: number; z: number; escala: number; fileira: number } {
  const fileira = porFileira(peca.largo * escala, bicho);
  let meia = (fileira * peca.largo * escala * 1.04) / 2;
  if (porta !== undefined && c.y < 0.5 && c.z > porta.z) {
    const livre = Math.abs(c.x - porta.x) - PASSAGEM;
    if (meia > livre) { escala *= livre / meia; meia = livre; }
  }
  const [bx, bz] = [lote[0] / 2 + SOBRA.x - meia, lote[1] / 2 + SOBRA.z - (peca.fundo * escala) / 2];
  return { x: Math.min(bx, Math.max(-bx, c.x)), z: Math.min(bz, Math.max(-bz, c.z)), escala, fileira };
}

export interface Estoque {
  /** Centros das pilhas, para a sombra de contato: x, z alternados. */
  readonly chao: number[];
  /** As pilhas desenhadas e onde ficou o meio de cada uma, em celulas do mapa. Para teste e diagnostico. */
  readonly aVista: readonly { readonly predio: string; readonly mercadoria: string; readonly n: number; readonly x: number; readonly z: number }[];
  sincronizar(estado: GameState, naTela: ReadonlyMap<string, PredioNaTela>, forcar: boolean): void;
  desenhar(pxPorCelula: number): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarEstoque(familia: FamiliaDePecas, acervo: Acervo, alturas: Alturas): Estoque {
  const pecas = new Map<string, number>();
  const medidas = new Map<string, { readonly largo: number; readonly fundo: number; readonly alto: number }>();
  for (const [id, m] of acervo.mercadorias) {
    pecas.set(id, familia.indice(id));
    const g = m.niveis[0]!;
    g.computeBoundingBox();
    const b = g.boundingBox!;
    medidas.set(id, { largo: b.max.x - b.min.x, fundo: b.max.z - b.min.z, alto: b.max.y - b.min.y });
  }
  const memoria = new Map<string, (string | null)[]>();
  const chao: number[] = [];
  const aVista: { predio: string; mercadoria: string; n: number; x: number; z: number }[] = [];
  let lista: { readonly v: PredioNaTela; readonly pilhas: Pilha[] }[] = [];
  let chave = '';
  let sujo = true;
  let nivel = -1;
  function encher(): void {
    for (const i of pecas.values()) familia.limpar(i);
    chao.length = 0; aVista.length = 0;
    for (const { v, pilhas } of lista) {
      const ancoras = acervo.predios.get(v.tipo)?.ancoras ?? {};
      const lote = [v.lote.x1 - v.lote.x0, v.lote.z1 - v.lote.z0] as const;
      for (const p of pilhas) {
        const peca = pecas.get(p.mercadoria); const m = medidas.get(p.mercadoria);
        if (peca === undefined || m === undefined) continue;
        const c = ancoras[p.onde] ?? pontoPadrao(p.onde, ...lote);
        const y = alturas.em(v.cx, v.cz) + c.y;
        const bicho = BICHOS.has(p.mercadoria);
        const n = bicho ? Math.min(2, p.n) : p.n;
        // na obra a porta ainda nao existe
        const { x: dx, z: dz, escala: t, fileira } = encaixe(c, m, bicho, v.tipo === ID_DO_ARMAZEM ? NO_ARMAZEM : 1, lote, p.onde.startsWith('obra') ? undefined : ancoras['porta']);
        const x = v.cx + dx; const z = v.cz + dz;
        if (c.y < 0.1) chao.push(x, z);
        aVista.push({ predio: v.id, mercadoria: p.mercadoria, n, x, z });
        for (let i = 0; i < n; i += 1) {
          const camada = Math.floor(i / fileira);
          const nesta = Math.min(fileira, n - camada * fileira);
          const u = (i % fileira) - (nesta - 1) / 2;
          const s = acasoDe(`${v.id}${p.onde}${i}`);
          familia.por(peca, x + u * m.largo * t * 1.04, y + (bicho ? 0 : camada * m.alto * t * 0.88), z + (s - 0.5) * 0.05, bicho ? 0.2 : (s - 0.5) * 0.3, 1, 0, 0, t, 1, 1, 1, 0);
        }
      }
    }
  }
  return {
    chao, aVista,
    sincronizar(estado, naTela, forcar) {
      lista = [];
      let nova = '';
      for (const v of naTela.values()) {
        const p = estado.predios.porId[v.id];
        if (p === undefined) continue;
        if (p.tipo === ID_DO_ARMAZEM) memoria.set(v.id, vagasDoArmazem(p, memoria.get(v.id) ?? []));
        const pilhas = pilhasDaCasa(p, memoria.get(v.id) ?? []);
        if (pilhas.length === 0) continue;
        lista.push({ v, pilhas });
        nova += v.id;
        for (const q of pilhas) nova += `${q.onde}${q.mercadoria}${q.n}`;
      }
      if (nova !== chave || forcar) { chave = nova; sujo = true; }
    },
    desenhar(px) {
      const n = px >= 96 ? 0 : px >= 40 ? 1 : 2;
      if (n !== nivel) { nivel = n; for (const i of pecas.values()) familia.usar(i, n); sujo = true; }
      if (sujo) { sujo = false; encher(); }
    },
    reiniciar() { memoria.clear(); lista = []; chave = ''; sujo = true; },
    descartar() { lista = []; },
  };
}
