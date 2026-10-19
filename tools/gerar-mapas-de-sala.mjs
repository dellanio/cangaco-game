#!/usr/bin/env node
// J-TERRENO-MAPAS-PARA-QUATRO — o gerador dos mapas de escaramuca para 3 e 4 vilas. EMITE `data/salas/<id>.json`; o jogo nunca
// roda este script. Desenho nosso (CLAUDE.md §9), nada do jogo de 1998.
//
//   node tools/gerar-mapas-de-sala.mjs              # regrava os mapas
//   node tools/gerar-mapas-de-sala.mjs --conferir   # sai 1 se algum arquivo no disco diferir
//
// O EQUILIBRIO E POR CONSTRUCAO: cada vila nasce de um MOLDE (a mesma vila da escaramuca, `data/escaramuca.json`, no mesmo
// retangulo de chao limpo) e do mesmo CARIMBO de recursos e terreno em volta (lajedo de pedra, dois bosques, um lago com peixe),
// so deslocado para a ancora da vila. Tudo o que e vizinho de uma vila e igual para todas; o que e do mapa inteiro (cristas,
// o lago do meio, bosques soltos) fica a mais de `AFASTAMENTO_DO_NEUTRO` tiles de qualquer ancora. A conferencia que reprova
// um desvio acima da tolerancia e o teste `tests/J-TERRENO-MAPAS-PARA-QUATRO.test.ts`.
//
// A ANCORA de uma vila e o tile do armazem. O molde mede, em relacao a ela, o retangulo de chao que a vila pede:
// `MOLDE` abaixo (a conferencia do teste e que cada predio do molde cabe em cada ancora).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import { LEGENDA, recursosCanonicos } from './fase-formato.mjs';
import { encodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PASTA_DAS_SALAS = join(RAIZ, 'data', 'salas');

/** O retangulo de chao limpo que o molde da vila pede, em relacao a ancora (o armazem): dx de -14 a +30, dy de -13 a +12. */
export const MOLDE = { x0: -14, y0: -13, x1: 30, y1: 12 };
/** A franja de moldura montanhosa de cada lado do mapa. */
const MOLDURA = 3;
/** Os carimbos e as cristas do mapa inteiro nao chegam a menos que isto de nenhuma ancora. */
const AFASTAMENTO_DO_NEUTRO = 34;

function mulberry32(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Prancheta {
  constructor(largura, altura, semente) {
    this.L = largura;
    this.A = altura;
    this.rng = mulberry32(semente);
    this.t = Array.from({ length: altura }, () => new Array(largura).fill('g'));
    this.r = new Map();
    this.ancoras = [];
  }
  dentro(x, y) { return x >= 0 && y >= 0 && x < this.L && y < this.A; }
  set(x, y, ch) { if (this.dentro(x, y)) this.t[y][x] = ch; }
  get(x, y) { return this.dentro(x, y) ? this.t[y][x] : null; }
  disco(cx, cy, r, ch) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) <= r) this.set(x, y, ch);
  }
  recurso(x, y, tipo) { if (this.dentro(x, y) && !this.r.has(`${x},${y}`)) this.r.set(`${x},${y}`, tipo); }
  longeDeTodas(x, y, d) { return this.ancoras.every((a) => Math.hypot(x - a.gx, y - a.gy) >= d); }
  moldura() {
    for (let y = 0; y < this.A; y++) for (let x = 0; x < this.L; x++) if (x < MOLDURA || y < MOLDURA || x >= this.L - MOLDURA || y >= this.A - MOLDURA) this.set(x, y, 'm');
  }
  /** O CARIMBO que toda vila recebe, o mesmo em relacao a ancora: lajedo de pedra, dois bosques e um lago com peixe. */
  carimbo(gx, gy) {
    // lajedo a oeste do molde: rocha rasa com pedra em todo tile
    this.disco(gx - 20, gy + 6, 3, 'r');
    for (let y = gy + 6 - 5; y <= gy + 6 + 5; y++) for (let x = gx - 20 - 5; x <= gx - 20 + 5; x++) if (this.get(x, y) === 'r') this.recurso(x, y, 'rock');
    // dois bosques: um a noroeste, um a leste (arvore em todo tile de grama de um quadrado 6x6)
    for (const [bx, by] of [[gx - 19, gy - 11], [gx + 36, gy + 3]]) {
      for (let y = by; y < by + 6; y++) for (let x = bx; x < bx + 6; x++) if (this.get(x, y) === 'g') this.recurso(x, y, 'tree');
    }
    // lago ao sul, com peixe nos tiles de agua que encostam na margem
    this.disco(gx + 12, gy + 19, 4, 'w');
    for (let y = gy + 19 - 6; y <= gy + 19 + 6; y++) {
      for (let x = gx + 12 - 6; x <= gx + 12 + 6; x++) {
        if (this.get(x, y) !== 'w') continue;
        const margem = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => (dx || dy) && this.get(x + dx, y + dy) === 'g'));
        if (margem) this.recurso(x, y, 'fish');
      }
    }
  }
  /** Bosques e lajedos soltos, longe de toda ancora: o que e do mapa inteiro. */
  neutro(n, tipo) {
    for (let i = 0, tentativas = 0; i < n && tentativas < n * 40; tentativas++) {
      const cx = Math.floor(MOLDURA + 8 + this.rng() * (this.L - 2 * MOLDURA - 16));
      const cy = Math.floor(MOLDURA + 8 + this.rng() * (this.A - 2 * MOLDURA - 16));
      if (!this.longeDeTodas(cx, cy, AFASTAMENTO_DO_NEUTRO) || this.get(cx, cy) !== 'g') continue;
      i += 1;
      if (tipo === 'tree') {
        for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) if (this.get(x, y) === 'g' && this.rng() < 0.7) this.recurso(x, y, 'tree');
      } else {
        this.disco(cx, cy, 2, 'r');
        for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) if (this.get(x, y) === 'r') this.recurso(x, y, 'rock');
      }
    }
  }
  mapa() {
    const recursos = {};
    for (const [k, tipo] of this.r) {
      const [x, y] = k.split(',').map(Number);
      const t = this.t[y][x];
      const ok = tipo === 'fish' ? t === 'w' : tipo === 'rock' ? (t === 'r' || t === 'm') : t === 'g';
      if (ok) (recursos[tipo] ??= []).push([x, y]);
    }
    return { largura: this.L, altura: this.A, legenda: { ...LEGENDA }, linhas: this.t.map((l) => l.join('')), recursos: recursosCanonicos(recursos) };
  }
}

