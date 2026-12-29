// O que o chao aberto tem para ver: lajedo rente, barro gretado, leito seco e trilha de bicho. Saem do lugar no mapa, e nao do
// estado: a mesma celula mostra sempre a mesma coisa. Tudo e tinta no chao; quem pinta e o shader (`terreno.ts`), que le daqui
// a distancia de cada ponto ate a beira da forma.
import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType } from 'three';
import { daCelula } from '../nucleo/sorteio';
import { borrar, distanciaComSinal, suave } from './distancia';

/** De que celula o sorteio conta. No jogo e o canto do mapa; quando o mundo inteiro anda, ela anda junto, e o desenho e o mesmo. */
export interface Origem { readonly gx: number; readonly gy: number }
const CANTO: Origem = { gx: 0, gy: 0 };

export const FORMAS = ['lajedo', 'greta', 'leito', 'trilha'] as const;
export type NomeDaForma = (typeof FORMAS)[number];
/** Pontos da textura por celula. */
const PONTOS_DA_FORMA = 6;
const PONTOS_DA_BEIRA = 4;
/** O canal guarda a distancia ate a beira, em celulas, de -ALCANCE a +ALCANCE: 0,5 e a beira, mais que isso e dentro. */
export const ALCANCE = 1.5;
/** Uma forma por quadra deste lado: tres quadras seguidas mostram tres diferentes, e a tela de trabalho tem mais que isso. */
const QUADRA = 10;
/** Meia largura da trilha, em celulas. */
const MEIA_TRILHA = 0.12;
/** Meia largura da rua calcada, em celulas: a rua tem duas, e sobra um palmo de terra ate a soleira. */
const MEIA_RUA = 0.92;

export interface Forma {
  readonly tipo: NomeDaForma;
  /** Os nos: x, z e o raio ali. Entre dois nos seguidos a forma e continua. */
  readonly nos: readonly (readonly [number, number, number])[];
}
export interface FormasDoChao {
  readonly lista: readonly Forma[];
  /** Um canal por forma, na ordem de `FORMAS`. */
  readonly textura: DataTexture;
  /** Celulas ate a beira da forma, negativo dentro. Satura em ALCANCE. */
  distancia(tipo: NomeDaForma, x: number, z: number): number;
  /** O capim nao nasce aqui: e pedra, barro seco, leito ou chao de casco. */
  pelado(x: number, z: number): boolean;
  descartar(): void;
}

const gravar = (d: number): number => Math.round(255 * Math.min(1, Math.max(0, 0.5 - d / (2 * ALCANCE))));
const ler = (v: number): number => (0.5 - v / 255) * 2 * ALCANCE;

/** Que chao e este: 0 nao serve, 1 e aberto mas tem planta em cima, 2 e so chao. */
export type Aberto = (gx: number, gz: number) => 0 | 1 | 2;

/** Pedra e barro: um miolo e dois ou tres lobos encostados nele. */
function mancha(tipo: NomeDaForma, x: number, z: number, raio: number, bx: number, bz: number): Forma {
  const nos: [number, number, number][] = [[x, z, raio]];
  const lobos = 2 + (daCelula(bx, bz, 340) > 0.5 ? 1 : 0);
  let a = daCelula(bx, bz, 341) * 6.283;
  for (let k = 0; k < lobos; k += 1) {
    a += 1.7 + daCelula(bx, bz, 342 + k) * 1.1;
    const longe = raio * (0.75 + 0.35 * daCelula(bx, bz, 346 + k));
    nos.push([x + Math.cos(a) * longe, z + Math.sin(a) * longe * 0.8, raio * (0.42 + 0.26 * daCelula(bx, bz, 350 + k))], [x, z, raio]);
  }
  return { tipo, nos };
}

