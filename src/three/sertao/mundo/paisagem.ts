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
  /** Tem o fogao aceso: sai fumaca da chamine. */
  readonly acesa?: boolean;
  /** Onde a casa da cidade se assenta dentro do lote dela, e com que tamanho: cada quadra tem o seu recuo da rua. */
  readonly assento?: { readonly x: number; readonly z: number; readonly escala: number };
}
export type Trilha = readonly (readonly [number, number])[];
export interface Batido { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }
export interface Paisagem {
  readonly pecas: readonly PecaDaPaisagem[];
  /** Todo caminho batido, com as ruas. */
  readonly trilhas: readonly Trilha[];
  /** As ruas da cidade, que alem de batidas sao calcadas: o eixo de cada uma. */
  readonly ruas: readonly Trilha[];
  /** Chao pisado em volta das casas da cidade e no largo da feira. */
  readonly batidos: readonly Batido[];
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
  readonly ruas?: readonly (readonly Ponto[])[];
  /** Onde o muro caiu: a faixa do alicerce dele, que se pisa. */
  readonly alicerces?: readonly { readonly de: Ponto; readonly ate: Ponto }[];
  readonly largos?: readonly { readonly de: Ponto; readonly ate: Ponto }[];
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
interface PecaNoDado {
  readonly alto: number;
  readonly rasteira?: boolean;
  readonly boia?: boolean;
  /** Meia largura e meio fundo do que encosta no chao: o tamanho da sombra de contato. */
  readonly pe?: readonly [number, number];
  /** Objeto de rua: fica na frente da casa, dentro do lote dela. */
  readonly calcada?: boolean;
  /** Na casa: onde, ao longo da fachada, cabe um objeto sem tapar porta. */
  readonly vagas?: readonly number[];
  /** Tem chamine, e em parte delas o fogao esta aceso. */
  readonly fogao?: boolean;
  /** Tem fogo que nunca apaga. */
  readonly fogo?: boolean;
  /** Alvenaria caiada: a altura da capa que escorre por ela. O reboco cai em lugar que depende de onde a peca esta. */
  readonly capa?: number;
  /** Tem roupa estendida. */
  readonly varal?: boolean;
}
export const PECAS = paisagens.pecas as unknown as Readonly<Record<string, PecaNoDado>>;

/** Cal e ocre, azul e rosa desbotados do sol: a rua da capital. Linear, para o pano que recebe tinta no modelo. */
const TINTAS: readonly (readonly [number, number, number])[] = [
  [0.78, 0.70, 0.55], [0.72, 0.42, 0.20], [0.30, 0.46, 0.50], [0.62, 0.30, 0.24], [0.70, 0.60, 0.30], [0.42, 0.50, 0.34], [0.82, 0.78, 0.70],
];
const SEM_TINTA = [0.8, 0.76, 0.68] as const;
/** As casas de frente para a rua, com o peso de cada uma no sorteio, e as de fundos, que sao as baixas. */
const DE_FRENTE = [['porta-e-janela', 0.17], ['platibanda', 0.17], ['meia-morada', 0.17], ['platibanda-reta', 0.16], ['sobrado', 0.17], ['sobrado-de-mirante', 0.16]] as const;
const DE_FUNDOS = [['porta-e-janela', 0.3], ['platibanda', 0.25], ['meia-morada', 0.2], ['platibanda-reta', 0.25]] as const;
/** Uma casa de frente em cada tantas vira capela, com esta distancia entre uma e outra, em celulas. */
const CAPELA = { chance: 0.12, longe: 26 } as const;
const DE_RUA = ['banco-de-rua', 'jarros', 'barris'] as const;
/** Quantas vagas de calcada, em media, tem alguma coisa. */
const VAGA_CHEIA = 0.62;
/** De quantas casas com chamine sai fumaca, e em quantas portas de rua ha um bicho solto. */
const FOGAO_ACESO = 0.4;
const BICHO_NA_RUA = 0.26;
const NA_RUA = ['galinha', 'cabra', 'galinha', 'jumento', 'galinha'] as const;
/** Lado da casa da cidade, em celulas. */
const CASA = 3;
/** Celulas de um pano de muro: no comeco de cada um ha um gigante, e e nele que o alto muda de linha quando o chao sobe. */
const PANO = 4;
/** Quanto a frente de uma quadra pode recuar da rua, em celulas. A quadra encolhe em volta do proprio meio: ninguem sai do lote. */
const RECUOS = [0, 0.1, 0.2, 0.3] as const;
/** O alicerce esta mais gasto a esta distancia do caminho que passa por cima dele, em celulas. */
const GASTO_DO_CAMINHO = 1.1;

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

/** O modelo da casa: o do sorteio, ou o seguinte da lista que nenhuma vizinha de parede tenha. */
function modeloDaCasa(lista: readonly (readonly [string, number])[], s: number, vizinhas: ReadonlySet<string | undefined>): string {
  let i = 0;
  for (let resto = s; i < lista.length - 1 && resto >= lista[i]![1]; i += 1) resto -= lista[i]![1];
  while (vizinhas.has(lista[i % lista.length]![0])) i += 1;
  return lista[i % lista.length]![0];
}

/** As quadras: casas de parede com parede. Cada uma devolve as casas dela, pelo lugar na lista, e o meio. */
function quadras(casas: readonly { readonly x: number; readonly z: number }[]): { readonly casas: readonly number[]; readonly x: number; readonly z: number; readonly meioFundo: number }[] {
  const vista = new Set<number>();
  return casas.flatMap((_, primeira) => {
    if (vista.has(primeira)) return [];
    const juntas = [primeira]; vista.add(primeira);
    for (const i of juntas) casas.forEach((o, k) => {
      const dx = Math.abs(o.x - casas[i]!.x); const dz = Math.abs(o.z - casas[i]!.z);
      if (!vista.has(k) && ((dx === CASA && dz === 0) || (dx === 0 && dz === CASA))) { vista.add(k); juntas.push(k); }
    });
    const xs = juntas.map((k) => casas[k]!.x); const zs = juntas.map((k) => casas[k]!.z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    return [{ casas: juntas, x: (x0 + x1) / 2, z: (z0 + z1) / 2, meioFundo: (z1 - z0 + CASA) / 2 }];
  });
}

/** `rocha`: a celula e de rocha no mapa da fase. */
export function criarPaisagem(idDoMapa: string, rocha: (gx: number, gz: number) => boolean): Paisagem {
  const f = FASES[idDoMapa] ?? {};
  const pecas: PecaDaPaisagem[] = [];
  const batidos: Batido[] = (f.largos ?? []).map((l) => ({ x0: l.de[0]!, z0: l.de[1]!, x1: l.ate[0]!, z1: l.ate[1]! }));
  const tomadas = new Set<string>();
  const por = (peca: string, celulas: readonly (readonly [number, number])[], giro = 0, tinta: readonly [number, number, number] = SEM_TINTA, centro?: readonly [number, number], pano = -1, acesa = false): void => {
    const xs = celulas.map((c) => c[0]); const zs = celulas.map((c) => c[1]);
    const [x, z] = centro ?? [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...zs) + Math.max(...zs) + 1) / 2];
    for (const [cx, cz] of celulas) tomadas.add(`${cx},${cz}`);
    pecas.push({ peca, x, z, giro, celulas, tinta, rasteira: PECAS[peca]?.rasteira === true, pano, ...(acesa ? { acesa } : {}) });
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
  const ruas = (f.ruas ?? []) as readonly Trilha[]; const trilhas = [...((f.trilhas ?? []) as readonly Trilha[]), ...ruas];
  const doCaminho = (x: number, z: number): number => Math.min(9, ...trilhas.flatMap((t) => t.slice(1).map(([bx, bz], i) => {
    const [ax, az] = t[i]!; const c = (bx - ax) ** 2 + (bz - az) ** 2;
    const k = c === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / c));
    return Math.hypot(ax + (bx - ax) * k - x, az + (bz - az) * k - z);
  })));
  for (const a of f.alicerces ?? []) {
    const [x0, z0] = a.de as [number, number]; const [x1, z1] = a.ate as [number, number];
    // o alicerce corre no sentido do muro: a faixa de um vao pode ser mais curta que a grossura dele
    const deitado = rocha(x0 - 1, z0) && rocha(x1 + 1, z0);
    for (let k = deitado ? x0 : z0; k <= (deitado ? x1 : z1); k += 1) {
      const fatia = deitado ? retangulo(k, z0, k, z1) : retangulo(x0, k, x1, k);
      const [cx, cz] = deitado ? [k + 0.5, (z0 + z1 + 1) / 2] : [(x0 + x1 + 1) / 2, k + 0.5];
      // meia volta em uma sim, outra nao: a mesma pedra nao se repete lado a lado
      por(doCaminho(cx, cz) < GASTO_DO_CAMINHO ? 'alicerce-gasto' : 'alicerce', fatia, (deitado ? 0 : Math.PI / 2) + (k % 2 === 0 ? Math.PI : 0));
    }
  }
  if (f.casario !== undefined) {
    const [x0, z0] = f.casario.de as [number, number]; const [x1, z1] = f.casario.ate as [number, number];
    const livreDeRocha = (x: number, z: number): boolean => !rocha(x, z);
    const livre = (x: number, z: number): boolean => x >= x0 && z >= z0 && x <= x1 && z <= z1 && rocha(x, z) && !tomadas.has(`${x},${z}`);
    const casas: number[] = [];
    const daCasa = new Map<string, string>(); const capelas: (readonly [number, number])[] = [];
    for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) {
      const lote = retangulo(x, z, x + CASA - 1, z + CASA - 1);
      if (!lote.every(([a, b]) => livre(a, b))) continue;
      // a casa que tem outra ao sul fica nos fundos: baixa, para nao esconder a rua do norte
      const nosFundos = rocha(x + 1, z + CASA);
      const vizinhas = new Set([daCasa.get(`${x - CASA},${z}`), daCasa.get(`${x},${z - CASA}`)]);
      const capela = !nosFundos && sorteio(x, z, 5) < CAPELA.chance && capelas.every(([a, b]) => Math.hypot(a - x, b - z) >= CAPELA.longe);
      if (capela) capelas.push([x, z]);
      const modelo = capela ? 'capela' : modeloDaCasa(nosFundos ? DE_FUNDOS : DE_FRENTE, sorteio(x, z, 2), vizinhas);
      daCasa.set(`${x},${z}`, modelo); casas.push(pecas.length);
      por(modelo, lote, 0, TINTAS[Math.floor(sorteio(x, z, 3) * TINTAS.length)]!, undefined, -1, PECAS[modelo]!.fogao === true && sorteio(x, z, 20) < FOGAO_ACESO);
      batidos.push({ x0: x, z0: z, x1: x + CASA, z1: z + CASA });
      if (nosFundos) continue;
      // na rua em frente, encostado na calcada e fora da porta: bicho solto
      if (sorteio(x, z, 21) < BICHO_NA_RUA) {
        const cx = x + (sorteio(x, z, 22) < 0.5 ? 0.5 : 2.5); const cz = z + CASA + 0.5; const c = [Math.floor(cx), Math.floor(cz)] as const;
        if (livreDeRocha(c[0], c[1]) && !tomadas.has(`${c[0]},${c[1]}`)) por(NA_RUA[Math.floor(sorteio(x, z, 23) * NA_RUA.length)]!, [c], (sorteio(x, z, 24) - 0.5) * Math.PI * 2, SEM_TINTA, [cx, cz]);
      }
      // na calcada: o lampiao na quina, e nas vagas da fachada o que a casa pos para fora
      const naCalcada = (peca: string, dx: number, giro = 0): void => { const cx = x + CASA / 2 + dx; pecas.push({ peca, x: cx, z: z + CASA - PECAS[peca]!.pe![1] - 0.01, giro, celulas: [[Math.floor(cx), z + CASA - 1]], tinta: SEM_TINTA, rasteira: false, pano: -1 }); };
      if (sorteio(x, z, 6) < 0.5) naCalcada('lampiao', sorteio(x, z, 7) < 0.5 ? -1.42 : 1.42);
      (PECAS[modelo]!.vagas ?? []).forEach((dx, i) => { if (sorteio(x, z, 8 + i) < VAGA_CHEIA) naCalcada(DE_RUA[Math.floor(sorteio(x, z, 12 + i) * DE_RUA.length)]!, dx); });
    }
    // a frente de cada quadra tem o seu recuo, diferente do das quadras vizinhas
    const recuadas: { readonly x: number; readonly z: number; readonly recuo: number }[] = [];
    for (const q of quadras(casas.map((i) => pecas[i]!))) {
      const perto = new Set(recuadas.filter((r) => Math.abs(r.x - q.x) < 3 * CASA && Math.abs(r.z - q.z) < 3 * CASA).map((r) => r.recuo));
      const cabem = RECUOS.filter((r) => !perto.has(r)); const lista = cabem.length > 0 ? cabem : RECUOS;
      const recuo = lista[Math.floor(sorteio(Math.floor(q.x), Math.floor(q.z), 25) * lista.length)]!;
      recuadas.push({ x: q.x, z: q.z, recuo });
      const escala = 1 - recuo / q.meioFundo;
      for (const c of q.casas) { const p = pecas[casas[c]!]!; pecas[casas[c]!] = { ...p, assento: { x: q.x + (p.x - q.x) * escala, z: q.z + (p.z - q.z) * escala, escala } }; }
    }
  }
  if (f.cordao !== undefined) {
    const [x0, z0] = f.cordao.de as [number, number]; const [x1, z1] = f.cordao.ate as [number, number]; const [v0, v1] = f.cordao.vao as [number, number];
    for (let x = x0; x <= x1; x += 1) { por('cordao', [[x, z0]], 0, SEM_TINTA, [x + 0.5, z0 + 0.1]); if (x < v0 || x > v1) por('cordao', [[x, z1]], 0, SEM_TINTA, [x + 0.5, z1 + 0.9]); }
    for (let z = z0; z <= z1; z += 1) { por('cordao', [[x0, z]], Math.PI / 2, SEM_TINTA, [x0 + 0.1, z + 0.5]); por('cordao', [[x1, z]], Math.PI / 2, SEM_TINTA, [x1 + 0.9, z + 0.5]); }
  }
  for (const s of f.soltas ?? []) por(s.peca, [[Math.floor(s.x), Math.floor(s.z)]], s.giro ?? 0, SEM_TINTA, [s.x, s.z], -1, PECAS[s.peca]?.fogo === true);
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
    pecas, sacas, trilhas, ruas, batidos, temPortao: f.portao === true, vico: f.vico ?? 0,
    planta: (especie, daAgua) => plantas.find((p) => p.especie === especie && (p.aguaAte === undefined || daAgua <= p.aguaAte))?.vira ?? especie,
  };
}
