// A paisagem de cada fase, do dado (`data/paisagem-da-campanha.json`) a lista de pecas. Funcao do mapa, sem Three e sem estado: a
// mesma fase da sempre as mesmas pecas nos mesmos lugares, e nenhuma celula do jogo muda por causa dela.
import paisagens from '../../../../data/paisagem-da-campanha.json';

export interface PecaDaPaisagem {
  readonly peca: string;
  /** O centro, em celulas. */
  readonly x: number;
  readonly z: number;
  readonly giro: number;
  /** As celulas que ela ocupa: e por elas que se sabe se o lado local conhece o lugar. */
  readonly celulas: readonly (readonly [number, number])[];
  readonly tinta: readonly [number, number, number];
  /** Fica onde se anda, e some debaixo de casa, rua e roca. */
  readonly rasteira: boolean;
  /** O pano de muro a que ela pertence: as pecas do mesmo pano tem o alto na mesma linha. -1 fora de muro. */
  readonly pano: number;
}
export type Trilha = readonly (readonly [number, number])[];
export interface Paisagem {
  readonly pecas: readonly PecaDaPaisagem[];
  readonly trilhas: readonly Trilha[];
  /** As sacas do ancoradouro, na ordem em que embarcam. */
  readonly sacas: readonly PecaDaPaisagem[];
  readonly temPortao: boolean;
  /** Quanto o lugar e verde por natureza, de 0 (caatinga) a 1 (brejo): o capim fica cheio e nao seca de todo. */
  readonly vico: number;
  /** O modelo da planta nesta fase. `daAgua`: celulas ate a agua mais perto. */
  planta(especie: string, daAgua: number): string;
}

type Ponto = readonly number[];
interface PlantaNoDado { readonly especie: string; readonly vira: string; readonly aguaAte?: number }
interface FaseNoDado {
  readonly plantas?: readonly PlantaNoDado[];
  readonly trilhas?: readonly (readonly Ponto[])[];
  readonly muros?: readonly { readonly de: Ponto; readonly ate: Ponto }[];
  readonly quinas?: readonly Ponto[];
  readonly umbrais?: readonly Ponto[];
  readonly casario?: { readonly de: Ponto; readonly ate: Ponto };
  readonly portao?: boolean;
  readonly vico?: number;
  readonly cordao?: { readonly de: Ponto; readonly ate: Ponto; readonly vao: Ponto };
  readonly soltas?: readonly { readonly peca: string; readonly x: number; readonly z: number; readonly giro?: number }[];
  readonly sacas?: { readonly de: Ponto; readonly ate: Ponto; readonly quantas: number };
}
const FASES = paisagens.fases as unknown as Readonly<Record<string, FaseNoDado>>;
export const PECAS = paisagens.pecas as Readonly<Record<string, { readonly alto: number; readonly rasteira?: boolean; readonly boia?: boolean }>>;

/** Cal e ocre, azul e rosa desbotados do sol: a rua da capital. Linear, para o pano que recebe tinta no modelo. */
const TINTAS: readonly (readonly [number, number, number])[] = [
  [0.78, 0.70, 0.55], [0.72, 0.42, 0.20], [0.30, 0.46, 0.50], [0.62, 0.30, 0.24], [0.70, 0.60, 0.30], [0.42, 0.50, 0.34], [0.82, 0.78, 0.70],
];
const SEM_TINTA = [0.8, 0.76, 0.68] as const;
const CASAS = ['porta-e-janela', 'platibanda', 'sobrado'] as const;
/** Lado da casa da cidade, em celulas. */
const CASA = 3;
/** Celulas de um pano de muro: no comeco de cada um ha um gigante, e e nele que o alto muda de linha quando o chao sobe. */
const PANO = 4;

/** Um numero fixo da celula, de 0 a 1. */
function sorteio(gx: number, gz: number, sal: number): number {
  let h = Math.imul(gx + 1, 0x9e3779b1) ^ Math.imul(gz + 1, 0x85ebca6b) ^ Math.imul(sal + 1, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
const retangulo = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
  const c: [number, number][] = [];
  for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) c.push([x, z]);
  return c;
};