/** Leito e trilha: um caminho que serpenteia para os dois lados de onde nasce, ate achar o que nao e chao livre. */
function caminho(tipo: NomeDaForma, x: number, z: number, folga: number, metade: number, rumo: number, sal: number, livre: (x: number, z: number, folga: number) => boolean, o: Origem): Forma {
  const lado = (sinal: number): [number, number][] => {
    const pontos: [number, number][] = []; let px = x; let pz = z; let a = rumo + (sinal < 0 ? Math.PI : 0); let vira = 0;
    for (let k = 0; k < metade; k += 1) {
      vira = vira * 0.55 + (daCelula(Math.round((px - o.gx) * 7), Math.round((pz - o.gy) * 7), sal + k) - 0.5) * 0.62;
      a += vira; px += Math.cos(a); pz += Math.sin(a);
      if (!livre(px, pz, folga)) break;
      pontos.push([px, pz]);
    }
    return pontos;
  };
  const eixo = [...lado(-1).reverse(), [x, z] as [number, number], ...lado(1)];
  const n = eixo.length - 1;
  return { tipo, nos: eixo.map(([ex, ez], i) => {
    // nenhum caminho acaba em toco: ele afina ate sumir no capim
    const cheio = suave(0, 0.34, Math.min(i, n - i) / Math.max(1, n));
    if (tipo === 'trilha') return [ex, ez, MEIA_TRILHA - 0.22 * (1 - cheio)];
    return [ex, ez, folga * (0.08 + 0.92 * cheio) * (0.72 + 0.56 * daCelula(Math.round((ex - o.gx) * 3), Math.round((ez - o.gy) * 3), sal + 60))];
  }) };
}

function sortear(largura: number, altura: number, aberto: Aberto, o: Origem): Forma[] {
  const usadas = new Uint8Array(largura * altura);
  /** O chao em volta serve, com no maximo tantas plantas no caminho. */
  const serve = (x: number, z: number, folga: number, plantas = 1): boolean => {
    let vistas = 0;
    for (let gz = Math.floor(z - folga); gz <= Math.floor(z + folga); gz += 1) for (let gx = Math.floor(x - folga); gx <= Math.floor(x + folga); gx += 1) {
      const perto = Math.hypot(Math.max(gx - x, 0, x - gx - 1), Math.max(gz - z, 0, z - gz - 1));
      if (perto > folga) continue;
      const chao = gx < o.gx || gz < o.gy || gx >= largura || gz >= altura || usadas[gz * largura + gx] === 1 ? 0 : aberto(gx, gz);
      if (chao === 0) return false;
      if (chao === 1) { vistas += 1; if (vistas > plantas) return false; }
    }
    return true;
  };
  const guardar = (f: Forma): void => {
    for (const [x, z, r] of f.nos) for (let gz = Math.max(0, Math.floor(z - r - 0.6)); gz <= Math.min(altura - 1, Math.floor(z + r + 0.6)); gz += 1)
      for (let gx = Math.max(0, Math.floor(x - r - 0.6)); gx <= Math.min(largura - 1, Math.floor(x + r + 0.6)); gx += 1) usadas[gz * largura + gx] = 1;
  };
  const lista: Forma[] = [];
  // o mapa comeca na origem: antes dela nao ha quadra
  for (let bz = 0; o.gy + bz * QUADRA < altura; bz += 1) for (let bx = 0; o.gx + bx * QUADRA < largura; bx += 1) {
    // a linha anda de uma em uma forma e a linha de baixo comeca noutra: quatro vizinhas nunca repetem
    const vez = FORMAS[(bx + Math.floor(daCelula(0, bz, 300) * 4)) % 4]!;
    // onde a mata aperta e nem toda forma cabe, vem primeiro a que menos aparece por perto; no empate, a da vez
    const perto = (tipo: NomeDaForma): number => lista.filter((f) => f.tipo === tipo && Math.abs(f.nos[0]![0] - o.gx - (bx + 0.5) * QUADRA) < 22 && Math.abs(f.nos[0]![1] - o.gy - (bz + 0.5) * QUADRA) < 18).length - (tipo === vez ? 0.5 : 0);
    let melhor: Forma | null = null;
    for (const tipo of [...FORMAS].sort((a, b) => perto(a) - perto(b))) { melhor = achar(tipo, bx, bz); if (melhor !== null) break; }
    if (melhor !== null) { lista.push(melhor); guardar(melhor); }
  }
  return lista;

  function achar(tipo: NomeDaForma, bx: number, bz: number): Forma | null {
    let melhor: Forma | null = null; let nota = 0;
    for (let k = 0; k < 18; k += 1) {
      const x = o.gx + (bx + 0.08 + 0.84 * daCelula(bx, bz, 301 + k)) * QUADRA; const z = o.gy + (bz + 0.08 + 0.84 * daCelula(bx, bz, 320 + k)) * QUADRA;
      let f: Forma; let vale: number;
      if (tipo === 'lajedo' || tipo === 'greta') {
        const cheio = (tipo === 'lajedo' ? 1.05 : 1.25) + 0.75 * daCelula(bx, bz, 339); const raio = cheio * (k < 7 ? 1 : k < 13 ? 0.75 : 0.55);
        if (!serve(x, z, raio * 1.75, k < 10 ? 0 : 3)) continue;
        f = mancha(tipo, x, z, raio, bx, bz); vale = raio * 10;
      } else {
        const leito = tipo === 'leito'; const folga = leito ? 0.62 + 0.38 * daCelula(bx, bz, 339) : 0.4;
        if (!serve(x, z, folga)) continue;
        f = caminho(tipo, x, z, folga, leito ? 8 : 9, daCelula(bx, bz, 360 + k) * 6.283, 380 + k, serve, o); vale = f.nos.length;
        if (vale < 7) continue;
      }
      if (vale > nota) { nota = vale; melhor = f; }
    }
    return melhor;
  }
}

