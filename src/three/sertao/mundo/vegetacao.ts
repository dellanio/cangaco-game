import { ALTURA_DO_SOL } from './luz';
import { porteDaCopa, porteDaSeca } from './caatinga';
import type { criarMascaraDeJuncos } from './juncos';
// O que nasce no chao: a caatinga, as lavouras, as pedreiras e os veios, do jeito que o lado local os viu por ultimo. O
// capim e as pedras soltas sao so enfeite, sorteados pela celula.
import type { Scene } from 'three';
import { gameData } from '../../../sim/data';
import { especieNoTile, secaNoTick } from '../../../sim/caatinga';
import { estadoDeCrescimento, estagioDaCultura } from '../../../tela/crescimento';
import type { GameState, RecursoNoTile } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { Ambiente } from '../materia/ambiente';
import { FamiliaDePecas, PASSO_DA_PECA } from '../materia/familia-de-pecas';
import { DEGRAUS, nivelDeDetalhe } from '../nucleo/detalhe';
import type { VisaoLocal } from '../ponte/visao-local';
import type { Vista } from '../visao/camera';
import { densidadeDeCapim, manchaDeCapim, vigorLocal } from './touceiras';
import { daCelula } from '../nucleo/sorteio';
import { retanguloVisto } from '../visao/camera';
import type { Alturas } from './alturas';
import type { Contato } from './contato';
import type { FormasDoChao } from './formas';
import type { Paisagem } from './paisagem';
import { penhaDaCelula } from './penhas';
import type { Serra } from './penhas';
import type { Solo } from './solo';

/** Altura tipica de cada planta em celulas: decide o nivel de detalhe. */
const ALTURA: Readonly<Record<string, number>> = { capim: 1.15, macambira: 0.6, 'milho-restolho': 0.4, 'cana-restolho': 0.4, 'xique-xique': 0.7, muda: 0.7, toco: 0.6, carnauba: 2.0, coqueiro: 1.9, embauba: 1.8, bananeira: 1.0, penha: 1.6, 'penha-larga': 1.2 };
const PROJECAO = 1 / Math.tan(ALTURA_DO_SOL * Math.PI / 180);
const ESPECIE: Readonly<Record<string, string>> = { presente: 'juazeiro' };
const CULTURA: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  corn: { semeado: '', muda: 'milho-broto', verde: 'milho-verde', pronto: 'milho-maduro' },
  grapes: { semeado: '', muda: 'cana-broto', verde: 'cana-verde', pronto: 'cana-madura' },
};
/** A roca que ja vem no mapa sem colheita: a soca cortada e a palha, e nao terra nua. */
const RESTOLHO: Readonly<Record<string, string>> = { corn: 'milho-restolho', grapes: 'cana-restolho' };
const PEDRA: Readonly<Record<string, string>> = { rock: 'lajedo', coal: 'carvao', iron_ore: 'ferro', gold_ore: 'ouro' };
/** Quanto a folha perde o verde na seca: o juazeiro quase nada, o umbuzeiro quase tudo. */
const SECA: Readonly<Record<string, number>> = { juazeiro: 0.22, umbuzeiro: 0.9, muda: 0.4, macambira: 0.3, carnauba: 0.12, coqueiro: 0.12, embauba: 0.2, bananeira: 0.3 };
/** Lado do pedaco de mapa que nasce e se refaz de uma vez: um quarto de setor, porque aqui ha muita planta por celula. */
export const CANTEIRO = 8;
/** Raio da mancha de contato de cada planta, em celulas. */
const CONTATO: Readonly<Record<string, number>> = { juazeiro: 0.72, umbuzeiro: 0.85, lajedo: 0.62, mandacaru: 0.4, facheiro: 0.4, 'arvore-seca': 0.30, toco: 0.26, muda: 0.2, 'xique-xique': 0.34, macambira: 0.3 };

interface Pe { modelo: string; gx: number; gz: number; escala: number }