/** `rocha`: a celula e de rocha no mapa da fase. */
export function criarPaisagem(idDoMapa: string, rocha: (gx: number, gz: number) => boolean): Paisagem {
  const f = FASES[idDoMapa] ?? {};
  const pecas: PecaDaPaisagem[] = [];
  const tomadas = new Set<string>();
  const por = (peca: string, celulas: readonly (readonly [number, number])[], giro = 0, tinta: readonly [number, number, number] = SEM_TINTA, centro?: readonly [number, number], pano = -1): void => {
    const xs = celulas.map((c) => c[0]); const zs = celulas.map((c) => c[1]);
    const [x, z] = centro ?? [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...zs) + Math.max(...zs) + 1) / 2];
    for (const [cx, cz] of celulas) tomadas.add(`${cx},${cz}`);
    pecas.push({ peca, x, z, giro, celulas, tinta, rasteira: PECAS[peca]?.rasteira === true, pano });
  };
  for (const [x, z] of f.quinas ?? []) por('quina', retangulo(x!, z!, x! + 1, z! + 1));
  for (const [x, z] of f.umbrais ?? []) por('umbral', retangulo(x!, z!, x! + 1, z!));
  // o muro anda pelo lado comprido da faixa, celula a celula; onde a rocha falta, ha uma passagem
  let pano = 0;
  for (const m of f.muros ?? []) {
    pano += 1; let noPano = 0;
    const [x0, z0] = m.de as [number, number]; const [x1, z1] = m.ate as [number, number];
    const deitado = x1 - x0 >= z1 - z0;
    for (let k = deitado ? x0 : z0; k <= (deitado ? x1 : z1); k += 1) {
      const fatia = (deitado ? retangulo(k, z0, k, z1) : retangulo(x0, k, x1, k)).filter(([x, z]) => rocha(x, z) && !tomadas.has(`${x},${z}`));
      if (fatia.length === 0) { if (noPano > 0) { pano += 1; noPano = 0; } continue; }
      if (noPano === PANO) { pano += 1; noPano = 0; }
      const s = sorteio(k, deitado ? z0 : x0, 1);
      por(fatia.length === 1 ? 'muro-fino' : noPano === 0 ? 'muro-gigante' : s < 0.2 ? 'muro-gasto' : 'muro', fatia, deitado ? 0 : Math.PI / 2, SEM_TINTA, undefined, pano);
      noPano += 1;
    }
  }
  if (f.casario !== undefined) {
    const [x0, z0] = f.casario.de as [number, number]; const [x1, z1] = f.casario.ate as [number, number];
    const livre = (x: number, z: number): boolean => x >= x0 && z >= z0 && x <= x1 && z <= z1 && rocha(x, z) && !tomadas.has(`${x},${z}`);
    for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) {
      const lote = retangulo(x, z, x + CASA - 1, z + CASA - 1);
      if (!lote.every(([a, b]) => livre(a, b))) continue;
      // a casa que tem outra ao sul fica nos fundos: baixa, para nao esconder a rua do norte
      const nosFundos = rocha(x + 1, z + CASA);
      const s = sorteio(x, z, 2);
      por(nosFundos ? CASAS[s < 0.6 ? 0 : 1]! : CASAS[s < 0.36 ? 0 : s < 0.66 ? 1 : 2]!, lote, 0, TINTAS[Math.floor(sorteio(x, z, 3) * TINTAS.length)]!);
    }
  }
  if (f.cordao !== undefined) {
    const [x0, z0] = f.cordao.de as [number, number]; const [x1, z1] = f.cordao.ate as [number, number]; const [v0, v1] = f.cordao.vao as [number, number];
    for (let x = x0; x <= x1; x += 1) { por('cordao', [[x, z0]], 0, SEM_TINTA, [x + 0.5, z0 + 0.1]); if (x < v0 || x > v1) por('cordao', [[x, z1]], 0, SEM_TINTA, [x + 0.5, z1 + 0.9]); }
    for (let z = z0; z <= z1; z += 1) { por('cordao', [[x0, z]], Math.PI / 2, SEM_TINTA, [x0 + 0.1, z + 0.5]); por('cordao', [[x1, z]], Math.PI / 2, SEM_TINTA, [x1 + 0.9, z + 0.5]); }
  }
  for (const s of f.soltas ?? []) por(s.peca, [[Math.floor(s.x), Math.floor(s.z)]], s.giro ?? 0, SEM_TINTA, [s.x, s.z]);
  const sacas: PecaDaPaisagem[] = [];
  if (f.sacas !== undefined) {
    const [x0, z0] = f.sacas.de as [number, number]; const [x1, z1] = f.sacas.ate as [number, number];
    const porFila = Math.ceil(f.sacas.quantas / 2);
    for (let i = 0; i < f.sacas.quantas; i += 1) {
      // embarca primeiro a que esta mais perto do barco
      const x = x1 - ((x1 - x0) * Math.floor(i / 2)) / Math.max(1, porFila - 1); const z = i % 2 === 0 ? z0 : z1;
      sacas.push({ peca: 'saca', x, z, giro: (sorteio(i, 7, 4) - 0.5) * 0.5, celulas: [[Math.floor(x), Math.floor(z)]], tinta: SEM_TINTA, rasteira: false, pano: -1 });
    }
  }
  const plantas = f.plantas ?? [];
  return {
    pecas, sacas, trilhas: (f.trilhas ?? []) as readonly Trilha[], temPortao: f.portao === true, vico: f.vico ?? 0,
    planta: (especie, daAgua) => plantas.find((p) => p.especie === especie && (p.aguaAte === undefined || daAgua <= p.aguaAte))?.vira ?? especie,
  };
}
