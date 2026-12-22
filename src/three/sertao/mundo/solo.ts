// O que a vila faz com o chao: rua, rocado, terreiro batido e desgaste, num desenho fino (8 pontos por celula) que o
// shader do solo le. So a vizinhanca do que mudou e refeita.
import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType } from 'three';
import { suave } from './distancia';

export const PONTOS = 8;
/** Meia largura da rua, em celulas. */
const MEIA_RUA = 0.4;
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
  ruas(chaves: Readonly<Record<string, true>>): void;
  rocados(celulas: ReadonlySet<string>): void;
  terreiros(prontos: readonly Lote[], obras: readonly Lote[]): void;
  /** Quanto de rua, rocado ou terreiro ha no ponto, de 0 a 1: onde o capim nao nasce. */
  ocupado(x: number, z: number): number;
  descartar(): void;
}

export function criarSolo(largura: number, altura: number): Solo {
  const w = largura * PONTOS; const h = altura * PONTOS;
  const dados = new Uint8Array(w * h * 4);
  const textura = new DataTexture(dados, w, h, RGBAFormat, UnsignedByteType);
  textura.magFilter = textura.minFilter = LinearFilter;
  textura.needsUpdate = true;
  let ruasLidas: Readonly<Record<string, true>> = {};
  let rocadosLidos: ReadonlySet<string> = new Set();
  let assinatura = '';

  function refazer(canal: number, mudou: ReadonlySet<string>, tem: (gx: number, gz: number) => boolean, meia: number): void {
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
      for (let j = 0; j < PONTOS; j += 1) for (let i = 0; i < PONTOS; i += 1) {
        const x = gx + (i + 0.5) / PONTOS; const z = gz + (j + 0.5) / PONTOS;
        const d = canal === 0 ? distanciaDaRua(tem, x, z) - meia : foraDaMancha(tem, x, z) - meia;
        dados[((gz * PONTOS + j) * w + gx * PONTOS + i) * 4 + canal] = 255 * Math.min(1, Math.max(0, 0.5 - d / BEIRA));
      }
    }
    if (celulas.size > 0) textura.needsUpdate = true;
  }
  /** Distancia ate a celula marcada mais perto, como quadrado cheio; negativa dentro, longe da beira. */
  function foraDaMancha(tem: (gx: number, gz: number) => boolean, x: number, z: number): number {
    const cx = Math.floor(x); const cz = Math.floor(z);
    const dentro = tem(cx, cz);
    let menor = 9;
    for (let gz = cz - 1; gz <= cz + 1; gz += 1) for (let gx = cx - 1; gx <= cx + 1; gx += 1) {
      if (tem(gx, gz) === dentro) continue;
      menor = Math.min(menor, Math.hypot(Math.max(gx - x, 0, x - gx - 1), Math.max(gz - z, 0, z - gz - 1)));
    }
    return dentro ? -menor : menor;
  }
  const diferenca = (a: Iterable<string>, temB: (k: string) => boolean, sai: Set<string>): void => { for (const k of a) if (!temB(k)) sai.add(k); };

  return {
    textura,
    ruas(chaves) {
      if (chaves === ruasLidas) return;
      const mudou = new Set<string>();
      diferenca(Object.keys(chaves), (k) => k in ruasLidas, mudou);
      diferenca(Object.keys(ruasLidas), (k) => k in chaves, mudou);
      ruasLidas = chaves;
      refazer(0, mudou, (gx, gz) => `${gx},${gz}` in chaves, MEIA_RUA);
    },
    rocados(celulas) {
      const mudou = new Set<string>();
      diferenca(celulas, (k) => rocadosLidos.has(k), mudou);
      diferenca(rocadosLidos, (k) => celulas.has(k), mudou);
      if (mudou.size === 0) return;
      rocadosLidos = new Set(celulas);
      refazer(1, mudou, (gx, gz) => rocadosLidos.has(`${gx},${gz}`), -0.04);
    },
    terreiros(prontos, obras) {
      const nova = JSON.stringify([prontos, obras]);
      if (nova === assinatura) return;
      assinatura = nova;
      for (let i = 0; i < dados.length; i += 4) { dados[i + 2] = 0; dados[i + 3] = 0; }
      const pintar = (l: Lote, canal: number): void => {
        const folga = 1.1;
        const x0 = Math.max(0, Math.floor((l.x0 - folga) * PONTOS)); const x1 = Math.min(w, Math.ceil((l.x1 + folga) * PONTOS));
        const z0 = Math.max(0, Math.floor((l.z0 - folga) * PONTOS)); const z1 = Math.min(h, Math.ceil((l.z1 + folga) * PONTOS));
        for (let j = z0; j < z1; j += 1) for (let i = x0; i < x1; i += 1) {
          const x = (i + 0.5) / PONTOS; const z = (j + 0.5) / PONTOS;
          // o terreiro escorre para o sul, por onde a gente entra e sai
          const d = Math.hypot(Math.max(l.x0 - x, 0, x - l.x1), Math.max(l.z0 - z, 0, (z - l.z1) * 0.62));
          const v = 255 * (1 - suave(-0.15, 0.80, d));
          const k = (j * w + i) * 4 + canal;
          if (v > dados[k]!) dados[k] = v;
        }
      };
      for (const l of prontos) pintar(l, 2);
      for (const l of obras) pintar(l, 3);
      textura.needsUpdate = true;
    },
    ocupado(x, z) {
      const i = Math.min(w - 1, Math.max(0, Math.floor(x * PONTOS))); const j = Math.min(h - 1, Math.max(0, Math.floor(z * PONTOS)));
      const k = (j * w + i) * 4;
      return Math.max(dados[k]!, dados[k + 1]!, dados[k + 2]!, dados[k + 3]!) / 255;
    },
    descartar() { textura.dispose(); },
  };
}