/** A franja de ancoras que cabe no mapa: o molde, o carimbo e a moldura. */
const FOLGA = { esquerda: 25, direita: 43, cima: 23, baixo: 29 };

const SALAS = [
  {
    id: 'quatro-cantos', nome: 'Quatro Cantos', maxJogadores: 4, largura: 160, altura: 160, semente: 20261018,
    ancoras: (L, A) => [
      { lado: 0, gx: FOLGA.esquerda, gy: FOLGA.cima }, { lado: 1, gx: L - FOLGA.direita, gy: A - FOLGA.baixo },
      { lado: 2, gx: L - FOLGA.direita, gy: FOLGA.cima }, { lado: 3, gx: FOLGA.esquerda, gy: A - FOLGA.baixo },
    ],
    desenhar(p) {
      const { L, A } = p;
      // as cristas em cruz, com a passagem no meio e outra perto de cada borda
      const meioX = Math.floor(L / 2);
      const meioY = Math.floor(A / 2);
      for (let x = MOLDURA + 6; x < L - MOLDURA - 6; x++) {
        if (Math.abs(x - meioX) < 14 || Math.abs(x - meioX) > L / 2 - 16) continue;
        for (let k = -1; k <= 1; k++) p.set(x, meioY + k, 'm');
      }
      for (let y = MOLDURA + 6; y < A - MOLDURA - 6; y++) {
        if (Math.abs(y - meioY) < 14 || Math.abs(y - meioY) > A / 2 - 16) continue;
        for (let k = -1; k <= 1; k++) p.set(meioX + k, y, 'm');
      }
      // o lago do meio, com a areia da margem
      p.disco(meioX, meioY, 9, 'a');
      p.disco(meioX, meioY, 6, 'w');
    },
  },
  {
    id: 'triangulo', nome: 'Triangulo', maxJogadores: 3, largura: 144, altura: 144, semente: 20261019,
    ancoras: (L, A) => [
      { lado: 0, gx: FOLGA.esquerda, gy: FOLGA.cima }, { lado: 1, gx: L - FOLGA.direita, gy: FOLGA.cima },
      { lado: 2, gx: Math.floor(L / 2) - 8, gy: A - FOLGA.baixo },
    ],
    desenhar(p) {
      const { L } = p;
      // o macico de montanha no meio do triangulo, com o anel de rocha e uma trilha nos tres lados
      const cx = Math.floor(L / 2);
      const cy = 64;
      p.disco(cx, cy, 12, 'r');
      p.disco(cx, cy, 8, 'm');
    },
  },
];

function gerar(sala) {
  const p = new Prancheta(sala.largura, sala.altura, sala.semente);
  const inicios = sala.ancoras(sala.largura, sala.altura);
  p.ancoras = inicios;
  p.moldura();
  sala.desenhar(p);
  for (const a of inicios) p.carimbo(a.gx, a.gy);
  p.neutro(10, 'tree');
  p.neutro(5, 'rock');
  return {
    id: sala.id,
    nome: sala.nome,
    maxJogadores: sala.maxJogadores,
    semente: sala.semente,
    gerador: 'tools/gerar-mapas-de-sala.mjs',
    _doc: 'EMITIDO por tools/gerar-mapas-de-sala.mjs (J-TERRENO-MAPAS-PARA-QUATRO). `inicios` e o tile do ARMAZEM de cada vila (a ancora do molde da escaramuca); o equilibrio de recursos e por construcao (o mesmo carimbo em volta de cada ancora) e a conferencia esta em tests/J-TERRENO-MAPAS-PARA-QUATRO.test.ts.',
    inicios: inicios.map(({ lado, gx, gy }) => ({ lado, gx, gy })),
    mapa: p.mapa(),
  };
}

