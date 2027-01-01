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
function gestoDoCavalo(dados: Uint16Array, largura: number, inicio: number, poses: Poses): void {
  // H_PESCOCO, H_CABECA e H_RABO em tools/sertao/blender/poses.py.
  const pescoco = 19, cabeca = 20, cauda = 21;
  const ler = (i: number) => DataUtils.fromHalfFloat(dados[i]!);
  const centro = (i: number, p: readonly [number, number, number]) =>
    ler(i) * p[0] + ler(i + 1) * p[1] + ler(i + 2) * p[2] + ler(i + 3);
  function girar(raiz: number, fim: number, quadro: number, eixo: 0 | 1, segundo: 1 | 2, angulo: number) {
    const p = poses.pivos[raiz]!;
    const ci = quadro + raiz * 12 + eixo * 4;
    const x = centro(ci, p), z = centro(quadro + raiz * 12 + segundo * 4, p);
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
  // O pescoço conduz o focinho. Em luta, abaixa a cabeça a cada corte.
  // A cauda reage com atraso. Nenhum destes gestos varia com o FPS.
  for (const nome of ['monta.parado', 'monta.atacar']) {
    const clipe = poses.clipes[nome];
    if (!clipe) continue;
    const espera = nome === 'monta.parado';
    for (let i = 0; i <= clipe.quadros; i++) {
      const t = 2 * Math.PI * (i % clipe.quadros) / clipe.quadros;
      const quadro = (inicio + clipe.de + i) * largura * 4;
      const olhar = espera ? 0.26 - 0.32 * Math.sin(t) + 0.06 * Math.sin(3 * t) : 0.18 - 0.13 * Math.sin(t);
      const inclinar = espera ? 0.26 * Math.pow((1 - Math.cos(t)) / 2, 5) : -0.09 * Math.cos(2 * t);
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
  const numeros = new Uint16Array(largura * (a.height + b.height) * 4);
  let linha = 0;
  for (const t of [a, b]) for (let y = 0; y < t.height; y += 1, linha += 1) numeros.set((t.data as unknown as Uint16Array).subarray(y * t.width * 4, (y + 1) * t.width * 4), linha * largura * 4);
  gestoDoCavalo(numeros, largura, a.height, montado);
  const textura = new DataTexture(numeros, largura, a.height + b.height, RGBAFormat, HalfFloatType);
  textura.minFilter = NearestFilter; textura.magFilter = NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  pe.textura.dispose(); montado.textura.dispose();
  const clipes = Object.fromEntries(Object.entries(montado.clipes).map(([nome, c]) => [nome, { ...c, de: c.de + a.height }]));
  return { pe: { ...pe, textura }, montado: { ...montado, textura, clipes } };
}

export async function carregarPoses(url: string, nome: string): Promise<Poses> {
  return lerPoses(await (await buscarArte(url, `poses ${nome}`)).arrayBuffer(), nome);
}
