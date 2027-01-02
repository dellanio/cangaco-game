// Os clipes da gente e do cavalo, calculados em `tools/sertao/blender/poses.py`: uma textura com uma linha por quadro e tres
// texels por osso. Quem anima e a placa; a CPU so diz de que quadro a que quadro ir em cada passo da simulacao.
import { buscarArte } from '../materia/buscar';
import { DataTexture, DataUtils, HalfFloatType, NearestFilter, RGBAFormat } from 'three';

export interface Clipe {
  /** A primeira linha da textura. */
  readonly de: number;
  /** Quantos quadros; o seguinte ao ultimo repete o primeiro nos que dao a volta. */
  readonly quadros: number;
  readonly segundos: number;
  readonly laco: boolean;
  /** O instante, de 0 a 1, em que o golpe pega ou o tiro sai. */
  readonly golpe?: number;
  /** Quantos golpes ha numa volta, separados por igual a partir de `golpe`; um, se nao diz. */
  readonly golpes?: number;
  /** Celulas andadas numa volta do clipe, para o pe nao escorregar. */
  readonly passada?: number;
}
export interface Poses {
  readonly textura: DataTexture;
  readonly guardaAlta?: ReadonlyMap<Clipe, number>;
  readonly ossos: number;
  readonly clipes: Readonly<Record<string, Clipe>>;
  readonly pivos: readonly (readonly [number, number, number])[];
}

export function lerPoses(dados: ArrayBuffer, nome: string): Poses {
  const texto = new DataView(dados).getUint32(0, true);
  const c = JSON.parse(new TextDecoder().decode(new Uint8Array(dados, 4, texto))) as { ossos: number; linhas: number; clipes: Record<string, Clipe>; pivos: [number, number, number][] };
  const numeros = new Uint16Array(dados.slice(4 + texto));
  const largura = c.ossos * 3;
  if (numeros.length !== largura * c.linhas * 4) throw new Error(`poses ${nome}: ${numeros.length} numeros para ${c.linhas} linhas de ${c.ossos} ossos`);
  const textura = new DataTexture(numeros, largura, c.linhas, RGBAFormat, HalfFloatType);
  textura.minFilter = NearestFilter; textura.magFilter = NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  return { textura, ossos: c.ossos, clipes: c.clipes, pivos: c.pivos };
}

/** Na textura já reunida, rodar duas linhas da matriz em torno de um
 * pivô animado. Coordenadas locais, em células. Não altera o arquivo de poses. */