/** O texto do arquivo: JSON com 2 espacos, e cada par [gx,gy] numa linha so. */
export function escreverSala(sala) {
  const texto = JSON.stringify(sala, null, 2);
  return `${texto.replace(/\[\n\s+(-?\d+),\n\s+(-?\d+)\n\s+\]/g, '[$1, $2]').replace(/\{\n\s+"lado": (\d+),\n\s+"gx": (\d+),\n\s+"gy": (\d+)\n\s+\}/g, '{ "lado": $1, "gx": $2, "gy": $3 }')}\n`;
}

export const IDS_DAS_SALAS = SALAS.map((s) => s.id);
export function salaGerada(id) {
  const sala = SALAS.find((s) => s.id === id);
  if (sala === undefined) throw new Error(`gerar-mapas-de-sala: '${id}' nao e um mapa de sala`);
  return gerar(sala);
}

/**
 * A prancha dos mapas de sala (evidencia, nao entra no jogo): cada mapa inteiro, 4 px por tile, com o terreno e os recursos nas cores
 * do tema e, por cima, os predios do molde de cada vila na cor do bando do lado. `node tools/gerar-mapas-de-sala.mjs prancha [saida.png]`.
 */
export function pranchaDasSalas(ids = IDS_DAS_SALAS) {
  const tema = JSON.parse(readFileSync(join(RAIZ, 'data', 'theme-sertao.json'), 'utf8'));
  const escaramuca = JSON.parse(readFileSync(join(RAIZ, 'data', 'escaramuca.json'), 'utf8'));
  const construcoes = JSON.parse(readFileSync(join(RAIZ, 'data', 'buildings.json'), 'utf8'));
  const lista = Array.isArray(construcoes) ? construcoes : (construcoes.predios ?? construcoes.buildings);
  const tamanho = (id) => lista.find((p) => p.id === id).tamanho;
  const armazem = escaramuca.predios.find((p) => p.id === 'storehouse');
  const px = 4;
  const margem = 12;
  const salas = ids.map((id) => JSON.parse(readFileSync(join(PASTA_DAS_SALAS, `${id}.json`), 'utf8')));
  const w = salas.reduce((t, s) => t + s.mapa.largura * px + margem, margem);
  const h = Math.max(...salas.map((s) => s.mapa.altura)) * px + 2 * margem;
  const data = new Uint8Array(w * h * 4).fill(255);
  const rgb = (hex) => { const n = Number.parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const pintar = (x, y, cor) => { if (x >= 0 && y >= 0 && x < w && y < h) data.set([...cor, 255], (y * w + x) * 4); };
  let ox = margem;
  for (const sala of salas) {
    const tile = (gx, gy, cor) => { for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) pintar(ox + gx * px + x, margem + gy * px + y, cor); };
    sala.mapa.linhas.forEach((linha, gy) => [...linha].forEach((ch, gx) => tile(gx, gy, rgb(tema.terreno[LEGENDA[ch]]))));
    for (const [tipo, tiles] of Object.entries(sala.mapa.recursos)) for (const [gx, gy] of tiles) tile(gx, gy, rgb(tema.recursos[tipo]));
    for (const inicio of sala.inicios) {
      const cor = rgb(tema.bandos[String(inicio.lado)].cor);
      for (const p of escaramuca.predios) {
        const [pw, ph] = tamanho(p.id);
        for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) tile(p.gx - armazem.gx + inicio.gx + x, p.gy - armazem.gy + inicio.gy + y, x === 0 || y === 0 || x === pw - 1 || y === ph - 1 ? [20, 20, 20] : cor);
      }
    }
    ox += sala.mapa.largura * px + margem;
  }
  return { width: w, height: h, data };
}

function principal() {
  if (process.argv[2] === 'prancha') {
    const saida = process.argv[3] ?? join(RAIZ, 'screenshots', 'J-TERRENO-MAPAS-PARA-QUATRO-mapa-inteiro.png');
    mkdirSync(dirname(saida), { recursive: true });
    writeFileSync(saida, encodePng(pranchaDasSalas()));
    console.log(`gerar-mapas-de-sala: prancha em ${saida}`);
    return;
  }
  const conferir = process.argv.includes('--conferir');
  mkdirSync(PASTA_DAS_SALAS, { recursive: true });
  let diferiu = false;
  for (const s of SALAS) {
    const arquivo = join(PASTA_DAS_SALAS, `${s.id}.json`);
    const texto = escreverSala(gerar(s));
    if (conferir) {
      if (!existsSync(arquivo) || readFileSync(arquivo, 'utf8').replace(/
/g, '
') !== texto) {
        console.error(`gerar-mapas-de-sala: ${s.id}.json no disco difere do que a semente emite`);
        diferiu = true;
      }
    } else {
      writeFileSync(arquivo, texto);
      console.log(`gerar-mapas-de-sala: ${arquivo}`);
    }
  }
  if (diferiu) process.exit(1);
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal();