export interface Vegetacao {
  /** As celulas de lavoura que o lado local conhece: o solo desenha as leiras nelas. */
  readonly rocado: ReadonlySet<string>;
  sincronizar(estado: GameState, visao: VisaoLocal): void;
  enquadrar(v: Vista): void;
  /** O chao mudou de altura ou de uso em volta desta celula: o canteiro dela nasce de novo. */
  refazer(gx: number, gz: number): void;
  /** Canteiros refeitos desde o comeco: mexer numa rua nao pode refazer o mapa. So para teste e diagnostico. */
  readonly refeitos: number;
  /** Quanto do capim nasce, de 0 a 1: enfeite, que o perfil leve corta. */
  ralear(quanto: number): void;
  readonly fatias: FamiliaDePecas['fatias'];
  /** Quantos pes de cada modelo estao na janela, sem o capim nem a pedra solta. So para teste e diagnostico. */
  aVista(): Readonly<Record<string, number>>;
  /** Onde estao os pes de capim da janela. So para teste. */
  capins(): readonly (readonly [number, number])[];
  reiniciar(): void;
  descartar(): void;
}

export function criarVegetacao(cena: Scene, a: Ambiente, acervo: Acervo, alturas: Alturas, solo: Solo, contato: Contato['plantas'], codigos: Uint8Array, codigoDe: (terreno: string) => number, paisagem: Paisagem, escondidas: ReadonlySet<string>, formas: FormasDoChao, juncos: ReturnType<typeof criarMascaraDeJuncos>): Vegetacao {
  const GRAMA = codigoDe('grama'); const ROCADO = codigoDe('campoArado'); const DE_PEDRA = [codigoDe('rocha'), codigoDe('montanha')];
  const { largura, altura } = gameData.mapa;
  const familia = new FamiliaDePecas(cena, a, [...acervo.plantas].map(([nome, modelo]) => ({ nome, modelo, sombra: nome !== 'capim' })), 'plantas');
  const nomes = [...acervo.plantas.keys()];
  const pecaDe = (nome: string): number => {
    const i = familia.indice(nome);
    if (i < 0) throw new Error(`vegetacao: falta o modelo '${nome}'`);
    return i;
  };
  const CAPIM = pecaDe('capim'); const PEDRAS = pecaDe('pedras');
  const MONTANHA = codigoDe('montanha');
  const codigoEm = (x: number, z: number): number => (x < 0 || z < 0 || x >= largura || z >= altura ? MONTANHA : codigos[z * largura + x]!);
  const comRecurso = new Set(Object.values(gameData.mapa.recursos).flatMap((l) => (l ?? []).map((c) => c[1] * largura + c[0])));
  const serra: Serra = {
    serra: (x, z) => codigoEm(x, z) === MONTANHA,
    protegida: (x, z) => !DE_PEDRA.includes(codigoEm(x, z)) || comRecurso.has(z * largura + x),
    em: (x, z) => alturas.em(x, z),
  };
  const colunas = Math.ceil(largura / CANTEIRO); const linhas = Math.ceil(altura / CANTEIRO);
  /** As plantas de um canteiro ja em numeros, uma lista por modelo, e as manchas de contato delas. */
  interface Canteiro { readonly pecas: Map<number, { dados: Float32Array; n: number }>; readonly contato: number[]; readonly juncos: number[]; denso: number; sujo: boolean; readonly pes: Map<string, Pe> }
  const canteiros = new Map<number, Canteiro>();
  const canteiroEm = (c: number): Canteiro => {
    let k = canteiros.get(c);
    if (k === undefined) { k = { pecas: new Map(), contato: [], juncos: [], denso: -1, sujo: true, pes: new Map() }; canteiros.set(c, k); }
    return k;
  };
  const daCelulaAoCanteiro = (gx: number, gz: number): number => Math.floor(gz / CANTEIRO) * colunas + Math.floor(gx / CANTEIRO);
  let refeitos = 0;
  let capim = 1;
  let enchendo: Canteiro | null = null;
  function por(peca: number, x: number, y: number, z: number, giro: number, escala: number, r: number, g: number, b: number, extra: number, abertura = 0): void {
    let l = enchendo!.pecas.get(peca);
    if (l === undefined) { l = { dados: new Float32Array(16 * PASSO_DA_PECA), n: 0 }; enchendo!.pecas.set(peca, l); }
    const i = l.n * PASSO_DA_PECA;
    if (i + PASSO_DA_PECA > l.dados.length) { const maior = new Float32Array(l.dados.length * 2); maior.set(l.dados); l.dados = maior; }
    const d = l.dados;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = giro; d[i + 4] = 1; d[i + 5] = 0; d[i + 6] = -abertura; d[i + 7] = escala; d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = extra;
    l.n += 1;
  }
  const rocado = new Set<string>();
  const rocaDoMapa = new Set(Object.keys(RESTOLHO).flatMap((t) => (gameData.mapa.recursos[t] ?? []).map((c) => `${String(c[0])},${String(c[1])}`)));
  const vivos = new Set<string>();
  const celulas = new Map<string, readonly [number, number]>();
  const ler = (chave: string): readonly [number, number] => {
    let c = celulas.get(chave);
    if (c === undefined) { const [x, z] = chave.split(',').map(Number) as [number, number]; c = [x, z]; celulas.set(chave, c); }
    return c;
  };
  let versao = -1;
  let tickLido = -1;
  /** O que o lado ja descobriu: o mato de onde ninguem foi nao nasce, porque o recorte dele no escuro contaria o terreno. */
  const sabidas = new Uint8Array(largura * altura);
  let geracaoLida = -1;
  let sujo = true;
  let [c0, l0, c1, l1] = [0, 0, -1, -1];

  function modeloDe(chave: string, gx: number, gz: number, r: RecursoNoTile, tick: number): { modelo: string; escala: number } | null {
    const tipo = gameData.recursos.tipos[r.tipo];
    const crescer = tipo?.reposicao?.ticksDeCrescer ?? 0;
    const cultura = CULTURA[r.tipo];
    if (cultura !== undefined) {
      if (r.quantidade <= 0) return rocaDoMapa.has(chave) ? { modelo: RESTOLHO[r.tipo] ?? '', escala: 1 } : null;
      const e = estagioDaCultura(r, tick, crescer) ?? 'pronto';
      const m = cultura[e] ?? '';
      return m === '' ? null : { modelo: m, escala: 1 };
    }
    const pedra = PEDRA[r.tipo];
    if (pedra !== undefined) {
      if (r.quantidade <= 0) return null;
      return { modelo: pedra, escala: 0.72 + 0.4 * Math.min(1, r.quantidade / Math.max(1, tipo?.rendimentoPorTile ?? 1)) };
    }
    if (r.tipo !== 'tree') return null;
    if (r.quantidade <= 0) return { modelo: 'toco', escala: 1 };
    const e = estadoDeCrescimento(r, tick, crescer);
    if (e === 'muda') return { modelo: 'muda', escala: 1 };
    if (e !== null) return { modelo: 'juazeiro', escala: e === 'crescendo_1' ? 0.42 : 0.68 };
    const especie = especieNoTile(gx, gz, r) ?? 'presente';
    const nome = ESPECIE[especie] ?? especie;
    if (nome === 'juazeiro' && secaNoTick(gx, gz, r.tipo, tick)) return { modelo: 'arvore-seca', escala: 1 };
    return { modelo: paisagem.planta(nome, alturas.daAgua(gx + 0.5, gz + 0.5)), escala: 1 };
  }

  /** O junco em volta da agua, em moitas: fica verde na seca, e e ele que diz de longe onde ha acude. */
  function juncoDaMargem(gx: number, gz: number, denso: number): void {
    const d = alturas.daAgua(gx + 0.5, gz + 0.5);
    if (d < -0.8 || d > 2) return;
    const moita = 0.5 + 0.5 * Math.sin(gx * 1.7 + Math.sin(gz * 1.1) * 2);
    for (let k = 0; k < 5 + denso * 2; k += 1) {
      if (daCelula(gx, gz, 70 + k) > moita * 0.76) continue;
      const x = gx + daCelula(gx, gz, 80 + k); const z = gz + daCelula(gx, gz, 90 + k);
      const perto = alturas.daAgua(x, z);
      if (perto < -0.25 || perto > 1.20 || solo.ocupado(x, z) > 0.22) continue;
      const v = daCelula(gx, gz, 100 + k);
      // Pés altos junto à lâmina de água e pontas de palha no barranco.
      const seca = Math.min(1, Math.max(0, perto * 0.71 + daCelula(gx, gz, 124 + k) * 0.38));
      const porte = (1.10 + 2.52 * v * v) * (1.10 - 0.46 * seca);
      enchendo!.juncos.push(x, z, porte);
      enchendo!.contato.push(x, z, 0.15 * porte, 0);
      por(CAPIM, x, alturas.em(x, z) - 0.02, z, daCelula(gx, gz, 148 + k) * 6.283, porte,
        0.14 + seca * 0.29, 0.19 + v * 0.08 + seca * 0.12, 0.19 + seca * 0.12, 1.15 + seca * 0.72);
    }
  }

  /** Pedra solta no pe do lajedo e da serra: o que o tempo derrubou, e o que tira a linha reta da beira deles. */
  function cascalho(gx: number, gz: number): void {
    const dePedra = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < largura && z < altura && DE_PEDRA.includes(codigos[z * largura + x]!);
    if (dePedra(gx, gz)) return;
    for (let l = 0; l < 4; l += 1) {
      const dx = l === 0 ? 1 : l === 1 ? -1 : 0; const dz = l === 2 ? 1 : l === 3 ? -1 : 0;
      if (!dePedra(gx + dx, gz + dz)) continue;
      for (let k = 0; k < 2; k += 1) {
        const s = daCelula(gx, gz, 110 + l * 8 + k);
        if (s > 0.62) continue;
        // encostada na beira, umas para dentro da pedra e outras rolando para fora
        const longe = 0.5 - 0.42 * daCelula(gx, gz, 112 + l * 8 + k) + 0.10; const corre = daCelula(gx, gz, 114 + l * 8 + k) - 0.5;
        const x = gx + 0.5 + dx * longe + (dx === 0 ? corre : 0); const z = gz + 0.5 + dz * longe + (dz === 0 ? corre : 0);
        if (solo.ocupado(x, z) < 0.1) por(PEDRAS, x, alturas.em(x, z) - 0.04, z, s * 25, 0.55 + 0.9 * daCelula(gx, gz, 116 + l * 8 + k), 0.52, 0.51, 0.48, 1);
      }
    }
  }

  function plantar(numero: number, k: Canteiro, denso: number): void {
    enchendo = k;
    for (const l of k.pecas.values()) l.n = 0;
    k.juncos.length = 0; k.contato.length = 0; k.denso = denso; k.sujo = false; refeitos += 1;
    for (const p of k.pes.values()) {
      const lavoura = p.modelo.startsWith('milho') || p.modelo.startsWith('cana');
      const s1 = daCelula(p.gx, p.gz, 1); const s2 = daCelula(p.gx, p.gz, 2); const s3 = daCelula(p.gx, p.gz, 3);
      const x = p.gx + 0.5 + (lavoura ? 0 : (s1 - 0.5) * 0.24); const z = p.gz + 0.5 + (lavoura ? 0 : (s2 - 0.5) * 0.24);
      if (p.modelo === 'mandacaru' || p.modelo === 'facheiro') {
        const porte = p.escala * (0.67 + 0.52 * s2);
        const tom = 0.38 + 0.23 * s3;
        por(pecaDe(p.modelo), x, alturas.em(x, z) - 0.015, z, s1 * 6.283, porte,
          tom * 0.87, tom, tom * (0.81 + 0.25 * s2), 1, 0.81 + 0.47 * daCelula(p.gx, p.gz, 196));
        k.contato.push(x, z, 0.4 * porte, 1.22 * porte * PROJECAO);
        continue;
      }
      if (p.modelo === 'arvore-seca') {
        const forma = porteDaSeca(p.gx, p.gz);
        const tom = 0.29 + 0.23 * s3;
        por(pecaDe(p.modelo), x, alturas.em(x, z) - 0.015, z, s1 * 6.283, forma.escala,
          tom * 1.08, tom, tom * (0.74 + s2 * 0.36), 1, forma.abertura);
        k.contato.push(x, z, 0.29 * forma.escala, 0);
        // A roseta usa o mesmo lote das macambiras e não é um recurso.
        const mx = x + forma.dx, mz = z + forma.dz;
        if (forma.moita && solo.ocupado(mx, mz) <= 0.22 && !formas.pelado(mx, mz)) {
          por(pecaDe('macambira'), mx, alturas.em(mx, mz) - 0.012, mz, s3 * 6.283,
            0.75 + s2 * 0.42, 0.48, 0.52 + s1 * 0.12, 0.32, 1.36);
        }
        continue;
      }
      const copa = porteDaCopa(p.gx, p.gz, p.modelo);
      if (copa) {
        const vigor = vigorLocal(manchaDeCapim(p.gx, p.gz), alturas.em(x, z), false);
        const escala = p.escala * copa.escala * (0.82 + 0.21 * vigor);
        const luz = 0.41 + 0.16 * s3;
        por(pecaDe(p.modelo), x, alturas.em(x, z) - 0.015, z, s1 * 6.283, escala,
          luz * (1.25 + copa.ocre - 0.42 * vigor), luz * (0.78 + 0.19 * vigor), luz * (0.66 - copa.ocre + 0.21 * vigor), 1 + SECA[p.modelo]!, copa.abertura);
        k.contato.push(x, z, (CONTATO[p.modelo] ?? 0.42) * escala * Math.sqrt(copa.abertura), escala * (p.modelo === 'umbuzeiro' ? 0.85 : 1.24) * PROJECAO);
        continue;
      }
      if (!lavoura) k.contato.push(x, z, (CONTATO[p.modelo] ?? 0.42) * p.escala, 0);
      const milho = p.modelo === 'milho-verde' || p.modelo === 'milho-maduro';
      if (milho) k.contato.push(x, z, 0.36 * p.escala, 0);
      const t = 0.44 + s3 * 0.14;
      const giro = lavoura ? (s1 > 0.5 ? Math.PI : 0) + (milho ? (s3 - 0.5) * 0.24 : 0) : s1 * 6.283;
      por(pecaDe(p.modelo), x, alturas.em(x, z) - 0.015, z, giro, p.escala * (lavoura ? 0.95 + s2 * 0.1 : 0.88 + s2 * 0.26), t * (0.97 + s1 * 0.1), t, t * (0.88 + s2 * 0.12), 1 + (SECA[p.modelo] ?? 0));
    }
    const x0 = (numero % colunas) * CANTEIRO; const z0 = Math.floor(numero / colunas) * CANTEIRO;
    const x1 = Math.min(largura, x0 + CANTEIRO); const z1 = Math.min(altura, z0 + CANTEIRO);
    for (let gz = z0; gz < z1; gz += 1) for (let gx = x0; gx < x1; gx += 1) {
      if (sabidas[gz * largura + gx] !== 1) continue;
      juncoDaMargem(gx, gz, denso);
      cascalho(gx, gz);
      const penha = penhaDaCelula(gx, gz, serra);
      if (penha !== null) {
        const t = 0.44 + daCelula(gx, gz, 120) * 0.10;
        por(pecaDe(penha.modelo), penha.x, alturas.em(penha.x, penha.z) - 0.10, penha.z, penha.giro, penha.escala, t * 1.04, t, t * 0.94, 1);
        k.contato.push(penha.x, penha.z, 0.85 * penha.escala, 0);
      }
      const solto = codigos[gz * largura + gx] === ROCADO;
      if (!solto && codigos[gz * largura + gx] !== GRAMA) continue;
      const mata = manchaDeCapim(gx, gz);
      // A franja dos terreiros recebe tufos baixos. A máscara final mantém a rua livre.
      const borda = solo.ocupado(gx + 0.5, gz + 0.5);
      const margem = !solto && borda < 0.8 && (borda > 0 ||
        solo.ocupado(gx + 0.1, gz + 0.1) > 0 || solo.ocupado(gx + 0.9, gz + 0.9) > 0 ||
        solo.ocupado(gx + 0.9, gz + 0.1) > 0 || solo.ocupado(gx + 0.1, gz + 0.9) > 0);
      const densidade = densidadeDeCapim(mata, paisagem.vico, margem);
      // Cada núcleo e seus satélites continuam na mesma célula conhecida.
      const centroX = 0.26 + 0.48 * daCelula(gx, gz, 175);
      const centroZ = 0.26 + 0.48 * daCelula(gx, gz, 176);
      const juntos = !solto && (mata > 0.41 || margem);
      const limite = solto ? Math.min(1, denso) : denso;
      // Um grupo de folhas baixas alterna com solo exposto, sem ocupar a passagem.
      if (margem && denso > 0 && mata > 0.33 && daCelula(gx, gz, 191) < 0.49) {
        const x = gx + centroX, z = gz + centroZ;
        if (solo.ocupado(x, z) < 0.08 && !formas.pelado(x, z)) {
          const porte = 0.54 + 0.31 * daCelula(gx, gz, 192);
          por(pecaDe('macambira'), x, alturas.em(x, z) - 0.015, z, 6.28 * mata, porte, 0.44, 0.51, 0.34, 1.36);
          k.contato.push(x, z, 0.23 * porte, 0);
        }
      }
      for (let n = 0; n < limite; n += 1) {
        const s = daCelula(gx, gz, 10 + n);
        if (s > densidade) continue;
        const x = gx + (juntos ? centroX + 0.44 * (daCelula(gx, gz, 20 + n) - 0.5) : daCelula(gx, gz, 20 + n));
        const z = gz + (juntos ? centroZ + 0.33 * (daCelula(gx, gz, 30 + n) - 0.5) : daCelula(gx, gz, 30 + n));
        if (solo.ocupado(x, z) > 0.22 || formas.pelado(x, z)) continue;
        const v = daCelula(gx, gz, 40 + n);
        // As touceiras compartilham o viço da baixada. Nos ombros do
        // barranco o capim encurta e as pontas secas recebem mais sol.
        const h = alturas.em(x, z);
        const baixo = Math.max(0, Math.min(1, (0.63 - h) * 1.65));
        // Faixas de capim baixo entre ilhas de touceiras maduras.
        const ilha = manchaDeCapim(x + 17.2, z - 4.6);
        const porteLocal = 0.38 + 0.72 * Math.min(1, Math.max(0, (ilha - 0.33) * 3.2));
        const sombra = 0.62 + 0.45 * daCelula(gx, gz, 60 + n);
        const palha = (1 - baixo) * (1 - mata) * (1 - paisagem.vico);
        // no brejo o capim e alto, verde fundo, e quase nao seca
        const b = paisagem.vico + (1 - paisagem.vico) * baixo * 0.40;
        por(CAPIM, x, h - 0.01, z, v * 6.283, porteLocal * vigorLocal(mata, h, margem) * (0.32 + 1.04 * mata + 0.73 * daCelula(gx, gz, 180 + n)) * (juntos && n > 0 ? 0.63 : 1) * (1 + 0.25 * b + 0.18 * baixo), (0.36 + v * 0.12 - 0.16 * b + 0.31 * palha + 0.20 * (1 - ilha)) * sombra, (0.43 + v * 0.07 - 0.04 * b) * sombra, (0.36 - 0.16 * b) * sombra, 2 - 0.85 * b);
      }
      if (daCelula(gx, gz, 50) < (margem && denso ? 0.12 : 0.035)) {
        const x = gx + daCelula(gx, gz, 51); const z = gz + daCelula(gx, gz, 52);
        if (solo.ocupado(x, z) < 0.1) por(PEDRAS, x, alturas.em(x, z) - 0.03, z, daCelula(gx, gz, 53) * 6.283, 0.35 + daCelula(gx, gz, 54) * 0.6, 0.5, 0.5, 0.5, 1);
      }
    }
    enchendo = null;
  }

  function encher(): void {
    for (let i = 0; i < nomes.length; i += 1) familia.limpar(i);
    contato.limpar();
    juncos.limpar();
    // de longe o capim vira textura do chao
    const nivelDoCapim = familia.nivelDe(CAPIM);
    const denso = Math.round((nivelDoCapim === 0 ? 3 : nivelDoCapim === 1 ? 2 : 0) * capim);
    for (let l = l0; l <= l1; l += 1) for (let c = c0; c <= c1; c += 1) {
      const numero = l * colunas + c;
      const k = canteiroEm(numero);
      if (k.sujo || k.denso !== denso) plantar(numero, k, denso);
      for (const [peca, lista] of k.pecas) familia.juntar(peca, lista.dados, lista.n);
      for (let i = 0; i < k.juncos.length; i += 3) juncos.por(k.juncos[i]!, k.juncos[i + 1]!, k.juncos[i + 2]!);
      for (let i = 0; i < k.contato.length; i += 4) contato.por(k.contato[i]!, k.contato[i + 1]!, k.contato[i + 2]!, k.contato[i + 3]!);
    }
    familia.enviar();
    contato.enviar();
    juncos.enviar();
    sujo = false;
  }

  return {
    rocado,
    sincronizar(estado, visao) {
      const { tick } = estado;
      if (visao.geracao !== geracaoLida) {
        geracaoLida = visao.geracao;
        for (let i = 0; i < sabidas.length; i += 1) {
          if (sabidas[i] === visao.descoberto[i]) continue;
          sabidas[i] = visao.descoberto[i]!;
          canteiroEm(daCelulaAoCanteiro(i % largura, Math.floor(i / largura))).sujo = true; sujo = true;
        }
      }
      // a planta cresce sozinha: rever o estagio uma vez por segundo basta
      if (visao.versaoDosRecursos === versao && tick - tickLido < 10 && tick >= tickLido) return;
      versao = visao.versaoDosRecursos; tickLido = tick;
      rocado.clear();
      const mexer = (numero: number): void => { canteiroEm(numero).sujo = true; sujo = true; };
      vivos.clear();
      for (const [chave, r] of visao.recursos) {
        // o portao trancado e um recurso para a regra; para quem olha, sao as folhas dele (`cenario.ts`)
        if (escondidas.has(chave)) continue;
        const [gx, gz] = ler(chave);
        if (CULTURA[r.tipo] !== undefined) rocado.add(chave);
        const m = modeloDe(chave, gx, gz, r, tick);
        if (m === null) continue;
        vivos.add(chave);
        const numero = daCelulaAoCanteiro(gx, gz);
        const { pes } = canteiroEm(numero);
        const p = pes.get(chave);
        if (p === undefined) { pes.set(chave, { ...m, gx, gz }); mexer(numero); }
        else if (p.modelo !== m.modelo || p.escala !== m.escala) { p.modelo = m.modelo; p.escala = m.escala; mexer(numero); }
      }
      for (const [numero, { pes }] of canteiros) for (const chave of pes.keys()) if (!vivos.has(chave)) { pes.delete(chave); mexer(numero); }
    },
    enquadrar(v) {
      const r = retanguloVisto(v);
      const [a0, b0] = [Math.max(0, Math.floor((r.x0 - 2) / CANTEIRO)), Math.max(0, Math.floor((r.z0 - 2) / CANTEIRO))];
      // o que esta ao sul da tela ainda pode subir para dentro dela
      const [a1, b1] = [Math.min(colunas - 1, Math.floor((r.x1 + 2) / CANTEIRO)), Math.min(linhas - 1, Math.floor((r.z1 + 4) / CANTEIRO))];
      if (a0 !== c0 || b0 !== l0 || a1 !== c1 || b1 !== l1) { c0 = a0; l0 = b0; c1 = a1; l1 = b1; sujo = true; }
      for (let i = 0; i < nomes.length; i += 1) if (familia.usar(i, nivelDeDetalhe((ALTURA[nomes[i]!] ?? 1.3) * v.pxPorCelula, familia.nivelDe(i), DEGRAUS.arvore))) sujo = true;
      if (sujo) encher();
    },
    refazer(gx, gz) {
      // o capim da celula vizinha tambem encosta no que mudou
      for (const dz of [-2, 2]) for (const dx of [-2, 2]) {
        const x = gx + dx; const z = gz + dz;
        if (x >= 0 && z >= 0 && x < largura && z < altura) { canteiroEm(daCelulaAoCanteiro(x, z)).sujo = true; sujo = true; }
      }
    },
    get refeitos() { return refeitos; },
    ralear(quanto) { if (quanto !== capim) { capim = quanto; sujo = true; } },
    get fatias() { return familia.fatias; },
    aVista() {
      const n: Record<string, number> = {};
      for (let l = l0; l <= l1; l += 1) for (let c = c0; c <= c1; c += 1) for (const p of canteiros.get(l * colunas + c)?.pes.values() ?? []) n[p.modelo] = (n[p.modelo] ?? 0) + 1;
      return n;
    },
    capins() {
      const onde: [number, number][] = [];
      for (let l = l0; l <= l1; l += 1) for (let c = c0; c <= c1; c += 1) {
        const lista = canteiros.get(l * colunas + c)?.pecas.get(CAPIM);
        for (let i = 0; i < (lista?.n ?? 0); i += 1) onde.push([lista!.dados[i * PASSO_DA_PECA]!, lista!.dados[i * PASSO_DA_PECA + 2]!]);
      }
      return onde;
    },
    reiniciar() { canteiros.clear(); rocado.clear(); versao = -1; tickLido = -1; sabidas.fill(0); geracaoLida = -1; sujo = true; },
    descartar() { canteiros.clear(); familia.descartar(); },
  };
}
