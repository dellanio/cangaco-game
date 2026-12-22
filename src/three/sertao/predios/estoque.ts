// O estoque a vista: cada predio mostra na frente o que tem e o que produziu, e a obra mostra a tabua e a pedra que ja chegaram.
// Quem escolhe o que aparece e `src/render/pilhas.ts` (regra pura, a mesma da tela antiga); aqui so se empilha.
import type { Scene } from 'three';
import { materialNaObra, mercadoriasDoEstoque, TETO_DA_PILHA } from '../../../render/pilhas';
import { gameData } from '../../../sim/data';
import { custoDoPredio } from '../../../sim/obra';
import { ID_DA_BODEGA, ID_DO_ARMAZEM } from '../../../sim/state';
import type { GameState, Predio } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { Ambiente } from '../materia/ambiente';
import type { Ancora } from '../materia/glb';
import { LoteDePeca } from '../materia/lote-de-peca';
import type { Alturas } from '../mundo/alturas';
import { acasoDe } from '../gente/corpo';
import type { PredioNaTela } from './camada';

const TETO = 260;
/** Largura que uma pilha pode ocupar diante da casa, em celulas. */
const LARGO_DA_PILHA = 0.36;
const BICHOS: ReadonlySet<string> = new Set(['pigs', 'horses']);
const VAGAS_DO_ARMAZEM = 4;
/** No jirau do armazem cabem quatro pilhas lado a lado se cada uma encolher um pouco. */
const NO_ARMAZEM = 0.74;
const CONTEXTO = {
  mercadorias: gameData.economia.mercadorias,
  receitas: Object.fromEntries(Object.entries(gameData.producao.receitas).flatMap(([id, r]) => (r === undefined ? [] : [[id, {
    entra: Object.keys(r.entra), sai: Object.keys(r.sai), colheita: null,
  }]]))),
  materiaisDaObra: {}, idDoArmazem: ID_DO_ARMAZEM, idDaBodega: ID_DA_BODEGA, comidas: gameData.economia.grupos.comida,
} as const;
const CUSTOS = new Map(gameData.predios.map((p) => [p.id, custoDoPredio(p)]));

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

export interface Estoque {
  /** Centros das pilhas, para a sombra de contato: x, z alternados. */
  readonly chao: number[];
  sincronizar(estado: GameState, naTela: ReadonlyMap<string, PredioNaTela>, forcar: boolean): void;
  desenhar(pxPorCelula: number): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarEstoque(cena: Scene, a: Ambiente, acervo: Acervo, alturas: Alturas): Estoque {
  const lotes = new Map<string, LoteDePeca>();
  const medidas = new Map<string, { readonly largo: number; readonly fundo: number; readonly alto: number }>();
  for (const [id, m] of acervo.mercadorias) {
    lotes.set(id, new LoteDePeca(cena, a, m, TETO, false));
    const g = m.niveis[0]!;
    g.computeBoundingBox();
    const b = g.boundingBox!;
    medidas.set(id, { largo: b.max.x - b.min.x, fundo: b.max.z - b.min.z, alto: b.max.y - b.min.y });
  }
  const memoria = new Map<string, (string | null)[]>();
  const chao: number[] = [];
  let lista: { readonly v: PredioNaTela; readonly pilhas: Pilha[] }[] = [];
  let chave = '';
  let sujo = true;
  let nivel = -1;
  function encher(): void {
    for (const l of lotes.values()) l.limpar();
    chao.length = 0;
    for (const { v, pilhas } of lista) {
      const ancoras = acervo.predios.get(v.tipo)?.ancoras ?? {};
      for (const p of pilhas) {
        const lote = lotes.get(p.mercadoria); const m = medidas.get(p.mercadoria);
        if (lote === undefined || m === undefined) continue;
        const c = ancoras[p.onde] ?? pontoPadrao(p.onde, v.lote.x1 - v.lote.x0, v.lote.z1 - v.lote.z0);
        const x = v.cx + c.x; const z = v.cz + c.z;
        const y = alturas.em(v.cx, v.cz) + c.y;
        const bicho = BICHOS.has(p.mercadoria);
        const n = bicho ? Math.min(2, p.n) : p.n;
        const t = v.tipo === ID_DO_ARMAZEM ? NO_ARMAZEM : 1;
        const porFileira = bicho ? 2 : Math.max(1, Math.round(LARGO_DA_PILHA / Math.max(0.05, m.largo * t)));
        if (c.y < 0.1) chao.push(x, z);
        for (let i = 0; i < n; i += 1) {
          const camada = Math.floor(i / porFileira);
          const nesta = Math.min(porFileira, n - camada * porFileira);
          const u = (i % porFileira) - (nesta - 1) / 2;
          const s = acasoDe(`${v.id}${p.onde}${i}`);
          lote.por(x + u * m.largo * t * 1.04, y + (bicho ? 0 : camada * m.alto * t * 0.88), z + (s - 0.5) * 0.05, bicho ? 0.2 : (s - 0.5) * 0.3, 1, 0, 0, t, 1, 1, 1, 0);
        }
      }
    }
    for (const l of lotes.values()) l.enviar();
  }
  return {
    chao,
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
      if (n !== nivel) { nivel = n; for (const l of lotes.values()) l.usar(n); sujo = true; }
      if (sujo) { sujo = false; encher(); }
    },
    reiniciar() { memoria.clear(); lista = []; chave = ''; sujo = true; },
    descartar() { for (const l of lotes.values()) l.descartar(); lotes.clear(); },
  };
}
