// O que a vila faz com o chao: rua, rocado, terreiro batido e desgaste, num desenho fino (8 pontos por celula) que o
// shader do solo le. So a vizinhanca do que mudou e refeita.
import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType } from 'three';
import { lotesQueMudaram, Retalhos } from '../materia/retalho';
import { suave } from './distancia';

export const PONTOS = 8;
/** Meia largura da rua, em celulas. */
const MEIA_RUA = 0.4;
/** Meia largura do caminho batido, ate onde ele some, e a forca dele: menos que a rua, que e de quem constroi. */
const TRILHA = { meia: 0.55, some: 1.25, forca: 0.62 } as const;
/** O chao pisado da cidade e da feira: cheio ate a beira, some a esta distancia dela. */
const LARGO = { some: 1.35, forca: 0.72 } as const;
/** Quanto o borrado da beira ocupa: o valor 0,5 cai exatamente na beira. */
const BEIRA = 0.45;

export interface Lote { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }

function ateOSegmento(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax; const dz = bz - az;
  const c = dx * dx + dz * dz;
  const t = c === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / c));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/** Distancia de um ponto (dentro da celula cx,cz) ao tracado das ruas: segmentos entre centros vizinhos, praca cheia. */
export function distanciaDaRua(tem: (gx: number, gz: number) => boolean, x: number, z: number): number {
  const cx = Math.floor(x); const cz = Math.floor(z);
  let menor = 9;
  for (let gz = cz - 1; gz <= cz + 1; gz += 1) for (let gx = cx - 1; gx <= cx + 1; gx += 1) {
    if (!tem(gx, gz)) continue;
    const ax = gx + 0.5; const az = gz + 0.5;
    menor = Math.min(menor, Math.hypot(x - ax, z - az));
    const l = tem(gx + 1, gz); const s = tem(gx, gz + 1);
    if (l) menor = Math.min(menor, ateOSegmento(x, z, ax, az, ax + 1, az));
    if (s) menor = Math.min(menor, ateOSegmento(x, z, ax, az, ax, az + 1));
    if (tem(gx + 1, gz + 1)) {
      if (l && s) { if (x >= ax && x <= ax + 1 && z >= az && z <= az + 1) return 0; }
      // a quina so se corta quando nao ha rua fazendo a volta
      else if (!l && !s) menor = Math.min(menor, ateOSegmento(x, z, ax, az, ax + 1, az + 1));
    }
    if (!s && !tem(gx - 1, gz) && tem(gx - 1, gz + 1)) menor = Math.min(menor, ateOSegmento(x, z, ax, az, ax - 1, az + 1));
  }
  return menor;
}

export interface Solo {
  /** R rua, G rocado, B terreiro, A canteiro de obra. 0,5 e a beira. */
  readonly textura: DataTexture;
  /** Devolve as celulas em que a rua mudou. */
  ruas(chaves: Readonly<Record<string, true>>): ReadonlySet<string>;
  rocados(celulas: ReadonlySet<string>): ReadonlySet<string>;
  /** Devolve os lotes que apareceram ou sumiram. */
  terreiros(prontos: readonly Lote[], obras: readonly Lote[]): readonly Lote[];
  /** Os caminhos batidos da paisagem: pintam o mesmo canal do terreiro, mais fracos, e ficam por baixo dele. */
  trilhas(linhas: readonly (readonly (readonly [number, number])[])[], largos?: readonly Lote[]): void;
  /** Quanto de rua, rocado ou terreiro ha no ponto, de 0 a 1: onde o capim nao nasce. */
  ocupado(x: number, z: number): number;
  /** Pontos da textura a espera de subir. So para teste. */
  readonly pendente: number;
  descartar(): void;
}