function ajustarGuarda(dados: Uint16Array, largura: number, inicio: number, poses: Poses, altas?: ReadonlyMap<Clipe, number>): void {
  // H_PESCOCO, H_CABECA e H_RABO em tools/sertao/blender/poses.py.
  const pescoco = 19, cabeca = 20, cauda = 21;
  const ler = (i: number) => DataUtils.fromHalfFloat(dados[i]!);
  const centro = (i: number, p: readonly [number, number, number]) =>
    ler(i) * p[0] + ler(i + 1) * p[1] + ler(i + 2) * p[2] + ler(i + 3);
  function girar(raiz: number, fim: number, quadro: number, eixo: 0 | 1, segundo: 1 | 2, angulo: number, apoio = raiz) {
    const p = poses.pivos[apoio]!;
    const ci = quadro + apoio * 12 + eixo * 4;
    const x = centro(ci, p), z = centro(quadro + apoio * 12 + segundo * 4, p);
    const c = Math.cos(angulo), s = Math.sin(angulo);
    for (let osso = raiz; osso <= fim; osso++) {
      for (let j = 0; j < 4; j++) {
        const i = quadro + osso * 12 + j;
        const a = i + eixo * 4, b = i + segundo * 4;
        const dx = j === 3 ? x : 0, dz = j === 3 ? z : 0;
        const u = ler(a) - dx, v = ler(b) - dz;
        dados[a] = DataUtils.toHalfFloat(dx + u * c - v * s);
        dados[b] = DataUtils.toHalfFloat(dz + u * s + v * c);
      }
    }
  }
  // Vigia e descanso. A cabeça gira no pescoço e a mão direita e a
  // arma giram juntas em torno do ombro (ossos de poses.py).
  function vigiar(quadro: number, fase: number, alta: boolean) {
    const olhar = Math.sin(fase) * (0.5 + 0.5 * Math.cos(fase));
    girar(2, 2, quadro, 0, 2, alta ? 0.39 - 0.91 * olhar : -0.16 + 0.65 * olhar);
    // A segunda guarda já é cópia da primeira. Não aplicar duas
    // vezes o gesto ao braço da arma nem alterar a empunhadura.
    if (alta) {
      // Na guarda alta, o braço livre se dobra no cotovelo enquanto
      // o soldado olha de lado. O escudo roda junto com o antebraço.
      const flexao = 0.32 + 0.68 * (0.5 + 0.5 * Math.cos(fase)) ** 3;
      girar(7, 8, quadro, 1, 2, -flexao);
      girar(16, 16, quadro, 1, 2, -flexao, 7);
      return;
    }
    const elevar = -0.12 + 0.16 * Math.sin(fase + 0.4);
    girar(3, 5, quadro, 1, 2, elevar);
    girar(15, 15, quadro, 1, 2, elevar, 3);
    girar(6, 8, quadro, 0, 1, -0.10 + 0.12 * Math.cos(fase));
    girar(16, 16, quadro, 0, 1, -0.10 + 0.12 * Math.cos(fase), 6);
  }
  // A lâmina tem dois ciclos próprios. A mão leva o ferro pelo mesmo
  // arco do braço. O clipe anterior continua inteiro durante a saída.
  function sentinela(quadro: number, fase: number, alerta: boolean) {
    const pulso = (atraso: number) => (0.5 - 0.5 * Math.cos(fase - atraso)) ** 3;
    const busca = pulso(-0.54), sinal = pulso(0.08), volta = pulso(0.49);
    const cabeca = alerta ? -0.48 + 1.16 * busca : 0.28 - 0.82 * pulso(0.8);
    girar(2, 2, quadro, 0, 2, cabeca);
    girar(2, 2, quadro, 1, 2, alerta ? 0.10 * busca : -0.24 * sinal);
    function braco(raiz: 3 | 6, eixo: 0 | 1, segundo: 1 | 2, angulo: number, cotovelo = false) {
      const arma = raiz === 3 ? 15 : 16;
      const apoio = cotovelo ? raiz + 1 : raiz;
      girar(arma, arma, quadro, eixo, segundo, angulo, apoio);
      girar(apoio, raiz + 2, quadro, eixo, segundo, angulo);
    }
    // O punho segue a mesma curva nas duas guardas. O que distingue
    // a vigia é o sinal do braço livre, o olhar e a inclinação do aço.
    braco(3, 0, 1, -0.16 - 0.09 * sinal);
    braco(3, 1, 2, 0.19 - 0.38 * sinal);
    braco(3, 1, 2, -0.10 - 0.58 * volta, true);
    braco(6, 1, 2, alerta ? -0.76 * sinal : 0.20);
    braco(6, 0, 1, alerta ? 0.09 : 0.28 - 0.11 * sinal);
    braco(6, 1, 2, alerta ? -0.41 - 0.94 * sinal : -0.45, true);
    braco(6, 0, 1, alerta ? -0.17 : -0.96 + 0.19 * volta, true);
    girar(15, 15, quadro, 1, 2, alerta ? -0.64 : 0.13);
    girar(15, 15, quadro, 0, 1, alerta ? -0.12 + 0.24 * volta : 0.54 + 0.16 * volta);
  }
  if (altas) {
    for (const [clipe, de] of altas) {
      const haste = clipe === poses.clipes['haste.parado'] || clipe === poses.clipes['haste.atacar'];
      for (let i = 0; i <= clipe.quadros; i++) {
        const fase = (i % clipe.quadros) / clipe.quadros;
        let peso = 1;
        if (clipe.golpe !== undefined) {
          // Preservar os dois quadros que delimitam cada contato.
          const golpes = clipe.golpes ?? 1;
          const ciclo = (fase - clipe.golpe) * golpes;
          if (Math.abs(ciclo - Math.round(ciclo)) * clipe.quadros < golpes) continue;
          peso = Math.sin(Math.PI * ciclo) ** 2;
        }
        const quadro = (de + i) * largura * 4;
        if (clipe === poses.clipes['lamina.parado']) {
          sentinela(quadro, fase * 2 * Math.PI, true);
          continue;
        }
        if (clipe.golpe === undefined) vigiar(quadro, fase * 2 * Math.PI, true);
        girar(15, 15, quadro, 1, 2, (haste ? -0.35 : -0.49) * peso);
        girar(15, 15, quadro, 0, 1, (haste ? -0.38 : -0.64) * peso);
      }
    }
    return;
  }
  // No repouso, a ponta do facão desce ao lado do quadril enquanto
  // o lanceiro leva a haste ao lado de fora do ombro. A guarda se
  // desfaz pela própria mescla com a corrida e o início do ataque.
  for (const nome of ['haste.parado', 'lamina.parado', 'bodoque.parado', 'cano.parado']) {
    const clipe = poses.clipes[nome];
    if (!clipe) continue;
    for (let i = 0; i <= clipe.quadros; i++) {
      const fase = 2 * Math.PI * (i % clipe.quadros) / clipe.quadros;
      const quadro = (inicio + clipe.de + i) * largura * 4;
      if (nome === 'bodoque.parado' || nome === 'cano.parado') {
        // Sem mover as duas mãos que sustentam a arma de tiro.
        girar(2, 2, quadro, 0, 2, 0.48 * Math.sin(fase) + 0.11 * Math.sin(2 * fase));
        continue;
      }
      if (nome === 'lamina.parado') {
        sentinela(quadro, fase, false);
        continue;
      }
      vigiar(quadro, fase, false);
      girar(15, 15, quadro, 0, 1, 0.24 + 0.09 * Math.cos(fase));
    }
  }
  // A haste sobe durante o recolhimento. A lâmina abre para fora da aba.
  // O pivô da arma (15) coincide com a empunhadura. A rotação zera nos
  // dois contatos e no quadro repetido usa exatamente a mesma fase.
  const arma = 15;
  for (const nome of ['haste.atacar', 'lamina.atacar']) {
    const clipe = poses.clipes[nome];
    if (!clipe || clipe.golpe === undefined) continue;
    for (let i = 0; i <= clipe.quadros; i++) {
      const fase = (i % clipe.quadros) / clipe.quadros;
      const recuo = Math.sin(Math.PI * (fase - clipe.golpe) * (clipe.golpes ?? 1)) ** 2;
      // Conservar também as duas amostras que interpolam um contato entre quadros.
      const ciclos = (fase - clipe.golpe) * (clipe.golpes ?? 1);
      if (Math.abs(ciclos - Math.round(ciclos)) * clipe.quadros < (clipe.golpes ?? 1)) continue;
      const quadro = (inicio + clipe.de + i) * largura * 4;
      if (nome === 'haste.atacar') girar(arma, arma, quadro, 1, 2, -0.76 * recuo);
      girar(arma, arma, quadro, 0, 2, (nome === 'haste.atacar' ? 0.21 : 0.32) * recuo);
    }
  }
  // O pescoço conduz o focinho. Em luta, abaixa a cabeça a cada corte.
  // A cauda reage com atraso. Nenhum destes gestos varia com o FPS.
  for (const nome of ['monta.parado', 'monta.atacar']) {
    const clipe = poses.clipes[nome];
    if (!clipe) continue;
    const espera = nome === 'monta.parado';
    for (let i = 0; i <= clipe.quadros; i++) {
      const t = 2 * Math.PI * (i % clipe.quadros) / clipe.quadros;
      const quadro = (inicio + clipe.de + i) * largura * 4;
      const olhar = espera ? 0.26 - 0.32 * Math.sin(t) + 0.06 * Math.sin(3 * t) : 0.09 - 0.24 * Math.sin(t);
      const inclinar = espera ? 0.26 * Math.pow((1 - Math.cos(t)) / 2, 5) : -0.21 * Math.cos(2 * t - 0.34);
      girar(pescoco, cabeca, quadro, 0, 2, olhar);
      girar(pescoco, cabeca, quadro, 1, 2, inclinar);
      girar(cauda, cauda, quadro, 0, 1, 0.28 * Math.sin(t - 0.65) + (espera ? 0.14 * Math.sin(t * 3) : 0));
    }
  }
}

