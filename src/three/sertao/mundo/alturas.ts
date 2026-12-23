// O relevo que se ve. Sai da altura emitida do mapa, com a agua rebaixada, a serra erguida e o chao dos lotes aplainado.
// E SO desenho: a simulacao nao le nada daqui, e o clique volta a mesma celula porque a camera usa esta mesma altura.
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGFormat } from 'three';
import { lotesQueMudaram, Retalhos } from '../materia/retalho';
import { distanciaComSinal, suave } from './distancia';

export interface MapaDeRelevo { readonly largura: number; readonly altura: number; readonly linhas: readonly string[] }
export interface LoteAplainado { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }

/** Amostras por celula, com uma amostra em cada canto. */
export const POR_CELULA = 2;
const POR_DEGRAU = 0.075;
const FUNDO_DA_AGUA = 0.55;
const ALTO_DA_SERRA = 1.15;
/** Quanto a agua fica abaixo da margem. */
export const RECUO_DA_AGUA = 0.09;
const BEIRA_DO_LOTE = 0.9;
/** Ate onde o barro da margem fica molhado, em celulas. O nivel gravado afunda ate la: senao a mancha acabaria em degraus. */
const MARGEM_MOLHADA = 2;

export interface Alturas {
  /** R a altura do chao, G o nivel da agua mais perto: afunda com a distancia, e longe dela e -9. */
  readonly textura: DataTexture;
  readonly faixa: { readonly min: number; readonly max: number };
  /** A altura do espelho d'agua por amostra; NaN longe da agua. */
  readonly nivelDaAgua: Float32Array;
  readonly nx: number;
  readonly nz: number;
  em(x: number, z: number): number;
  /** Celulas ate a agua mais perto, ate o teto de 6; negativa dentro dela. */
  daAgua(x: number, z: number): number;
  /** Refaz o chao plano sob os lotes. Devolve os que entraram ou sairam. */
  aplainar(lotes: readonly LoteAplainado[]): readonly LoteAplainado[];
  descartar(): void;
}