export function criarSolo(largura: number, altura: number): Solo {
  const w = largura * PONTOS; const h = altura * PONTOS;
  const dados = new Uint8Array(w * h * 4);
  const textura = new DataTexture(dados, w, h, RGBAFormat, UnsignedByteType);
  textura.magFilter = textura.minFilter = LinearFilter;
  const retalhos = new Retalhos(textura);
  let ruasLidas: Readonly<Record<string, true>> = {};
  let rocadosLidos: ReadonlySet<string> = new Set();
  let lidosProntos: readonly Lote[] = [];
  let lidasObras: readonly Lote[] = [];
  /** O caminho batido de cada ponto: o que fica no canal do terreiro quando a casa sai de cima. */
  let batido: Uint8Array | null = null;

  function refazer(canal: number, mudou: ReadonlySet<string>, tem: (gx: number, gz: number) => boolean): void {
    const celulas = new Set<number>();
    for (const chave of mudou) {
      const [gx, gz] = chave.split(',').map(Number) as [number, number];
      for (let dz = -1; dz <= 1; dz += 1) for (let dx = -1; dx <= 1; dx += 1) {
        const x = gx + dx; const z = gz + dz;
        if (x >= 0 && z >= 0 && x < largura && z < altura) celulas.add(z * largura + x);
      }
    }
    for (const c of celulas) {
      const gx = c % largura; const gz = (c - gx) / largura;
      retalhos.subir(gx * PONTOS, gz * PONTOS, (gx + 1) * PONTOS, (gz + 1) * PONTOS);
      for (let j = 0; j < PONTOS; j += 1) for (let i = 0; i < PONTOS; i += 1) {
        const x = gx + (i + 0.5) / PONTOS; const z = gz + (j + 0.5) / PONTOS;
        const v = canal === 0 ? 0.5 - (distanciaDaRua(tem, x, z) - MEIA_RUA) / BEIRA : naMancha(tem, x, z);
        dados[((gz * PONTOS + j) * w + gx * PONTOS + i) * 4 + canal] = 255 * Math.min(1, Math.max(0, v));
      }
    }
  }
  /** Quanto o ponto e da mancha: 0,5 na beira da celula, com a quina arredondada, porque enxada nao faz esquadro. */
  function naMancha(tem: (gx: number, gz: number) => boolean, x: number, z: number): number {
    const cx = Math.floor(x - 0.5); const cz = Math.floor(z - 0.5);
    const u = suave(0.16, 0.84, x - 0.5 - cx); const v = suave(0.16, 0.84, z - 0.5 - cz);
    const de = (gx: number, gz: number): number => (tem(gx, gz) ? 1 : 0);
    return (de(cx, cz) * (1 - u) + de(cx + 1, cz) * u) * (1 - v) + (de(cx, cz + 1) * (1 - u) + de(cx + 1, cz + 1) * u) * v + 0.03;
  }
  const diferenca = (a: Iterable<string>, temB: (k: string) => boolean, sai: Set<string>): void => { for (const k of a) if (!temB(k)) sai.add(k); };

  return {
    textura,
    ruas(chaves) {
      const mudou = new Set<string>();
      if (chaves === ruasLidas) return mudou;
      diferenca(Object.keys(chaves), (k) => k in ruasLidas, mudou);
      diferenca(Object.keys(ruasLidas), (k) => k in chaves, mudou);
      ruasLidas = chaves;
      refazer(0, mudou, (gx, gz) => `${gx},${gz}` in chaves);
      return mudou;
    },
    rocados(celulas) {
      const mudou = new Set<string>();
      diferenca(celulas, (k) => rocadosLidos.has(k), mudou);
      diferenca(rocadosLidos, (k) => celulas.has(k), mudou);
      if (mudou.size === 0) return mudou;
      rocadosLidos = new Set(celulas);
      refazer(1, mudou, (gx, gz) => rocadosLidos.has(`${gx},${gz}`));
      return mudou;
    },
    terreiros(prontos, obras) {
      const mudaram = [...lotesQueMudaram(lidosProntos, prontos), ...lotesQueMudaram(lidasObras, obras)];
      lidosProntos = [...prontos]; lidasObras = [...obras];
      const folga = 1.1;
      const cercar = (l: Lote): [number, number, number, number] => [
        Math.max(0, Math.floor((l.x0 - folga) * PONTOS)), Math.max(0, Math.floor((l.z0 - folga) * PONTOS)),
        Math.min(w, Math.ceil((l.x1 + folga) * PONTOS)), Math.min(h, Math.ceil((l.z1 + folga) * PONTOS))];
      for (const m of mudaram) {
        const [mx0, mz0, mx1, mz1] = cercar(m);
        for (let j = mz0; j < mz1; j += 1) for (let i = mx0; i < mx1; i += 1) { dados[(j * w + i) * 4 + 2] = batido?.[j * w + i] ?? 0; dados[(j * w + i) * 4 + 3] = 0; }
        for (const [lista, canal] of [[prontos, 2], [obras, 3]] as const) for (const l of lista) {
          const [x0, z0, x1, z1] = cercar(l);
          for (let j = Math.max(z0, mz0); j < Math.min(z1, mz1); j += 1) for (let i = Math.max(x0, mx0); i < Math.min(x1, mx1); i += 1) {
            const x = (i + 0.5) / PONTOS; const z = (j + 0.5) / PONTOS;
            // o terreiro escorre para o sul, por onde a gente entra e sai
            const d = Math.hypot(Math.max(l.x0 - x, 0, x - l.x1), Math.max(l.z0 - z, 0, (z - l.z1) * 0.62));
            const v = 255 * (1 - suave(-0.15, 0.80, d));
            const k = (j * w + i) * 4 + canal;
            if (v > dados[k]!) dados[k] = v;
          }
        }
        retalhos.subir(mx0, mz0, mx1, mz1);
      }
      return mudaram;
    },
    trilhas(linhas, largos = []) {
      if (linhas.length === 0 && largos.length === 0) return;
      batido = new Uint8Array(w * h);
      const bater = (o: number, v: number): void => { if (v > batido![o]!) { batido![o] = v; if (v > dados[o * 4 + 2]!) dados[o * 4 + 2] = v; } };
      for (const l of largos) {
        const i0 = Math.max(0, Math.floor((l.x0 - 2) * PONTOS)); const i1 = Math.min(w, Math.ceil((l.x1 + 2) * PONTOS));
        const j0 = Math.max(0, Math.floor((l.z0 - 2) * PONTOS)); const j1 = Math.min(h, Math.ceil((l.z1 + 2) * PONTOS));
        for (let j = j0; j < j1; j += 1) for (let i = i0; i < i1; i += 1) {
          const x = (i + 0.5) / PONTOS; const z = (j + 0.5) / PONTOS;
          // a beira do pisado nao e reta: avanca e recua com o passo de quem anda
          const torto = 0.22 * Math.sin(x * 1.9 + z * 0.8) + 0.16 * Math.sin(z * 2.3 - x * 0.7);
          const d = Math.hypot(Math.max(l.x0 - x, 0, x - l.x1), Math.max(l.z0 - z, 0, z - l.z1));
          bater(j * w + i, 255 * LARGO.forca * (1 - suave(0, LARGO.some, d + (d > 0 ? torto : 0))));
        }
      }
      for (const pontos of linhas) for (let k = 0; k + 1 < pontos.length; k += 1) {
        const [ax, az] = pontos[k]!; const [bx, bz] = pontos[k + 1]!;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - 2) * PONTOS)); const i1 = Math.min(w, Math.ceil((Math.max(ax, bx) + 2) * PONTOS));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - 2) * PONTOS)); const j1 = Math.min(h, Math.ceil((Math.max(az, bz) + 2) * PONTOS));
        for (let j = j0; j < j1; j += 1) for (let i = i0; i < i1; i += 1) {
          const x = (i + 0.5) / PONTOS; const z = (j + 0.5) / PONTOS;
          // o pe nao anda em linha reta: o caminho serpenteia menos de meia celula
          const torto = 0.35 * Math.sin(x * 0.61 + z * 0.37) + 0.18 * Math.sin(x * 1.7 - z * 1.3);
          const v = 255 * TRILHA.forca * (1 - suave(TRILHA.meia, TRILHA.some, ateOSegmento(x + torto, z + torto, ax, az, bx, bz)));
          bater(j * w + i, v);
        }
      }
      retalhos.tudo();
    },
    ocupado(x, z) {
      const i = Math.min(w - 1, Math.max(0, Math.floor(x * PONTOS))); const j = Math.min(h - 1, Math.max(0, Math.floor(z * PONTOS)));
      const k = (j * w + i) * 4;
      return Math.max(dados[k]!, dados[k + 1]!, dados[k + 2]!, dados[k + 3]!) / 255;
    },
    get pendente() { return retalhos.pendente; },
    descartar() { textura.dispose(); },
  };
}