/** Os dois esqueletos numa textura so, um embaixo do outro: a gente a pe e a montada cabem na mesma chamada de desenho. */
export function juntarPoses(pe: Poses, montado: Poses): { readonly pe: Poses; readonly montado: Poses } {
  const [a, b] = [pe.textura.image, montado.textura.image];
  const largura = Math.max(a.width, b.width);
  // Só quatro clipes de infantaria têm a segunda guarda. A cópia fica
  // após os dois esqueletos, sem alterar índices, fases ou duração.
  const guardaAlta = new Map<Clipe, number>();
  let linhas = a.height + b.height;
  for (const nome of ['haste.parado', 'lamina.parado', 'haste.atacar', 'lamina.atacar']) {
    const c = pe.clipes[nome];
    if (!c) continue;
    guardaAlta.set(c, linhas);
    linhas += c.quadros + 1;
  }
  const numeros = new Uint16Array(largura * linhas * 4);
  let linha = 0;
  for (const t of [a, b]) for (let y = 0; y < t.height; y += 1, linha += 1) numeros.set((t.data as unknown as Uint16Array).subarray(y * t.width * 4, (y + 1) * t.width * 4), linha * largura * 4);

  ajustarGuarda(numeros, largura, 0, pe);
  ajustarGuarda(numeros, largura, a.height, montado);
  for (const [c, de] of guardaAlta) {
    // A segunda sentinela parte do esqueleto original, sem herdar o descanso.
    const original = c === pe.clipes['lamina.parado'];
    const fonte = original ? a.data as unknown as Uint16Array : numeros;
    const passo = (original ? a.width : largura) * 4;
    for (let i = 0; i <= c.quadros; i++) {
      const base = (c.de + i) * passo;
      numeros.set(fonte.subarray(base, base + passo), (de + i) * largura * 4);
    }
  }
  ajustarGuarda(numeros, largura, 0, pe, guardaAlta);
  const textura = new DataTexture(numeros, largura, linhas, RGBAFormat, HalfFloatType);
  textura.minFilter = NearestFilter; textura.magFilter = NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  pe.textura.dispose(); montado.textura.dispose();
  const clipes = Object.fromEntries(Object.entries(montado.clipes).map(([nome, c]) => [nome, { ...c, de: c.de + a.height }]));
  return { pe: { ...pe, textura, guardaAlta }, montado: { ...montado, textura, clipes } };
}

export async function carregarPoses(url: string, nome: string): Promise<Poses> {
  return lerPoses(await (await buscarArte(url, `poses ${nome}`)).arrayBuffer(), nome);
}