export function criarFormas(largura: number, altura: number, aberto: Aberto, origem: Origem = CANTO): FormasDoChao {
  const w = largura * PONTOS_DA_FORMA; const h = altura * PONTOS_DA_FORMA;
  const dados = new Uint8Array(w * h * 4);
  const lista = sortear(largura, altura, aberto, origem);
  for (const { tipo, nos } of lista) {
    const canal = FORMAS.indexOf(tipo);
    for (let k = 0; k + 1 < nos.length; k += 1) {
      const [ax, az, ar] = nos[k]!; const [bx, bz, br] = nos[k + 1]!;
      const dx = bx - ax; const dz = bz - az; const c = dx * dx + dz * dz; const folga = Math.max(ar, br) + ALCANCE;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - folga) * PONTOS_DA_FORMA)); const i1 = Math.min(w, Math.ceil((Math.max(ax, bx) + folga) * PONTOS_DA_FORMA));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - folga) * PONTOS_DA_FORMA)); const j1 = Math.min(h, Math.ceil((Math.max(az, bz) + folga) * PONTOS_DA_FORMA));
      for (let j = j0; j < j1; j += 1) for (let i = i0; i < i1; i += 1) {
        const x = (i + 0.5) / PONTOS_DA_FORMA; const z = (j + 0.5) / PONTOS_DA_FORMA;
        const t = c === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / c));
        const v = gravar(Math.hypot(x - ax - dx * t, z - az - dz * t) - ar - (br - ar) * t);
        const o = (j * w + i) * 4 + canal;
        if (v > dados[o]!) dados[o] = v;
      }
    }
  }
  const textura = new DataTexture(dados, w, h, RGBAFormat, UnsignedByteType);
  textura.magFilter = textura.minFilter = LinearFilter;
  textura.needsUpdate = true;
  const distancia = (tipo: NomeDaForma, x: number, z: number): number => {
    const i = Math.min(w - 1, Math.max(0, Math.floor(x * PONTOS_DA_FORMA))); const j = Math.min(h - 1, Math.max(0, Math.floor(z * PONTOS_DA_FORMA)));
    return ler(dados[(j * w + i) * 4 + FORMAS.indexOf(tipo)]!);
  };
  return {
    lista, textura, distancia,
    pelado: (x, z) => distancia('lajedo', x, z) < 0.05 || distancia('greta', x, z) < 0.05 || distancia('leito', x, z) < 0.1 || distancia('trilha', x, z) < 0.12,
    descartar() { textura.dispose(); },
  };
}

export interface Beiras {
  /** R areia, G terra boa, B rua calcada, A eixo da rua: a distancia ate a beira (no eixo, ate ele), no mesmo codigo das formas. */
  readonly textura: DataTexture;
  distancia(qual: 'areia' | 'barro' | 'rua' | 'eixo', x: number, z: number): number;
  descartar(): void;
}