/** `codigos`: um codigo de terreno por celula, na ordem de TERRENOS_DE_MAPA. */
export function criarAlturas(relevo: MapaDeRelevo | null, codigos: Uint8Array, largura: number, altura: number, codigoDe: (terreno: string) => number): Alturas {
  const nx = largura * POR_CELULA + 1;
  const nz = altura * POR_CELULA + 1;
  const base = new Float32Array(nx * nz);
  const canto = (gx: number, gz: number): number => {
    if (relevo === null) return 0;
    const x = Math.min(relevo.largura - 1, Math.max(0, gx)); const z = Math.min(relevo.altura - 1, Math.max(0, gz));
    return parseInt(relevo.linhas[z]![x]!, 36);
  };
  // o degrau do arquivo e inteiro: a media de nove cantos tira o serrilhado das curvas de nivel
  const liso = (gx: number, gz: number): number => {
    let s = 0;
    for (let dz = -1; dz <= 1; dz += 1) for (let dx = -1; dx <= 1; dx += 1) s += canto(gx + dx, gz + dz) * (dx === 0 ? 2 : 1) * (dz === 0 ? 2 : 1);
    return s / 16;
  };
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const x = i / POR_CELULA; const z = j / POR_CELULA;
    const x0 = Math.floor(x); const z0 = Math.floor(z);
    const fx = x - x0; const fz = z - z0;
    const a = liso(x0, z0) * (1 - fx) + (fx > 0 ? liso(x0 + 1, z0) * fx : 0);
    const b = fz > 0 ? liso(x0, z0 + 1) * (1 - fx) + (fx > 0 ? liso(x0 + 1, z0 + 1) * fx : 0) : 0;
    base[j * nx + i] = (a * (1 - fz) + b * fz) * POR_DEGRAU;
  }
  /** A mancha de um terreno na grade das amostras: a amostra pertence a ele se todas as celulas que a tocam pertencem. */
  const mancha = (codigo: number): Uint8Array => {
    const m = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
      const x = i / POR_CELULA; const z = j / POR_CELULA;
      let todas = 1;
      for (const cx of new Set([Math.ceil(x) - 1, Math.floor(x)])) for (const cz of new Set([Math.ceil(z) - 1, Math.floor(z)])) {
        if (cx < 0 || cz < 0 || cx >= largura || cz >= altura) continue;
        if (codigos[cz * largura + cx] !== codigo) todas = 0;
      }
      m[j * nx + i] = todas;
    }
    return m;
  };
  const semente = (i: number, j: number): number => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };

  /** Onda larga e mansa de 0 a 1, para a margem nao sair reta como a borda da celula. */
  const onda = (x: number, z: number): number => {
    const x0 = Math.floor(x); const z0 = Math.floor(z);
    const fx = suave(0, 1, x - x0); const fz = suave(0, 1, z - z0);
    return (semente(x0, z0) * (1 - fx) + semente(x0 + 1, z0) * fx) * (1 - fz) + (semente(x0, z0 + 1) * (1 - fx) + semente(x0 + 1, z0 + 1) * fx) * fz;
  };

  const agua = mancha(codigoDe('agua'));
  const daAgua = distanciaComSinal(agua, nx, nz, 12);
  const nivelDaAgua = new Float32Array(nx * nz).fill(NaN);
  // cada acude tem um nivel so: a menor altura da sua margem
  const visto = new Uint8Array(nx * nz);
  for (let s = 0; s < agua.length; s += 1) {
    if (agua[s] !== 1 || visto[s] === 1) continue;
    const fila = [s];
    visto[s] = 1;
    let nivel = Infinity;
    for (let k = 0; k < fila.length; k += 1) {
      const i = fila[k]!; const x = i % nx; const z = (i - x) / nx;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const vx = x + dx; const vz = z + dz;
        if (vx < 0 || vz < 0 || vx >= nx || vz >= nz) continue;
        const v = vz * nx + vx;
        if (agua[v] !== 1) { nivel = Math.min(nivel, base[v]!); continue; }
        if (visto[v] === 0) { visto[v] = 1; fila.push(v); }
      }
    }
    if (nivel === Infinity) nivel = 0;
    for (const i of fila) nivelDaAgua[i] = nivel;
  }
  // a margem herda o nivel do acude vizinho, seis amostras para fora
  for (let volta = 0; volta < 7; volta += 1) {
    const copia = nivelDaAgua.slice();
    for (let i = 0; i < copia.length; i += 1) {
      if (!Number.isNaN(copia[i]!)) continue;
      const x = i % nx;
      for (const v of [x > 0 ? i - 1 : -1, x < nx - 1 ? i + 1 : -1, i - nx, i + nx]) {
        if (v >= 0 && v < copia.length && !Number.isNaN(copia[v]!)) { nivelDaAgua[i] = copia[v]!; break; }
      }
    }
  }
  const serra = mancha(codigoDe('montanha'));
  const daSerra = distanciaComSinal(serra, nx, nz, 10);
  const lajedo = distanciaComSinal(mancha(codigoDe('rocha')), nx, nz, 6);
  let min = Infinity; let max = -Infinity;
  for (let i = 0; i < base.length; i += 1) {
    let h = base[i]!;
    const nivel = nivelDaAgua[i]!;
    if (!Number.isNaN(nivel)) {
      const x = (i % nx) / POR_CELULA; const z = Math.floor(i / nx) / POR_CELULA;
      const d = daAgua[i]! / POR_CELULA + (onda(x / 2.3, z / 2.3) - 0.5) * 0.95 + (onda(x / 0.9 + 40, z / 0.9) - 0.5) * 0.35;
      h += (nivel - h) * (1 - suave(0.2, 3, d));
      if (d < 0.35) h = nivel - suave(0.35, -1.6, d) * FUNDO_DA_AGUA;
    }
    const s = -daSerra[i]! / POR_CELULA;
    if (s > -0.6) {
      const x = i % nx; const z = (i - x) / nx;
      const dente = 0.62 + 0.38 * semente(x >> 1, z >> 1) + 0.16 * (semente(x, z) - 0.5);
      h += ALTO_DA_SERRA * suave(-0.5, 1.7, s) * dente;
    }
    if (lajedo[i]! < 0.5) h += 0.07 * suave(0.5, -1.2, lajedo[i]! / POR_CELULA);
    base[i] = h;
    min = Math.min(min, h); max = Math.max(max, h);
  }

  const atual = base.slice();
  const textura = new DataTexture(new Uint16Array(nx * nz * 2), nx, nz, RGFormat, HalfFloatType);
  textura.magFilter = textura.minFilter = LinearFilter;
  const meia = textura.image.data as unknown as Uint16Array;
  for (let i = 0; i < atual.length; i += 1) {
    meia[i * 2] = DataUtils.toHalfFloat(atual[i]!);
    meia[i * 2 + 1] = DataUtils.toHalfFloat(Number.isNaN(nivelDaAgua[i]!) ? -9 : nivelDaAgua[i]! - RECUO_DA_AGUA - 0.6 * suave(0.4, MARGEM_MOLHADA, daAgua[i]! / POR_CELULA));
  }
  const retalhos = new Retalhos(textura, 2);
  let lidos: readonly LoteAplainado[] = [];
  function lerDe(h: Float32Array, x: number, z: number): number {
    const u = Math.min(nx - 1, Math.max(0, x * POR_CELULA)); const v = Math.min(nz - 1, Math.max(0, z * POR_CELULA));
    const i = Math.min(nx - 2, Math.floor(u)); const j = Math.min(nz - 2, Math.floor(v));
    const fx = u - i; const fz = v - j; const k = j * nx + i;
    return (h[k]! * (1 - fx) + h[k + 1]! * fx) * (1 - fz) + (h[k + nx]! * (1 - fx) + h[k + nx + 1]! * fx) * fz;
  }
  return {
    textura, faixa: { min, max }, nivelDaAgua, nx, nz,
    em: (x, z) => lerDe(atual, x, z),
    daAgua: (x, z) => lerDe(daAgua, x, z) / POR_CELULA,
    aplainar(lotes) {
      const mudaram = lotesQueMudaram(lidos, lotes);
      lidos = [...lotes];
      const beira = BEIRA_DO_LOTE * POR_CELULA;
      const cercar = (l: LoteAplainado): [number, number, number, number] => [
        Math.max(0, Math.floor(l.x0 * POR_CELULA - beira)), Math.max(0, Math.floor(l.z0 * POR_CELULA - beira)),
        Math.min(nx - 1, Math.ceil(l.x1 * POR_CELULA + beira)), Math.min(nz - 1, Math.ceil(l.z1 * POR_CELULA + beira))];
      for (const m of mudaram) {
        const [mi0, mj0, mi1, mj1] = cercar(m);
        for (let j = mj0; j <= mj1; j += 1) for (let i = mi0; i <= mi1; i += 1) atual[j * nx + i] = base[j * nx + i]!;
        // na mesma ordem de sempre, para a beira entre dois lotes sair igual a de quem abriu a partida agora
        for (const l of lotes) {
          const [i0, j0, i1, j1] = cercar(l);
          if (i0 > mi1 || i1 < mi0 || j0 > mj1 || j1 < mj0) continue;
          const alvo = lerDe(base, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2);
          for (let j = Math.max(j0, mj0); j <= Math.min(j1, mj1); j += 1) for (let i = Math.max(i0, mi0); i <= Math.min(i1, mi1); i += 1) {
            const dx = Math.max(l.x0 - i / POR_CELULA, 0, i / POR_CELULA - l.x1); const dz = Math.max(l.z0 - j / POR_CELULA, 0, j / POR_CELULA - l.z1);
            const k = j * nx + i;
            atual[k] = atual[k]! + (alvo - atual[k]!) * (1 - suave(0, BEIRA_DO_LOTE, Math.hypot(dx, dz)));
          }
        }
        for (let j = mj0; j <= mj1; j += 1) for (let i = mi0; i <= mi1; i += 1) meia[(j * nx + i) * 2] = DataUtils.toHalfFloat(atual[j * nx + i]!);
        retalhos.subir(mi0, mj0, mi1 + 1, mj1 + 1);
      }
      return mudaram;
    },
    descartar() { textura.dispose(); },
  };
}