/** A areia e a terra boa da regra, com a beira que o vento e a agua fizeram: a mancha e a do mapa, mas o degrau da celula nao se ve. */
export function criarBeiras(codigos: Uint8Array, largura: number, altura: number, codigoDe: (terreno: string) => number, ruas: readonly (readonly (readonly [number, number])[])[], origem: Origem = CANTO): Beiras {
  const P = PONTOS_DA_BEIRA; const w = largura * P; const h = altura * P;
  const onda = (x: number, z: number, sal: number): number => {
    const x0 = Math.floor(x); const z0 = Math.floor(z); const fx = suave(0, 1, x - x0); const fz = suave(0, 1, z - z0);
    return (daCelula(x0, z0, sal) * (1 - fx) + daCelula(x0 + 1, z0, sal) * fx) * (1 - fz) + (daCelula(x0, z0 + 1, sal) * (1 - fx) + daCelula(x0 + 1, z0 + 1, sal) * fx) * fz - 0.5;
  };
  const AREIA = codigoDe('areia'); const AGUA = codigoDe('agua'); const BARRO = codigoDe('campoArado');
  const em = (x: number, z: number): number => codigos[Math.min(altura - 1, Math.max(0, z)) * largura + Math.min(largura - 1, Math.max(0, x))]!;
  // a praia entra por baixo da agua: sem isto a beira torta deixaria capim entre a areia e o mar
  const naAreia = (x: number, z: number): boolean => {
    const c = em(x, z);
    if (c !== AGUA) return c === AREIA;
    for (let dz = -2; dz <= 2; dz += 1) for (let dx = -2; dx <= 2; dx += 1) if (em(x + dx, z + dz) === AREIA) return true;
    return false;
  };
  const dados = new Uint8Array(w * h * 4);
  const campo = (tem: (x: number, z: number) => boolean, canal: number, sal: number, quanto: number, larga: number): void => {
    const dentro = new Uint8Array(w * h);
    for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) if (tem(x, z)) for (let j = 0; j < P; j += 1) dentro.fill(1, (z * P + j) * w + x * P, (z * P + j) * w + (x + 1) * P);
    const d = borrar(distanciaComSinal(dentro, w, h, ALCANCE * 2 * P), w, h, 2);
    for (let i = 0; i < d.length; i += 1) {
      const x = (i % w) / P - origem.gx; const z = Math.floor(i / w) / P - origem.gy;
      dados[i * 4 + canal] = gravar(d[i]! / P - larga + quanto * (onda(x / 2.4, z / 2.4, sal) * 1.4 + onda(x / 1.4 + z * 0.13, z / 1.4 - x * 0.17, sal + 1) * 1.5 + onda(x / 0.7, z / 0.7 + x * 0.21, sal + 2) * 1.6));
    }
  };
  campo(naAreia, 0, 400, 1, 0); campo((x, z) => em(x, z) === BARRO, 1, 410, 0.8, 0.1);
  for (const rua of ruas) for (let k = 0; k + 1 < rua.length; k += 1) {
    const [ax, az] = rua[k]!; const [bx, bz] = rua[k + 1]!; const folga = MEIA_RUA + ALCANCE; const dx = bx - ax; const dz = bz - az; const c = dx * dx + dz * dz;
    for (let j = Math.max(0, Math.floor((Math.min(az, bz) - folga) * P)); j < Math.min(h, Math.ceil((Math.max(az, bz) + folga) * P)); j += 1) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - folga) * P)); i < Math.min(w, Math.ceil((Math.max(ax, bx) + folga) * P)); i += 1) {
      const x = (i + 0.5) / P; const z = (j + 0.5) / P; const t = c === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / c));
      // a ponta da rua e reta, como a deixa quem calca: a distancia e a da caixa, e nao a do circulo
      const d = Math.max(Math.abs(x - ax - dx * t), Math.abs(z - az - dz * t)); const o = (j * w + i) * 4;
      dados[o + 2] = Math.max(dados[o + 2]!, gravar(d - MEIA_RUA)); dados[o + 3] = Math.max(dados[o + 3]!, gravar(d));
    }
  }
  const textura = new DataTexture(dados, w, h, RGBAFormat, UnsignedByteType);
  textura.magFilter = textura.minFilter = LinearFilter;
  textura.needsUpdate = true;
  return {
    textura,
    distancia: (qual, x, z) => ler(dados[(Math.min(h - 1, Math.max(0, Math.floor(z * P))) * w + Math.min(w - 1, Math.max(0, Math.floor(x * P)))) * 4 + ['areia', 'barro', 'rua', 'eixo'].indexOf(qual)]!),
    descartar() { textura.dispose(); },
  };
}
